import { evidenceItems } from '../data/evidence';

export default function Evidence() {
    return (
        <section id="evidence">
            <h2>Technical Evidence</h2>

            <div className="evidence-grid">
                {evidenceItems.map(item => (
                    <article key={item.id} id={item.id}>
                        <h3>{item.title}</h3>
                        <p>{item.description}</p>

                        <div className="technology-tags">
                            {item.technologies.map(technology => (
                                <span key={technology}>{technology}</span>
                            ))}
                        </div>

                        <div className="evidence-links">
                            {item.links.map(link => (
                                <a key={link.url} href={link.url}
                                    target="_blank" rel="noopener noreferrer">
                                    {link.label}
                                </a>
                            ))}
                        </div>
                    </article>
                ))}
            </div>
        </section>
    );
}