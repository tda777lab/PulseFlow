import { infrastructureImages } from '../data/infrastructure';

export default function Infrastructure() {
    return (
        <section id="infrastructure">
            <h2>AWS Infrastructure</h2>

            <p>
                Distributed deployment on AWS EC2 in eu-central-1.
            </p>

            <div className="infrastructure-metrics">
                <div>
                    <strong>6</strong>
                    <span>EC2 instances</span>
                </div>

                <div>
                    <strong>3</strong>
                    <span>Application hosts</span>
                </div>

                <div>
                    <strong>4.5 vCPU</strong>
                    <span>Total API CPU quota</span>
                </div>
            </div>

            <h3>Deployment Stack</h3>

            <ul>
                <li>AWS VPC and Security Groups</li>
                <li>Amazon Linux 2023</li>
                <li>Docker and Docker Compose</li>
                <li>AWS Systems Manager</li>
                <li>Tailscale private network access</li>
                <li>GitHub Container Registry</li>
            </ul>

            <h3>Observability</h3>

            <ul>
                <li>OpenTelemetry</li>
                <li>Prometheus and Grafana</li>
                <li>cAdvisor and Node Exporter</li>
                <li>PostgreSQL and PgBouncer Exporters</li>
                <li>Amazon CloudWatch</li>
            </ul>

            <details>
                <summary>AWS Deployment Evidence</summary>

                <h4>EC2 Instances</h4>
                <img
                    src={infrastructureImages.ec2Instances}
                    alt="AWS EC2 instances"
                    loading="lazy"
                />

                <h4>VPC Topology</h4>
                <img
                    src={infrastructureImages.vpcTopology}
                    alt="AWS VPC resource map"
                    loading="lazy"
                />
            </details>
        </section>
    );
}