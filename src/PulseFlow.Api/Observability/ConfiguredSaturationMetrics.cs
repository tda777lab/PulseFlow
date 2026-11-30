using System.Diagnostics.Metrics;
using System.Globalization;
using Microsoft.Extensions.Options;
using PulseFlow.Api.Ingestion.Messaging;

namespace PulseFlow.Api.Observability;

internal sealed class ConfiguredSaturationMetrics : IDisposable
{
    private readonly Meter _meter = new(PulseFlowMetrics.MeterName);

    public ConfiguredSaturationMetrics(IOptions<RabbitMqOptions> options, IConfiguration configuration)
    {
        _meter.CreateObservableGauge("pulseflow.consumer.configured", () => options.Value.ConsumerCount, "{consumer}");
        _meter.CreateObservableGauge(
            "pulseflow.publisher.channels.configured",
            () => options.Value.PublisherChannelCount,
            "{channel}"
        );

        if (
            double.TryParse(
                configuration["PULSEFLOW_CPU_LIMIT"],
                NumberStyles.Float,
                CultureInfo.InvariantCulture,
                out var cpu
            )
            && double.IsFinite(cpu)
            && cpu > 0
        )
        {
            _meter.CreateObservableGauge("pulseflow.container.cpu.configured", () => cpu, "{cpu}");
        }

        if (long.TryParse(configuration["PULSEFLOW_MEMORY_LIMIT_MIB"], out var memoryMib) && memoryMib > 0)
        {
            _meter.CreateObservableGauge(
                "pulseflow.container.memory.configured",
                () => (double)memoryMib * 1024 * 1024,
                "By"
            );
        }
    }

    public void Dispose() => _meter.Dispose();
}
