export default function Hero() {
    return (
        <section id="overview">
            <span className="project-label">Engineering Showcase</span>
            <h1>PulseFlow</h1>
            <h2>Distributed Event Ingestion Platform</h2>

            <p>
                High-throughput event processing with ASP.NET Core,
                RabbitMQ, Redis and PostgreSQL on AWS.
            </p>

            <div className="hero-metrics">
                <div>
                    <strong>120,000</strong>
                    <span>Events/sec ingestion</span>
                </div>

                <div>
                    <strong>64.51 ms</strong>
                    <span>p95 HTTP latency</span>
                </div>

                <div>
                    <strong>7.2M</strong>
                    <span>Events persisted</span>
                </div>

                <div>
                    <strong>6</strong>
                    <span>API replicas</span>
                </div>
            </div>

            <p>
                Results from a 60-second load test on AWS.
                Zero HTTP errors, dropped iterations or event count discrepancies.
            </p>

            <div>
                <a href="#benchmarks">View benchmarks</a>
                <a href="https://github.com/tda777lab/PulseFlow">
                    View source code
                </a>
            </div>
        </section>
    );
}