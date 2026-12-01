export interface EvidenceItem {
  id: string;
  title: string;
  description: string;
  technologies: string[];
  links: {
    label: string;
    url: string;
  }[];
}

const repo = 'https://github.com/tda777lab/PulseFlow';
const revision = '16b930c268b4edd98f8e4639371d1e686950f756';
const deployment = `${repo}/blob/691e37402d0b79cb6b90aed37045faf774152463`;

const source = `${repo}/blob/${revision}`;
const api = `${source}/src/PulseFlow.Api`;

export const evidenceItems: EvidenceItem[] = [
  {
    id: 'aspnet',
    title: 'ASP.NET Core',
    description: 'Asynchronous HTTP ingestion with HTTP 202 acceptance.',
    technologies: ['C#', '.NET 10', 'REST API'],
    links: [
      {
        label: 'Events Controller',
        url: `${api}/Ingestion/Http/EventsController.cs`,
      },
    ],
  },
  {
    id: 'rabbitmq',
    title: 'Asynchronous Messaging',
    description: 'Publisher confirms, channel pooling and concurrent background consumers.',
    technologies: ['RabbitMQ', 'AMQP', 'BackgroundService'],
    links: [
      {
        label: 'Publisher implementation',
        url: `${api}/Ingestion/Messaging/RabbitMq/RabbitMqIngestionBatchPublisher.cs`,
      },
      {
        label: 'Consumer implementation',
        url: `${api}/Ingestion/Messaging/EventParserConsumer.cs`,
      },
    ],
  },
  {
    id: 'redis',
    title: 'Distributed Rate Limiting',
    description: 'Global ingestion rate limiting shared across API replicas.',
    technologies: ['Redis', 'Lua', 'Fixed Window'],
    links: [
      {
        label: 'Rate limiter implementation',
        url: `${api}/Ingestion/RateLimiting/RedisIngestionRateLimiter.cs`,
      },
    ],
  },
  {
    id: 'postgresql',
    title: 'Batch Persistence',
    description: 'Transactional batch inserts with event deduplication.',
    technologies: ['PostgreSQL', 'EF Core', 'Npgsql', 'PgBouncer'],
    links: [
      {
        label: 'Persistence implementation',
        url: `${api}/Persistence/Events/EfCoreEventChunkStore.cs`,
      },
      {
        label: 'Database configuration',
        url: `${source}/infra/runtime/postgres/compose.yaml`,
      },
    ],
  },
  {
    id: 'observability',
    title: 'Application Observability',
    description: 'Runtime, HTTP, business and infrastructure metrics.',
    technologies: ['OpenTelemetry', 'Prometheus', 'Grafana'],
    links: [
      {
        label: 'Telemetry implementation',
        url: `${api}/Observability/ObservabilityExtensions.cs`,
      },
      {
        label: 'Business metrics',
        url: `${api}/Observability/PulseFlowMetrics.cs`,
      },
    ],
  },
    {
    id: 'aws',
    title: 'Cloud Infrastructure',
    description: 'Distributed deployment across six AWS EC2 instances.',
    technologies: ['AWS', 'EC2', 'VPC', 'SSM'],
    links: [
      {
        label: 'EC2 instances',
        url: `${deployment}/docs/benchmarks/aws-evidence/aws-ec2-instances.png`,
      },
      {
        label: 'VPC topology',
        url: `${deployment}/docs/benchmarks/aws-evidence/aws-vpc-resource-map.png`,
      },
    ],
  },
  {
    id: 'docker',
    title: 'Containerized Deployment',
    description: 'Containerized services with configurable CPU and memory limits.',
    technologies: ['Docker', 'Docker Compose', 'Linux', 'GHCR'],
    links: [
      {
        label: 'Application deployment',
        url: `${deployment}/infra/runtime/app/compose.yaml`,
      },
    ],
  },
  {
    id: 'haproxy',
    title: 'Load Balancing',
    description: 'Round-robin routing across six API replicas with readiness checks.',
    technologies: ['HAProxy', 'Health Checks'],
    links: [
      {
        label: 'HAProxy configuration',
        url: `${deployment}/infra/runtime/app/haproxy.scaled.cfg`,
      },
    ],
  },
  {
    id: 'load-testing',
    title: 'Performance Engineering',
    description: 'Constant-arrival-rate load testing and database count reconciliation.',
    technologies: ['k6', 'Benchmarking', 'Performance Analysis'],
    links: [
      {
        label: 'Load testing script',
        url: `${deployment}/benchmarks/k6/ingestion.js`,
      },
      {
        label: 'Scaling benchmark',
        url: `${deployment}/docs/benchmarks/6-replicas-scaling/results.md`,
      },
    ],
  },
];