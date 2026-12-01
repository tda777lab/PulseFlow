import baselineDashboard from '../../../docs/benchmarks/2-replicas-baseline/grafana.png';
import chunk100 from '../../../docs/benchmarks/2-replicas-optimization/chunk-100.png';
import chunk500 from '../../../docs/benchmarks/2-replicas-optimization/chunk-500.png';
import scaling40k from '../../../docs/benchmarks/6-replicas-scaling/40k-events.png';
import scaling80k from '../../../docs/benchmarks/6-replicas-scaling/80k-events.png';
import scaling120k from '../../../docs/benchmarks/6-replicas-scaling/120k-events.png';

export const benchmarkImages = {
  baseline: baselineDashboard,
  chunk100,
  chunk500,
  scaling40k,
  scaling80k,
  scaling120k,
};

export interface BenchmarkRun {
  eventsPerSecond: number;
  requestsPerSecond: number;
  avgLatency: number;
  p95Latency: number;
  acceptedEvents: number;
  errors: number;
  dropped: number;
}

export const baselineRuns: BenchmarkRun[] = [
  { eventsPerSecond: 10000, requestsPerSecond: 100, avgLatency: 27.87, p95Latency: 32.86, acceptedEvents: 600100, errors: 0, dropped: 0 },
  { eventsPerSecond: 20000, requestsPerSecond: 200, avgLatency: 26.56, p95Latency: 31.99, acceptedEvents: 1200100, errors: 0, dropped: 0 },
  { eventsPerSecond: 30000, requestsPerSecond: 300, avgLatency: 28.13, p95Latency: 43.65, acceptedEvents: 1800100, errors: 0, dropped: 0 },
  { eventsPerSecond: 40000, requestsPerSecond: 400, avgLatency: 29.51, p95Latency: 49.89, acceptedEvents: 2400000, errors: 0, dropped: 0 },
];

export const scalingRuns: BenchmarkRun[] = [
  { eventsPerSecond: 40000, requestsPerSecond: 80, avgLatency: 52.77, p95Latency: 168.59, acceptedEvents: 2400500, errors: 0, dropped: 0 },
  { eventsPerSecond: 80000, requestsPerSecond: 160, avgLatency: 32.65, p95Latency: 62.26, acceptedEvents: 4800500, errors: 0, dropped: 0 },
  { eventsPerSecond: 120000, requestsPerSecond: 240, avgLatency: 32.46, p95Latency: 64.51, acceptedEvents: 7200000, errors: 0, dropped: 0 },
];

export const optimizationRuns = [
  {
    chunkCapacity: 100,
    avgLatency: 81.58,
    p95Latency: 204.25,
    persistedEvents: 2400000,
  },
  {
    chunkCapacity: 500,
    avgLatency: 47.49,
    p95Latency: 98.69,
    persistedEvents: 2400500,
  },
];

const benchmarkRepo = 'https://github.com/tda777lab/PulseFlow/blob';

export const benchmarkReports = {
  baseline: `${benchmarkRepo}/bf014bd60257461cce2cb09a399076e75d991e50/docs/benchmarks/2-replicas-baseline/results.md`,
  optimization: `${benchmarkRepo}/af3ac061508774be64b6f0493fe13ed0be31f55f/docs/benchmarks/2-replicas-optimization/results.md`,
  scaling: `${benchmarkRepo}/f8d6df45d66cb7b5afde57c7eae5abadf25ed421/docs/benchmarks/6-replicas-scaling/results.md`,
};