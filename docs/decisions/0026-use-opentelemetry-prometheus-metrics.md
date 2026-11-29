# ADR 0026: Export per-instance metrics with OpenTelemetry and Prometheus

## Context

The asynchronous pipeline and horizontally scaled API need operational signals while
retaining existing ingestion, readiness, and startup behavior. The runtime already
includes Prometheus and Grafana. Raw NDJSON is confirmed before event validation;
PostgreSQL deduplicates by source and event ID.

## Options

- Instrument with OpenTelemetry and scrape each process directly with Prometheus.
- Export OTLP to an OpenTelemetry Collector before Prometheus, adding another service.
- Use custom Prometheus-specific instruments, coupling application metrics to an exporter.

## Decision

Use `System.Diagnostics.Metrics` for business measurements, built-in ASP.NET Core and
.NET runtime instruments, and the OpenTelemetry Prometheus ASP.NET Core exporter.
Scrape each API on its private address and deny metrics through public HAProxy.
Use inserted PostgreSQL row counts after commit for deduplicated persistence metrics.

## Consequences

No collector or tracing infrastructure is needed. Counters are local to a process and
are not durable or exactly-once accounting. Raw confirmed records can later fail
validation or repeat; successful batch processing can repeat. The Prometheus exporter
is prerelease and its compatibility must be reviewed on upgrades. Direct API ports
need trusted-network restrictions. See [metrics semantics](../architecture/observability.md).
