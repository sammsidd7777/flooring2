import { Award, Clock3, Layers3 } from 'lucide-react';

const commitments = [
  {
    icon: Layers3,
    title: 'Materials with purpose',
    description: 'A considered range of carpet and flooring options for different spaces and ways of living.',
  },
  {
    icon: Award,
    title: 'Care in every detail',
    description: 'From product guidance to precise fitting, we bring attention and craft to the whole process.',
  },
  {
    icon: Clock3,
    title: 'Support that stays',
    description: 'A responsive team to help you make confident choices and move your project forward.',
  },
];

export function Commitment() {
  return (
    <section className="section commitment-section" id="about">
      <div className="section-shell">
        <div className="commitment-heading">
          <p className="eyebrow">The Krishna approach</p>
          <h2>A little more care, at every step.</h2>
          <p>Beautiful floors begin with good materials, considered advice and people who care about the finish.</p>
        </div>
        <div className="commitment-grid">
          {commitments.map(({ icon: Icon, title, description }, index) => (
            <article className="commitment-item" key={title}>
              <span className="commitment-item__index">0{index + 1}</span>
              <Icon size={25} strokeWidth={1.4} aria-hidden="true" />
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
