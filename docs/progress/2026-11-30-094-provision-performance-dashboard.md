# Provision performance dashboard

## Starting point

OpenTelemetry application metrics and per-replica Prometheus targets were present;
Grafana had a provisioned Prometheus datasource but no performance dashboard.
Deployed scraping and load measurements had not been verified.

## What changed

- Added a file-provisioned Grafana dashboard for HTTP ingestion, pipeline, .NET
  runtime, and infrastructure signals, with API-instance and host selectors.
- Mounted the dashboard directory into Grafana and documented query scope,
  interpretation, and outstanding deployment checks.
- Kept absent series absent and used dynamic rate intervals and instance labels.

## Resulting repository state

Grafana automatically loads the dashboard from the monitoring Compose configuration.
The dashboard discovers configured API and node targets; adding replicas still
requires corresponding application services and Prometheus scrape targets. No API
source code, existing architecture, deployment, or CI configuration was changed.

## Verification

- `dotnet csharpier check .` — passed.
- `dotnet build PulseFlow.slnx -warnaserror` — passed with zero warnings and errors
  when run after tests. An initial concurrent build collided with the test build.
- `pwsh ./scripts/test.ps1` — passed: 140 unit and 66 integration tests.
- `pwsh ./scripts/check-project-docs.ps1` — passed.
- `docker compose -f infra/runtime/monitoring/compose.yaml config --quiet` — passed.
- JSON parsed successfully; panel IDs and positions were checked for duplicates and
  overlaps. Prometheus 3.16.0 `promtool check rules` parsed all 50 dashboard PromQL
  expressions after substitution of Grafana variables.
- A temporary local Grafana 13.2.7 container loaded the provisioned dashboard; its
  API reported the expected UID, title, folder, and 40 panels. The container was
  removed after verification.

## Decisions made

The dashboard uses the existing datasource and exporter jobs. HTTP performance uses
the ingestion route; active requests are explicitly all-route because the instrument
does not expose a route dimension. RabbitMQ panels report broker-wide values. These
are dashboard scope choices, not new architectural decisions; no ADR was needed.

## Intentionally unresolved

Actual deployed HTTP route/method labels, runtime series, exporter metrics and labels,
scrape connectivity, and dashboard behavior under load remain unverified. RabbitMQ's
Prometheus plugin must be enabled on the broker; the portable Compose definition does
not enable it. Node network and disk counters may include virtual or layered devices.
No deployment, performance comparison, or instrumentation overhead measurement was
performed. The 5xx ratio may be absent until a 5xx series exists.

## Next recommended step

During a separately authorized deployment, enable or verify the RabbitMQ plugin and
scrapes, inspect the dashboard against actual metric labels, then compare representative
two- and six-replica load-test windows and record the results.
