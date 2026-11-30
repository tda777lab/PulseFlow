using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using PulseFlow.Api.Startup;
using PulseFlow.IntegrationTests.Infrastructure;

namespace PulseFlow.IntegrationTests.Health;

public sealed class MetricsEndpointTests
{
    [Fact]
    public async Task MetricsEndpoint_Request_ExportsHttpRuntimeAndBusinessMetrics()
    {
        // Arrange
        using var factory = new PulseFlowSystemWebApplicationFactory(
            "Host=localhost;Database=test;Username=test;Password=test",
            "amqp://guest:guest@localhost:5672/",
            "localhost:6379,abortConnect=false",
            "test", 1,
            services =>
            {
                var startup = services.Single(d => d.ServiceType == typeof(IHostedService) && d.ImplementationType == typeof(StartupInitializationService));
                services.Remove(startup);
                var consumer = services.Last(d => d.ServiceType == typeof(IHostedService) && d.ImplementationFactory is not null);
                services.Remove(consumer);
            });
        using var configuredFactory = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, configuration) =>
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["PULSEFLOW_CPU_LIMIT"] = "0.75",
                ["PULSEFLOW_MEMORY_LIMIT_MIB"] = "768",
            })));
        using var client = configuredFactory.CreateClient();
        await client.GetAsync("/health/live");
        PulseFlow.Api.Observability.PulseFlowMetrics.RecordPublishedBatch("{}\n"u8);

        // Act
        var response = await client.GetAsync("/metrics");
        var metrics = await response.Content.ReadAsStringAsync();

        // Assert
        response.EnsureSuccessStatusCode();
        Assert.Contains("http_server_request_duration_seconds_count", metrics);
        Assert.Contains("dotnet_process_cpu_time_seconds_total", metrics);
        Assert.Contains("pulseflow_events_accepted_total", metrics);
        Assert.Contains("pulseflow_consumer_configured{otel_scope_name=\"PulseFlow.Ingestion\"} 1", metrics);
        Assert.Contains("pulseflow_publisher_channels_configured{otel_scope_name=\"PulseFlow.Ingestion\"} 4", metrics);
        Assert.Contains("pulseflow_consumer_active{otel_scope_name=\"PulseFlow.Ingestion\"}", metrics);
        Assert.Contains("pulseflow_postgresql_write_transactions_active{otel_scope_name=\"PulseFlow.Ingestion\"}", metrics);
        Assert.Contains("pulseflow_container_cpu_configured{otel_scope_name=\"PulseFlow.Ingestion\"} 0.75", metrics);
        Assert.Contains("pulseflow_container_memory_configured_bytes{otel_scope_name=\"PulseFlow.Ingestion\"} 805306368", metrics);
    }
}
