import {
    baselineRuns,
    benchmarkImages,
    scalingRuns,
    optimizationRuns,
    type BenchmarkRun,
    benchmarkReports,
} from '../data/benchmarks';

function BenchmarkTable({ runs }: { runs: BenchmarkRun[] }) {
    return (
        <table>
            <thead>
                <tr>
                    <th>Target events/s</th>
                    <th>Target RPS</th>
                    <th>Avg latency</th>
                    <th>p95 latency</th>
                    <th>Accepted events</th>
                    <th>Errors</th>
                    <th>Dropped</th>
                </tr>
            </thead>

            <tbody>
                {runs.map(run => (
                    <tr key={run.eventsPerSecond}>
                        <td>{run.eventsPerSecond.toLocaleString('en-US')}</td>
                        <td>{run.requestsPerSecond}</td>
                        <td>{run.avgLatency} ms</td>
                        <td>{run.p95Latency} ms</td>
                        <td>{run.acceptedEvents.toLocaleString('en-US')}</td>
                        <td>{run.errors}</td>
                        <td>{run.dropped}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

export default function Benchmarks() {
    return (
        <section id="benchmarks">
            <h2>Performance Benchmarks</h2>

            <article id="baseline">
                <h3>01 | Baseline: Two Replicas</h3>

                <BenchmarkTable runs={baselineRuns} />

                <p>
                    Up to 40,000 events/sec accepted.
                    Application CPU saturation and queue accumulation observed.
                </p>

                <a href={benchmarkReports.baseline}
                    target="_blank" rel="noopener noreferrer">
                    View full benchmark report
                </a>

                <details>
                    <summary>Grafana dashboard</summary>
                    <a href={benchmarkImages.baseline} target="_blank" rel="noopener noreferrer">
                        <img
                            src={benchmarkImages.baseline}
                            alt="Two-replica baseline dashboard"
                            loading="lazy"
                        />
                    </a>
                </details>
            </article>

            <article id="optimization">
                <h3>02 | PostgreSQL Write Optimization</h3>

                <table>
                    <thead>
                        <tr>
                            <th>Chunk capacity</th>
                            <th>Avg latency</th>
                            <th>p95 latency</th>
                            <th>Persisted events</th>
                        </tr>
                    </thead>

                    <tbody>
                        {optimizationRuns.map(run => (
                            <tr key={run.chunkCapacity}>
                                <td>{run.chunkCapacity}</td>
                                <td>{run.avgLatency} ms</td>
                                <td>{run.p95Latency} ms</td>
                                <td>{run.persistedEvents.toLocaleString('en-US')}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <p>
                    Increasing write chunk capacity from 100 to 500
                    reduced p95 HTTP latency by approximately 52%.
                </p>

                <a href={benchmarkReports.optimization}
                    target="_blank" rel="noopener noreferrer">
                    View full benchmark report
                </a>

                <details>
                    <summary>Grafana dashboards</summary>

                    <h4>Chunk Capacity: 100</h4>
                    <a href={benchmarkImages.chunk100} target="_blank" rel="noopener noreferrer">
                        <img src={benchmarkImages.chunk100} alt="Chunk 100 dashboard" loading="lazy" />
                    </a>

                    <h4>Chunk Capacity: 500</h4>
                    <a href={benchmarkImages.chunk500} target="_blank" rel="noopener noreferrer">
                        <img src={benchmarkImages.chunk500} alt="Chunk 500 dashboard" loading="lazy" />
                    </a>
                </details>

            </article>

            <article id="scaling">
                <h3>03 | Horizontal Scaling: Six Replicas</h3>

                <BenchmarkTable runs={scalingRuns} />

                <p>
                    Threefold increase in demonstrated ingestion rate.
                    The primary observed bottleneck shifted toward
                    PostgreSQL persistence.
                </p>

                <a href={benchmarkReports.scaling}
                    target="_blank" rel="noopener noreferrer">
                    View full benchmark report
                </a>

                <details>
                    <summary>Grafana dashboards</summary>

                    <h4>40,000 events/sec</h4>
                    <a href={benchmarkImages.scaling40k} target="_blank" rel="noopener noreferrer">
                        <img src={benchmarkImages.scaling40k} alt="40k dashboard" loading="lazy" />
                    </a>

                    <h4>80,000 events/sec</h4>
                    <a href={benchmarkImages.scaling80k} target="_blank" rel="noopener noreferrer">
                        <img src={benchmarkImages.scaling80k} alt="80k dashboard" loading="lazy" />
                    </a>

                    <h4>120,000 events/sec</h4>
                    <a href={benchmarkImages.scaling120k} target="_blank" rel="noopener noreferrer">
                        <img src={benchmarkImages.scaling120k} alt="120k dashboard" loading="lazy" />
                    </a>
                </details>

            </article>

            <small>
                Each run lasted 60 seconds. Ingestion throughput
                does not represent sustained database write throughput.
                Maximum capacity and long-duration stability were not established.
            </small>
        </section>
    );
}