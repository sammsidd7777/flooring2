const stats = [
  { number: '16+', label: 'Years of experience' },
  { number: '500+', label: 'Projects completed' },
  { number: '99%', label: 'Trusted by architects & builders' },
  { number: '15+', label: 'Installation team' },
];

export function Stats() {
  return (
    <section className="stats-band" aria-label="Krishna Enterprises at a glance">
      <div className="section-shell stats-band__grid">
        {stats.map((stat) => (
          <div className="stats-band__item" key={stat.label}>
            <span>{stat.number}</span>
            <p>{stat.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
