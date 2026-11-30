# PulseFlow — Two-replica baseline

**Date:** 2026-11-30 | **Environment:** AWS EC2, eu-central-1 | **Status:** Completed

## Configuration

- API image: `sha-16b930c268b4edd98f8e4639371d1e686950f756`.
- Load test script: `benchmarks/k6/ingestion.js` (commit `5b1fd38706f7c319ee5948610786c34ac87849de`).
- Two API replicas on one t3.small application host (2 vCPU, 2 GiB RAM), behind HAProxy.
- Per replica: 0.75 vCPU, 768 MiB RAM, 8 consumers, 4 publisher channels.
- PostgreSQL write chunk: 100 events; PgBouncer transaction pooling: 20 database connections, 300 client connections.
- RabbitMQ, Redis and PostgreSQL on separate dependency hosts (RabbitMQ and Redis share one host); dedicated monitoring host.
- k6 2.2.0 on Windows, accessing HAProxy through Tailscale. Constant arrival rate, 100 NDJSON events per request, 60 seconds per run.
- Prometheus scrape interval: 5 seconds.

## Results

| Target requests/s | Target events/s | HTTP 202 requests | Accepted events | Avg HTTP latency (ms) | p95 HTTP latency (ms) | Non-202 | Dropped iterations |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 10,000 | 6,001 | 600,100 | 27.87 | 32.86 | 0 | 0 |
| 200 | 20,000 | 12,001 | 1,200,100 | 26.56 | 31.99 | 0 | 0 |
| 300 | 30,000 | 18,001 | 1,800,100 | 28.13 | 43.65 | 0 | 0 |
| 400 | 40,000 | 24,000 | 2,400,000 | 29.51 | 49.89 | 0 | 0 |
| **Total** | — | **60,003** | **6,000,300** | — | — | **0** | **0** |

HTTP 202 confirms acceptance into the asynchronous ingestion pipeline, not completion of database writes.

## Database verification

After the final run and queue drain, the following query returned exactly the expected number of rows:

```sql
SELECT COUNT(*) FROM events WHERE source = 'k6-ingestion';
```

```text
 count
---------
 6000300
(1 row)
```

Expected: **6,000,300**. Observed: **6,000,300**. Count difference: **0**.

The `events` table and indexes occupied 1,331 MB (723 MB table, 608 MB indexes, as reported by PostgreSQL). This is an aggregate count reconciliation, not an event-by-event identity audit.

## Observations

- All four runs met the offered request rate without non-202 responses or dropped iterations.
- At 30,000 events/s, container CPU approached its configured quota and consumer utilization reached saturation intermittently.
- At 40,000 events/s, RabbitMQ backlog accumulated while API requests continued to return HTTP 202. The queue subsequently drained and the database count matched the total accepted events.
- PgBouncer showed no sustained client waiting during the observed runs. Container memory was not the apparent limiting resource.
- The 40,000 events/s figure is the tested ingress rate, **not** sustained PostgreSQL write throughput. Exact drain time and steady-state persistence capacity were not measured in this series.

These observations are based on the Grafana screenshot and short, sequential test runs. T3 CPU credit balance, VPN throughput and database growth were not controlled or independently measured for each run. Further tests are required to isolate the bottleneck and establish sustainable throughput and scaling efficiency.

## Evidence

[Open full Grafana dashboard screenshot](grafana.png)

Next experiment: tune consumer concurrency and write chunk size under the same per-replica resource limits, then compare against a six-replica deployment.
