# Metrics and Prometheus

PulseFlow exposes `/metrics` for Prometheus. The provisioned **PulseFlow Performance
& Observability** dashboard shows ingestion, consumers, .NET, infrastructure and
per-replica resource saturation. Select a time range to compare load tests.

## What the metrics mean

| Metric | Meaning |
| --- | --- |
| `pulseflow_events_accepted_total` | Records in publisher-confirmed batches, before validation; includes invalid records and resubmissions. |
| `pulseflow_batches_published_total` | Publisher-confirmed batches, including empty batches and resubmissions. |
| `pulseflow_events_persisted_total` | New rows committed to PostgreSQL; duplicates add zero. |
| `pulseflow_events_rejected_total` | Invalid records observed by a consumer; redelivery may count them again. |
| `pulseflow_batches_processed_total` | Successful processing attempts before acknowledgement; redelivery may count them again. |
| `pulseflow_consumer_failures_total` | Failed processing attempts, excluding shutdown cancellation. |
| `pulseflow_consumer_processing_duration_seconds` | Processing attempt duration through cleanup, excluding acknowledgement. |
| `pulseflow_postgresql_persistence_duration_seconds` | Nonempty chunk persistence attempt, including failures and cancellation. |

Metrics are approximate, process-local signals; a crash can lose increments and a
restart resets counters. An absent series does not necessarily mean zero. Dashboard
queries are stored in `infra/runtime/monitoring/grafana/dashboards/`.

## Run and verify

The [app runtime](../../infra/runtime/app/README.md) documents its experimental
limits and `.env` settings. On each app host, set its private IP there and start
cAdvisor (it requires privileged host and Docker socket access):

```sh
PULSEFLOW_APP_BIND_IP=<private-app-ip> docker compose -f infra/runtime/cadvisor/compose.yaml up -d
docker compose --env-file infra/runtime/app/.env -f infra/runtime/app/compose.yaml up -d
docker compose -f infra/runtime/monitoring/compose.yaml up -d
```

Restrict API metrics ports and cAdvisor TCP 8080 to the monitoring host. The EC2
Terraform currently provides neither a monitoring host nor this access rule.
Prometheus and Grafana bind to monitoring-host loopback; HAProxy denies public
`/metrics` requests.

In Prometheus, check that `pulseflow-api` and `cadvisor` targets are UP. Verify
`container_spec_cpu_quota / container_spec_cpu_period` is `0.75` and
`container_spec_memory_limit_bytes` is `805306368` for each replica at the default
settings; then inspect **Replica Saturation** under load. Check OOM support on the
actual host: events may be missed between scrapes. CPU throttling is the percentage
of enforcement periods throttled, not the percentage of CPU time lost. On t3 hosts,
CPU credits also affect sustained capacity.

## Adding hosts and replicas

In `infra/runtime/monitoring/prometheus.yml`, give each app host a unique `host`
label on its cAdvisor and node-exporter targets. Give each API target the same
`host` and a `replica` matching its Compose service name. The dashboard joins
application and container metrics on `(host, replica)`; future consumer metrics can
use the same labels. Update HAProxy and ingress for new replicas, and reload or
restart Prometheus after target edits. Multi-host traffic distribution and migration
coordination remain operator responsibilities.

Deployment-specific scrape connectivity, Amazon Linux behavior and dashboard
signals still require verification. RabbitMQ metrics also require its Prometheus
plugin, which the current runtime does not enable.
