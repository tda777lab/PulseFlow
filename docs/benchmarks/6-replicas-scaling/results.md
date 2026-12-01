# Six-replica scaling benchmark

## Configuration

- Application EC2 instances: 3 × t3.small
- API replicas: 6
- Total application CPU quota: 4.5 vCPU
- Memory limit: 768 MiB per replica
- Consumers: 8 per replica, 48 total
- Publisher channels: 4 per replica, 24 total
- ChunkCapacity: 500
- HTTP batch size: 500 events
- PostgreSQL instance: c7i-flex.large
- PgBouncer pool size: 20
- Load balancing: HAProxy round-robin
- Test duration: 60 seconds per run
- PostgreSQL table truncated before each run

## Results

| Metric | 40k events/s | 80k events/s | 120k events/s |
|---|---:|---:|---:|
| Target HTTP RPS | 80 | 160 | 240 |
| HTTP requests | 4,801 | 9,601 | 14,400 |
| Average latency | 52.77 ms | 32.65 ms | 32.46 ms |
| p95 latency | 168.59 ms | 62.26 ms | 64.51 ms |
| HTTP errors | 0 | 0 | 0 |
| Dropped iterations | 0 | 0 | 0 |
| Accepted events | 2,400,500 | 4,800,500 | 7,200,000 |
| Persisted events | 2,400,500 | 4,800,500 | 7,200,000 |
| Event count discrepancy | 0 | 0 | 0 |
| Peak API CPU quota usage | ~50% | ~50% | ~55% |
| Peak unacknowledged batches | ~16 | ~3,500 | ~8,500 |

## Horizontal scaling comparison

| Metric | 2 replicas | 6 replicas |
|---|---:|---:|
| Application EC2 instances | 1 | 3 |
| Total application CPU quota | 1.5 vCPU | 4.5 vCPU |
| Consumers | 16 | 48 |
| Highest tested successful ingestion rate | 40,000 events/s | 120,000 events/s |
| HTTP errors at tested rate | 0 | 0 |
| Dropped iterations | 0 | 0 |

## Grafana dashboards

### 40,000 events/sec

![40k events](40k-events.png)

### 80,000 events/sec

![80k events](80k-events.png)

### 120,000 events/sec

![120k events](120k-events.png)

## Findings

- Horizontal scaling increased the demonstrated successful ingestion rate by 3×.
- HAProxy distributed requests across all six API replicas.
- At 120,000 events/sec, API containers retained CPU headroom.
- PostgreSQL approached CPU saturation at higher ingestion rates.
- PgBouncer exhibited connection contention during the 80k and 120k runs.
- RabbitMQ buffered incoming batches while consumers persisted events asynchronously.
- All accepted event counts matched PostgreSQL row counts after queue drainage.

## Conclusion

The six-replica deployment successfully accepted 7.2 million events in 60 seconds without HTTP errors or dropped iterations.

The primary observed bottleneck shifted from application CPU capacity toward the PostgreSQL persistence layer.

Across all three runs, 14,401,000 events were accepted and subsequently persisted with zero count discrepancy.

## Limitations

- Each load level was tested once.
- Tests used initially empty PostgreSQL tables.
- CPU credits, database caching and storage performance were not fully controlled.
- Infrastructure metrics are approximate dashboard readings.
- Matching event counts do not constitute an event-by-event integrity audit.
- The 120,000 events/sec result represents ingestion throughput, not sustained PostgreSQL write throughput.
- Maximum ingestion capacity and long-duration stability were not established.