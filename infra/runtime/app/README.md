# Application runtime

Runs HAProxy, two equivalent PulseFlow API replicas, and a one-shot database migration
service on one Linux application host. It uses the immutable GHCR image supplied by
`PULSEFLOW_IMAGE`; it never builds the API on that host.

The migration service overrides the image entrypoint with
`/app/migrations/pulseflow-migrations`. Both API replicas wait for that service to
exit successfully. HAProxy is the only application ingress and routes only to ready
API replicas.

## Required variables

- `PULSEFLOW_IMAGE`
- `PULSEFLOW_POSTGRES_HOST`
- `PULSEFLOW_POSTGRES_DB`
- `PULSEFLOW_POSTGRES_USER`
- `PULSEFLOW_POSTGRES_PASSWORD`
- `PULSEFLOW_RABBITMQ_HOST`
- `PULSEFLOW_RABBITMQ_USER`
- `PULSEFLOW_RABBITMQ_PASSWORD`
- `PULSEFLOW_REDIS_HOST`

Dependency hosts may be DNS names or IP addresses. PostgreSQL, RabbitMQ, and Redis
use their standard ports `5432`, `5672`, and `6379` respectively. The Compose file
constructs the existing application connection-string settings from these variables
and preserves the established queue, publisher, ingestion, and rate-limit values.

## Host port and storage

- Host port `80` is published to HAProxy container port `8080`.
- API ports `8081` and `8082` are bound to the private app address for Prometheus.
- This runtime has no persistent named volume; durable data belongs to the PostgreSQL,
  RabbitMQ, and Redis runtimes.

## Validate

Export placeholder values in the current shell, then run:

```powershell
docker compose -f infra/runtime/app/compose.yaml config
```

## API metrics

API replicas expose `/metrics` on private host ports `10.0.1.10:8081` and
`:8082`. These ports also expose the regular API and must be restricted to trusted
network clients; HAProxy denies public access to the metrics path. Prometheus scrapes
each address directly. See [metrics documentation](../../../docs/architecture/observability.md).

## Experimental replica budget

Compose defaults to 0.75 CPU and 768 MiB per API replica. Override these and the
existing application concurrency settings in `infra/runtime/app/.env`:

```dotenv
PULSEFLOW_CPU_LIMIT=0.75
PULSEFLOW_MEMORY_LIMIT_MIB=768
PULSEFLOW_CONSUMER_COUNT=1
PULSEFLOW_PUBLISHER_CHANNEL_COUNT=4
PULSEFLOW_APP_BIND_IP=10.0.1.10
```

The four settings are also passed to the API as environment variables for future
configuration metrics; consumers and publisher channels retain their existing
application configuration keys. Compose substitutes environment variables before
`.env` values. The values are experimental, not measured capacity. Two limits total
1536 MiB; check actual host memory and leave room for the OS and infrastructure.
The limit does not reserve memory or prevent swapping.

For another app host, set its own private bind IP. Use the same Compose project
name `pulseflow-app`; do not override it with `-p` or `COMPOSE_PROJECT_NAME`.
Additional API services need unique names (`api-3`, etc.), ports, matching HAProxy
backends and Prometheus targets. Multi-host ingress/load balancing and migration
coordination remain operator responsibilities; Compose alone does not distribute
replicas between hosts.
