using OpenTelemetry.Metrics;

namespace PulseFlow.Api.Observability;

internal static class ObservabilityExtensions
{
    internal static IServiceCollection AddPulseFlowObservability(this IServiceCollection services)
    {
        services.AddSingleton<ConfiguredSaturationMetrics>();
        services
            .AddOpenTelemetry()
            .WithMetrics(metrics =>
                metrics
                    .AddAspNetCoreInstrumentation()
                    .AddMeter("System.Runtime", PulseFlowMetrics.MeterName)
                    .AddView(
                        "pulseflow.consumer.processing.duration",
                        new ExplicitBucketHistogramConfiguration
                        {
                            Boundaries = [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30],
                        }
                    )
                    .AddView(
                        "pulseflow.postgresql.persistence.duration",
                        new ExplicitBucketHistogramConfiguration
                        {
                            Boundaries = [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30],
                        }
                    )
                    .AddPrometheusExporter()
            );

        return services;
    }

    internal static WebApplication UsePulseFlowObservability(this WebApplication app)
    {
        PulseFlowMetrics.Initialize();
        _ = app.Services.GetRequiredService<ConfiguredSaturationMetrics>();
        app.UseOpenTelemetryPrometheusScrapingEndpoint();
        return app;
    }
}
