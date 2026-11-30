using System.Diagnostics.Metrics;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using PulseFlow.Api.Ingestion.Contracts;
using PulseFlow.Api.Ingestion.Validation;
using PulseFlow.Api.Observability;
using PulseFlow.Api.Persistence;
using PulseFlow.Api.Persistence.Events;
using PulseFlow.IntegrationTests.Infrastructure;

namespace PulseFlow.IntegrationTests.Ingestion.Persistence;

[CollectionDefinition("Write transaction metrics", DisableParallelization = true)]
public sealed class WriteTransactionMetricsCollection;

[Collection("Write transaction metrics")]
public sealed class WriteTransactionMetricsTests : IClassFixture<PostgreSqlFixture>
{
    private readonly PostgreSqlFixture _fixture;

    public WriteTransactionMetricsTests(PostgreSqlFixture fixture)
    {
        _fixture = fixture;
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task StoreAsync_CompletedOrFailedWrite_ReleasesActiveTransaction(bool fail)
    {
        // Arrange
        var dbOptions = new DbContextOptionsBuilder<PulseFlowDbContext>().UseNpgsql(_fixture.ConnectionString).Options;
        await using var context = new PulseFlowDbContext(dbOptions);
        await context.Database.MigrateAsync();
        var store = new EfCoreEventChunkStore(context, Options.Create(new PostgreSqlOptions()));
        using var document = JsonDocument.Parse("{}");
        var envelope = new EventEnvelope(Guid.NewGuid(), fail ? "invalid\0type" : "valid", "metric-test", DateTime.UtcNow, document.RootElement);
        long active = -1;
        using var listener = CreateTransactionListener(value => active = value);

        // Act
        var error = await Record.ExceptionAsync(() => store.StoreAsync([envelope]));
        listener.RecordObservableInstruments();

        // Assert
        Assert.Equal(fail, error is not null);
        Assert.Equal(0, active);
    }

    [Fact]
    public async Task StoreAsync_CancelledBlockedWrite_ReportsAndReleasesActiveTransaction()
    {
        // Arrange
        var dbOptions = new DbContextOptionsBuilder<PulseFlowDbContext>().UseNpgsql(_fixture.ConnectionString).Options;
        await using var lockContext = new PulseFlowDbContext(dbOptions);
        await lockContext.Database.MigrateAsync();
        await using var tableLock = await lockContext.Database.BeginTransactionAsync();
        await lockContext.Database.ExecuteSqlRawAsync("LOCK TABLE events IN ACCESS EXCLUSIVE MODE");
        await using var writeContext = new PulseFlowDbContext(dbOptions);
        var store = new EfCoreEventChunkStore(writeContext, Options.Create(new PostgreSqlOptions()));
        using var document = JsonDocument.Parse($$$"""
            {"eventId":"{{{Guid.NewGuid()}}}","type":"metric.test","source":"metric-test","occurredAt":"2026-08-20T10:00:00Z","payload":{}}
            """);
        var envelope = new EventEnvelopeValidator().Validate(document.RootElement).Envelope!;
        long active = -1;
        using var listener = CreateTransactionListener(value => active = value);
        using var cancellation = new CancellationTokenSource();
        var write = store.StoreAsync([envelope], cancellation.Token);
        for (var attempt = 0; attempt < 250 && active != 1; attempt++)
        {
            listener.RecordObservableInstruments();
            if (active != 1) await Task.Delay(20);
        }
        var activeDuringWrite = active;

        // Act
        cancellation.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => write);
        listener.RecordObservableInstruments();

        // Assert
        Assert.Equal(1, activeDuringWrite);
        Assert.Equal(0, active);
    }

    #region Test helpers

    private static MeterListener CreateTransactionListener(Action<long> observe)
    {
        var listener = new MeterListener();
        listener.InstrumentPublished = (instrument, meterListener) =>
        {
            if (instrument.Meter.Name == PulseFlowMetrics.MeterName && instrument.Name == "pulseflow.postgresql.write_transactions.active")
            {
                meterListener.EnableMeasurementEvents(instrument);
            }
        };
        listener.SetMeasurementEventCallback<long>((_, value, _, _) => observe(value));
        listener.Start();
        return listener;
    }

    #endregion

}
