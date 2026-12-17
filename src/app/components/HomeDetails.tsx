import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { projectsData } from '../../data/projectsData';

const solutions = [
  {
    number: '01',
    title: 'For the spaces you call home',
    description: 'Soft carpet underfoot, a considered bedroom finish or a living room made for lingering. Find a floor that feels like yours.',
    image: '/productImg/slider1.jpg',
    imageAlt: 'Warm, light-filled living room with a soft area rug',
    link: '/collections',
    linkText: 'Explore residential carpets',
    className: 'solution-card--home',
  },
  {
    number: '02',
    title: 'For places that bring people together',
    description: 'From focused workplaces to welcoming hospitality spaces, discover carpet solutions selected for your setting.',
    image: '/serviceImg/company.jpeg',
    imageAlt: 'Carpet tile installation in a contemporary office',
    link: '/portfolio',
    linkText: 'Explore commercial projects',
    className: 'solution-card--work',
  },
];

export function HomeDetails() {
  return (
    <>
      <section className="section solutions-section" aria-labelledby="solutions-title">
        <div className="section-shell">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Flooring for every setting</p>
              <h2 id="solutions-title">Spaces, made more yours.</h2>
            </div>
            <p className="section-heading__aside">Thoughtful carpet and flooring choices for the places where life happens.</p>
          </div>
          <div className="solutions-grid">
            {solutions.map((solution) => (
              <article className={`solution-card ${solution.className}`} key={solution.number}>
                <img
                  src={solution.image}
                  alt={solution.imageAlt}
                  loading="lazy"
                  decoding="async"
                />
                <div className="solution-card__content">
                  <span className="solution-card__number">{solution.number}</span>
                  <div>
                    <h3>{solution.title}</h3>
                    <p>{solution.description}</p>
                    <Link className="text-link" to={solution.link}>
                      {solution.linkText} <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section projects-section" id="projects">
        <div className="section-shell">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A few spaces we’ve worked on</p>
              <h2>Made real, one room at a time.</h2>
            </div>
            <Link className="text-link" to="/portfolio">
              View all projects <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="project-preview-grid">
            {projectsData.map((project, index) => (
              <Link className="project-preview" to="/portfolio" key={`${project.title}-${project.category}`}>
                <div className="project-preview__image">
                  <img
                    src={project.images[0]}
                    alt={`${project.category} project: ${project.title}`}
                    loading="lazy"
                    decoding="async"
                  />
                  <span className="project-preview__index">0{index + 1}</span>
                </div>
                <div className="project-preview__meta">
                  <span>{project.category} · {project.location}</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </div>
                <h3>{project.title}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="showroom-callout">
        <div className="showroom-callout__image" role="img" aria-label="Carpet and flooring installation detail" />
        <div className="showroom-callout__content">
          <p className="eyebrow">Come see, feel and compare</p>
          <h2>Some things are best experienced in person.</h2>
          <p>Visit our showroom to explore textures and talk through what will work beautifully in your space.</p>
          <a
            className="showroom-callout__location"
            href="https://maps.google.com/?q=Sangam+Vihar+New+Delhi+110062"
            target="_blank"
            rel="noopener noreferrer"
          >
            <MapPin size={17} />
            Sangam Vihar, New Delhi - 110062
          </a>
          <Link className="button button--dark" to="/contact">
            Get in touch <ArrowUpRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
