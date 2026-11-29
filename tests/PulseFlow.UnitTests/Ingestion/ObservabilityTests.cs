using System.Diagnostics.Metrics;
using System.Text;
using PulseFlow.Api.Observability;

namespace PulseFlow.UnitTests.Ingestion;

public sealed class ObservabilityTests
{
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
