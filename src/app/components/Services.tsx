import { ArrowRight, Check } from 'lucide-react';
import { Link } from 'react-router';

const steps = [
  {
    number: '01',
    title: 'A considered conversation',
    description: 'We learn about your space, practical needs and the feeling you want to create.',
  },
  {
    number: '02',
    title: 'On-site measurement',
    description: 'We assess the area and take careful measurements to guide material selection.',
  },
  {
    number: '03',
    title: 'Material, made personal',
    description: 'Explore suitable carpet options, finishes and samples with our team.',
  },
  {
    number: '04',
    title: 'Professional installation',
    description: 'Our installation team brings the plan together with care and attention to detail.',
  },
];

export function Services() {
  return (
    <section className="section installation-section" id="services">
      <div className="section-shell installation-layout">
        <div className="installation-intro">
          <p className="eyebrow">From first measure to final fit</p>
          <h2>Good work begins with a thoughtful process.</h2>
          <p>
            The right floor is more than a material choice. We help you navigate selection,
            measurement, supply and installation for your home or business.
          </p>
          <Link className="text-link" to="/services">
            Discover our services <ArrowRight size={16} />
          </Link>
          <a
            className="installation-intro__whatsapp"
            href="https://wa.me/919319106111?text=Hello%2C%20I%27d%20like%20to%20enquire%20about%20carpet%20installation."
            target="_blank"
            rel="noopener noreferrer"
          >
            Ask about installation on WhatsApp
          </a>
          <img
            src="/serviceImg/room2.jpeg"
            alt="Flooring installation in a residential room"
            className="installation-intro__image"
            loading="lazy"
            decoding="async"
          />
        </div>

        <ol className="installation-steps">
          {steps.map((step) => (
            <li className="installation-step" key={step.number}>
              <span className="installation-step__number">{step.number}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
              <Check className="installation-step__check" size={17} strokeWidth={1.5} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
