# Isolate and monitor API replicas

## Starting point

Two API replicas had no container resource budget or container-level dashboard.

## Changes and resulting state

Both replicas now share configurable experimental CPU and memory limits and expose
the four configuration values to the application environment. A separate cAdvisor
runtime, Prometheus host/replica labels, and a Replica Saturation dashboard section
provide per-container signals. Operational instructions are in the app runtime and
[observability documentation](../architecture/observability.md). No C# or CI changed.

## Verification

- `dotnet csharpier check .`, `dotnet build PulseFlow.slnx -warnaserror`,
  `pwsh ./scripts/test.ps1` (140 unit, 66 integration), and
  `pwsh ./scripts/check-project-docs.ps1` passed locally.
- Compose configuration/defaults/overrides and Prometheus configuration validated;
  promtool parsed all 57 dashboard queries. Grafana provisioned 47 panels.
- On Docker Desktop Linux/cgroups v2, cAdvisor observed a test container's 0.75 CPU
  quota, 768 MiB memory limit, and Compose labels; Prometheus scraped and joined its
  host/replica labels. This was not a PulseFlow deployment.

## Decisions

The values are initial experimental configuration, not capacity conclusions.
Host and Compose service name identify replicas; no new ADR was necessary.

## Unresolved

Amazon Linux 2023, firewall rules, OOM event behavior, multi-host ingress and actual
PulseFlow load have not been verified. Six-replica traffic distribution and migration
coordination require explicit operator configuration.

## Next step

In the next instrumentation task, export configured consumer/channel and budget
values and correlate application and container metrics using `host` and `replica`.
