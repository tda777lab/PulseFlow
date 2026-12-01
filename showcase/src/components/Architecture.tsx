export default function Architecture() {
    return (
        <section id="architecture">
            <h2>System Architecture</h2>

            <p>
                Asynchronous event ingestion across six application replicas
                deployed on three AWS EC2 hosts.
            </p>

            <svg
                viewBox="0 0 1000 340"
                width="100%"
                role="img"
                aria-label="PulseFlow system architecture"
                fontSize="16"
                textAnchor="middle"
                fill="#172033"
            >
                <defs>
                    <marker id="arrow" markerWidth="10" markerHeight="10"
                        refX="8" refY="3" orient="auto">
                        <path d="M0,0 L0,6 L9,3 Z" fill="#64748b" />
                    </marker>
                </defs>

                {/* Application boundary */}
                <rect x="380" y="20" width="270" height="250"
                    rx="12" fill="#eff6ff" stroke="#2563eb"
                    strokeDasharray="6 4" />

                <text x="515" y="45" fontWeight="bold">
                    6 Application Replicas
                </text>

                {/* Services */}
                <g fill="white" stroke="#94a3b8">
                    <rect x="20" y="65" width="150" height="60" rx="8" />
                    <rect x="210" y="65" width="130" height="60" rx="8" />
                    <rect x="400" y="65" width="230" height="60" rx="8" />
                    <rect x="400" y="185" width="230" height="60" rx="8" />
                    <rect x="790" y="65" width="180" height="60" rx="8" />
                    <rect x="790" y="185" width="180" height="60" rx="8" />
                    <rect x="210" y="185" width="130" height="60" rx="8" />
                    <rect x="20" y="185" width="150" height="60" rx="8" />
                </g>

                {/* Labels */}
                <text x="95" y="100">HTTP Clients</text>
                <text x="275" y="100">HAProxy</text>
                <text x="515" y="100">ASP.NET Core API</text>
                <text x="515" y="220">Background Consumers</text>
                <text x="880" y="100">Redis</text>
                <text x="880" y="220">RabbitMQ</text>
                <text x="275" y="220">PgBouncer</text>
                <text x="95" y="220">PostgreSQL</text>

                {/* Connections */}
                <g fill="none" stroke="#64748b" strokeWidth="2"
                    markerEnd="url(#arrow)">
                    <path d="M170 95 H210" />
                    <path d="M340 95 H400" />
                    <path d="M630 85 H790" />
                    <path d="M630 110 H710 V195 H790" />
                    <path d="M790 230 H630" />
                    <path d="M400 215 H340" />
                    <path d="M210 215 H170" />
                </g>

                <text x="710" y="72" fontSize="12">Rate limiting</text>
                <text x="745" y="178" fontSize="12">Publish</text>
                <text x="710" y="250" fontSize="12">Consume</text>

                {/* Observability */}
                <rect x="20" y="290" width="950" height="40"
                    rx="8" fill="#f1f5f9" stroke="#94a3b8" />

                <text x="495" y="315">
                    Observability: OpenTelemetry · Prometheus · Grafana
                </text>
            </svg>
        </section>
    );
}