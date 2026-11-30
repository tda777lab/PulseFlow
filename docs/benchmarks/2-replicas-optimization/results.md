# Two-replica optimization benchmark

## Configuration

- EC2: t3.small
- API replicas: 2
- CPU limit: 0.75 vCPU per replica
- Memory limit: 768 MiB per replica
- Consumers: 8 per replica
- Publisher channels: 4 per replica
- HTTP batch size: 500 events
- Target load: 40,000 events/sec
- Duration: 60 seconds
- PostgreSQL table truncated before each run

## Results

| Metric | Chunk 100 | Chunk 500 |
|---|---:|---:|
| HTTP requests | 4,800 | 4,801 |
| Average latency | 81.58 ms | 47.49 ms |
| p95 latency | 204.25 ms | 98.69 ms |
| HTTP errors | 0 | 0 |
| Dropped iterations | 0 | 0 |
| Persisted events | 2,400,000 | 2,400,500 |
| Event count discrepancy | 0 | 0 |
| Peak unacknowledged messages | ~1,050 | ~8 |
| Peak CPU throttling | ~90% | ~65% |

## Grafana dashboards

### ChunkCapacity = 100

![Chunk 100](chunk-100.png)

### ChunkCapacity = 500

![Chunk 500](chunk-500.png)

## Conclusion

Increasing ChunkCapacity from 100 to 500 reduced average HTTP latency by approximately 42% and p95 latency by 52%.

Increasing the consumer count from 8 to 16 per replica in an earlier experiment caused publisher channel timeouts and HTTP errors. The underlying cause remains unconfirmed.

Selected configuration:

- ConsumerCount: 8
- ChunkCapacity: 500

## Limitations

Each configuration was benchmarked once on an initially empty table. AWS burstable CPU performance and database caching were not fully controlled. Peak infrastructure metrics are approximate dashboard readings.