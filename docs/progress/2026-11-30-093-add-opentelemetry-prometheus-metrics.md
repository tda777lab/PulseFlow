# OpenTelemetry and Prometheus metrics

**Date:** 2026-11-30

## Starting point

The API accepted raw batches through confirmed RabbitMQ publishing and persisted
validated records with PostgreSQL event-level deduplication. The portable runtime
already included Prometheus and Grafana but did not scrape application metrics.

## What changed

- Added built-in ASP.NET Core and .NET runtime metrics and custom ingestion counters
  and duration histograms using OpenTelemetry and the Prometheus exporter.
- Counted raw records and batches after publisher confirmation and newly inserted
  rows only after PostgreSQL commit; rejection and batch metrics count attempts.
- Added private per-replica app bindings and Prometheus targets; blocked metrics on
  the public HAProxy frontend. Documented semantics, limitations and PromQL.
- Added tests for NDJSON framing, failed confirmation, metrics exposition and
  persistence deduplication.

## Resulting repository state

Metrics are implemented and locally verified. The runtime has two static scrape
targets, expandable by adding services, private ports and targets. No deployed
metrics or load/performance behavior has been verified. Existing ingestion and
startup/health semantics remain unchanged.

## Verification

- `dotnet csharpier check .` — passed.
- `dotnet build PulseFlow.slnx -warnaserror` — passed, zero warnings or errors.
- `pwsh ./scripts/test.ps1` — passed: 140 unit and 66 integration tests, after
  starting the initially unavailable local Docker daemon.
- `pwsh ./scripts/check-project-docs.ps1` — passed.
- `docker compose -f infra/runtime/app/compose.yaml config --quiet` with placeholder
  environment values — passed.
- HAProxy 3.2.9 `haproxy -c` — valid configuration, with the existing warning that
  the exporter frontend has no log address.
- Prometheus 3.16.0 `promtool check config` — passed.

## Decisions made

Use OpenTelemetry with per-instance Prometheus scraping, as recorded in
[ADR 0026](../decisions/0026-use-opentelemetry-prometheus-metrics.md).

## Intentionally unresolved

- Deployed scraping, firewall restrictions, and performance overhead are unverified.
- The Prometheus exporter is prerelease; metric counters are process-local and are
  not exactly-once accounting. The raw confirmed record count includes records later
  rejected or resent; processing/rejection metrics can count redelivery attempts.
- Tracing, centralized logs, automated deployment, and deployed performance
  measurement remain outside this milestone.

## Next recommended step

On a separately authorized runtime deployment, restrict direct API ports to trusted
clients and verify both Prometheus targets, scrape isolation, Grafana queries, and
instrumentation overhead under representative load.
