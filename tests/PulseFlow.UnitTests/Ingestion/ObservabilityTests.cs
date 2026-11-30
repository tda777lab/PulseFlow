using System.Diagnostics.Metrics;
using System.Text;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Options;
using PulseFlow.Api.Ingestion.Messaging;
using PulseFlow.Api.Observability;

namespace PulseFlow.UnitTests.Ingestion;

public sealed class ObservabilityTests
{
    [Fact]
    public void ConfiguredSaturationMetrics_ValidConfiguration_ReportsActualConfiguredValues()
    {
        // Arrange
        var values = new Dictionary<string, double>();
        using var listener = new MeterListener();
        listener.InstrumentPublished = (instrument, meterListener) =>
        {
            if (instrument.Meter.Name == PulseFlowMetrics.MeterName && instrument.Name.Contains("configured"))
            {
                meterListener.EnableMeasurementEvents(instrument);
            }
        };
        listener.SetMeasurementEventCallback<int>((instrument, value, _, _) => values[instrument.Name] = value);
        listener.SetMeasurementEventCallback<double>((instrument, value, _, _) => values[instrument.Name] = value);
        listener.Start();
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["PULSEFLOW_CPU_LIMIT"] = "0.75",
            ["PULSEFLOW_MEMORY_LIMIT_MIB"] = "768",
        }).Build();
        using var metrics = new ConfiguredSaturationMetrics(
            Options.Create(new RabbitMqOptions { ConsumerCount = 8, PublisherChannelCount = 4 }),
            configuration);

        // Act
        listener.RecordObservableInstruments();

        // Assert
        Assert.Equal(8, values["pulseflow.consumer.configured"]);
        Assert.Equal(4, values["pulseflow.publisher.channels.configured"]);
        Assert.Equal(0.75, values["pulseflow.container.cpu.configured"]);
        Assert.Equal(805306368, values["pulseflow.container.memory.configured"]);
    }

    [Fact]
    public void ConfiguredSaturationMetrics_MissingResourceLimits_DoesNotReportInventedLimits()
    {
        // Arrange
        var instruments = new List<string>();
        using var listener = new MeterListener();
        listener.InstrumentPublished = (instrument, _) =>
        {
            if (instrument.Meter.Name == PulseFlowMetrics.MeterName && instrument.Name.StartsWith("pulseflow.container."))
            {
                instruments.Add(instrument.Name);
            }
        };
        listener.Start();
        var configuration = new ConfigurationBuilder().Build();

        // Act
        using var metrics = new ConfiguredSaturationMetrics(Options.Create(new RabbitMqOptions()), configuration);

        // Assert
        Assert.Empty(instruments);
    }

    [Theory]
    [InlineData("", 0)]
    [InlineData("{}", 1)]
    [InlineData("{}\n", 1)]
    [InlineData("{}\r\n\n{}", 3)]
    public void RecordPublishedBatch_NdjsonFraming_CountsAcceptedRecords(string body, long expected)
    {
        // Arrange
        long actual = 0;
        var isCurrentTest = new AsyncLocal<bool> { Value = true };
        using var listener = new MeterListener();
        listener.InstrumentPublished = (instrument, meterListener) =>
        {
            if (instrument.Meter.Name == PulseFlowMetrics.MeterName && instrument.Name == "pulseflow.events.accepted")
            {
                meterListener.EnableMeasurementEvents(instrument);
            }
        };
        listener.SetMeasurementEventCallback<long>((_, measurement, _, _) =>
        {
            if (isCurrentTest.Value) actual += measurement;
        });
        listener.Start();

        // Act
        PulseFlowMetrics.RecordPublishedBatch(Encoding.UTF8.GetBytes(body));

        // Assert
        Assert.Equal(expected, actual);
    }
}
