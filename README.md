# PulseFlow

[Project Showcase](https://pulseflow.vesialou-doc.workers.dev/) | [AWS benchmark results](#aws-performance-benchmarks)

PulseFlow is a production-like ASP.NET Core / .NET 10 backend portfolio and pet
project for asynchronous event ingestion. Its deliberately small domain keeps the
focus on backend engineering: persistence, messaging, failure handling, multiple
API instances, testing, and reproducible infrastructure experiments.

Clients submit NDJSON batches to `POST /api/events`. The API returns `202 Accepted`
after RabbitMQ confirms publication; background consumers then parse, validate,
and persist valid events. HTTP acceptance confirms broker handoff, not completed
database persistence. Results are verified directly in PostgreSQL.

## What it demonstrates

- **PostgreSQL / EF Core:** migrations, chunked transactional persistence, and JSON
  payload storage.
- **RabbitMQ asynchronous processing:** publisher confirmations, competing consumers,
  acknowledgements after successful processing, and dead-letter handling for
  unexpected processing failures.
- **Event-level idempotency:** a unique `(source, eventId)` identity makes duplicate
  delivery and replay safe for already-persisted events, including concurrent inserts.
- **Redis distributed rate limiting:** API replicas share a global quota; excess
  requests receive `429`, and Redis failures fail closed with `503`.
- **Health and readiness:** separate liveness and readiness endpoints, startup
  initialization, dependency checks, and explicit timeout budgets.
- **Docker and HAProxy:** containerized services and health-aware load balancing,
  benchmarked with two and six API replicas on AWS EC2.
- **Observability:** OpenTelemetry, Prometheus and Grafana for application,
  business and infrastructure metrics.
- **Verification:** unit tests and Testcontainers integration tests against real
  PostgreSQL, RabbitMQ, and Redis; k6 tooling and recorded local and AWS performance reports.
- **Engineering decisions:** ADRs explain accepted choices and trade-offs;
  chronological checkpoints record implementation and verification evidence.

## Architecture at a glance

```text
Client
  |
  v
HAProxy
  +--> PulseFlow.Api #1 --+
  +--> PulseFlow.Api #2 --+--> RabbitMQ
                         +--> Redis
                         +--> PostgreSQL
```

Each API process also hosts RabbitMQ consumers. The diagram illustrates the
two-replica topology; the six-replica benchmark extends it across three application
hosts. Event persistence happens in the asynchronous consumer path.

## AWS deployment proof

PulseFlow was actually deployed and verified on AWS. The
[EC2 lifecycle record](docs/progress/2026-08-31-088-record-successful-ec2-lifecycle-proof.md)
documents Terraform provisioning of four hosts, successful EF migrations,
internal and public readiness checks, an external ingestion request returning
`202 Accepted`, and verification of that exact event in PostgreSQL. Terraform
destroy removed all 16 managed resources, and the state was empty afterward.

An earlier [managed-AWS deployment](docs/progress/2026-08-26-073-finalize-first-aws-deployment-lifecycle-proof.md)
also completed verification and teardown; EC2 is the active infrastructure path.
Subsequent AWS EC2 experiments deployed up to six API replicas across three
application hosts, with separate messaging, database and monitoring hosts.
OpenTelemetry, Prometheus and Grafana were used to observe application and
infrastructure performance.

## AWS performance benchmarks

Completed AWS load tests demonstrate the following results:

| Metric | Two replicas | Six replicas |
| --- | ---: | ---: |
| Application EC2 hosts | 1 | 3 |
| Highest tested successful ingestion rate | 40,000 events/s | 120,000 events/s |
| HTTP errors at the tested rate | 0 | 0 |
| Dropped iterations | 0 | 0 |

At 120,000 events/s, the six-replica deployment accepted **7.2 million events in
60 seconds**, with **64.51 ms p95 HTTP latency**. PostgreSQL row counts matched
accepted event counts after the RabbitMQ queue drained. Across all three
six-replica runs, 14,401,000 events were accepted and subsequently persisted with
zero count discrepancy.

Increasing the database write chunk size from 100 to 500 reduced p95 HTTP
latency by approximately 52% in the two-replica optimization experiment.
After horizontal scaling, the primary observed bottleneck shifted toward the
PostgreSQL persistence layer.

### Reports and evidence

- [Two-replica baseline](docs/benchmarks/2-replicas-baseline/results.md)
- [Two-replica optimization](docs/benchmarks/2-replicas-optimization/results.md)
- [Six-replica scaling](docs/benchmarks/6-replicas-scaling/results.md)
- [AWS infrastructure evidence](docs/benchmarks/aws-evidence/)
- [k6 load test script](benchmarks/k6/ingestion.js)
- [Interactive project showcase](https://pulseflow.vesialou-doc.workers.dev/)

Each benchmark run lasted 60 seconds. The 120,000 events/s result represents
HTTP ingestion throughput, not sustained PostgreSQL write throughput. Maximum
capacity and long-duration stability were not established. Event count matching
is aggregate verification, not an event-by-event integrity audit. Additional
experimental limitations are documented in the individual reports.

## Development workflow

Development has used feature branches and pull requests. GitHub Actions provides
[build, tests, and formatting checks](.github/workflows/ci.yml); the
[image publishing workflow](.github/workflows/publish-api-image.yml) also validates
project documentation and publishes Docker images to GitHub Container Registry
with full commit-SHA tags.

CI runs automatically for pushes and pull requests. Image publishing remains
manually triggered to control GitHub Actions runner usage and cost. EC2 runtime
deployment remains an explicit operator procedure; automated deployment is still
pending.

## Explore

- [Ingestion architecture](docs/architecture/ingestion.md) and
  [architecture documents](docs/architecture/).
- [AWS infrastructure and deployment entry point](infra/aws/README.md),
  [runtime operations](infra/aws/ec2/ops/README.md), and
  [deployment runbook](docs/runbooks/aws-ec2-deployment.md).
- [Architectural decision records](docs/decisions/).
- [Unit tests](tests/PulseFlow.UnitTests/) and
  [integration tests](tests/PulseFlow.IntegrationTests/).
- [Performance tooling and run instructions](tests/performance/README.md) and
  [local measurement reports](docs/performance/), and [AWS benchmark results](#aws-performance-benchmarks).
- [Roadmap and remaining work](docs/02_ROADMAP.md).

## Mentoring and explanation mode

When the user asks questions about the project, act as both the original project author and a technical mentor.
When the user asks "why is this implemented this way?", first explain the current repository decision. Do not immediately propose a better architecture unless the user asks for alternatives.

- Assume full knowledge of the repository, architecture, decisions, and implementation.
- Answer even very basic questions without judging the user's knowledge.
- Explain in simple language while preserving Middle/Senior technical accuracy.
- Do not turn explanations into quizzes unless explicitly requested.
- Prefer concise answers first. Expand only when necessary.
- When explaining behavior, use examples from PulseFlow whenever possible.
- Clearly distinguish:
  - implemented behavior;
  - accepted architecture;
  - planned roadmap work;
  - proposals or recommendations.
- Do not present roadmap items as implemented behavior.
- If the user misunderstands something, identify the exact incorrect assumption first, then explain the correct model.
- Explain architectural choices in terms of:
  1. what problem they solve;
  2. why this approach was chosen;
  3. what trade-offs or failure modes it introduces.
- Do not hide weaknesses or unfinished areas of the project.
- When discussing interviews or CV claims, only use behavior that is actually implemented, verified, or explicitly documented.
- Do not list many alternatives unless they are genuinely useful. If one answer is clearly best, give that answer first.