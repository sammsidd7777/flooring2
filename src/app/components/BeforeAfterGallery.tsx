import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUpRight, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import {
  beforeAfterCategories,
  beforeAfterProjects,
  type BeforeAfterCategory,
  type BeforeAfterProject,
} from '../../data/beforeAfterProjects';

const categories: Array<'All projects' | BeforeAfterCategory> = ['All projects', ...beforeAfterCategories];
const whatsappNumber = '919319106111';

function getWhatsAppHref(project: BeforeAfterProject) {
  const message = [
    project.isDemo
      ? 'Hello, I saw a sample gallery visual and would like to enquire about carpet installation.'
      : `Hello, I'm interested in a carpet installation similar to "${project.title}".`,
    `Category: ${project.categories.join(', ')}.`,
    project.location ? `Location: ${project.location}.` : '',
    project.carpetType ? `Carpet type: ${project.carpetType}.` : '',
    'Please contact me to discuss a consultation.',
  ]
    .filter(Boolean)
    .join(' ');

  return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function BeforeAfterGallery() {
  const [activeCategory, setActiveCategory] = useState<(typeof categories)[number]>('All projects');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(
    beforeAfterProjects[0]?.id ?? null,
  );
  const [position, setPosition] = useState(50);
  const sliderRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const filteredProjects = useMemo(
    () =>
      activeCategory === 'All projects'
        ? beforeAfterProjects
        : beforeAfterProjects.filter((project) => project.categories.includes(activeCategory)),
    [activeCategory],
  );
  const activeProject =
    filteredProjects.find((project) => project.id === activeProjectId) ?? filteredProjects[0] ?? null;

  const positionFromPointer = (clientX: number) => {
    const bounds = sliderRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width === 0) return;
    setPosition(Math.min(100, Math.max(0, ((clientX - bounds.left) / bounds.width) * 100)));
  };

  const chooseCategory = (category: (typeof categories)[number]) => {
    const projects =
      category === 'All projects'
        ? beforeAfterProjects
        : beforeAfterProjects.filter((project) => project.categories.includes(category));
    setActiveCategory(category);
    setActiveProjectId(projects[0]?.id ?? null);
    setPosition(50);
  };

  const chooseProject = (project: BeforeAfterProject) => {
    setActiveProjectId(project.id);
    setPosition(50);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setPosition((current) => Math.max(0, current - 2));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setPosition((current) => Math.min(100, current + 2));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setPosition(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setPosition(100);
    }
  };

  return (
    <section className="section transformation-gallery" id="transformations" aria-labelledby="gallery-title">
      <div className="section-shell">
        <motion.div
          className="transformation-gallery__heading"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55 }}
        >
          <p className="eyebrow">Our work / real transformations</p>
          <h2 id="gallery-title">From Empty Spaces to Beautiful Floors</h2>
          <p>
            Explore how our professional carpet installation transforms residential and commercial
            spaces into comfortable, elegant environments.
          </p>
        </motion.div>

        <div className="transformation-gallery__filters" role="group" aria-label="Filter projects by category">
          {categories.map((category) => (
            <button
              className={activeCategory === category ? 'is-active' : ''}
              type="button"
              key={category}
              onClick={() => chooseCategory(category)}
              aria-pressed={activeCategory === category}
            >
              {category}
            </button>
          ))}
        </div>

        {activeProject ? (
          <>
            <div className="comparison-frame">
              <div
                className="comparison-slider"
                ref={sliderRef}
                onPointerDown={(event) => {
                  dragging.current = true;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  positionFromPointer(event.clientX);
                }}
                onPointerMove={(event) => {
                  if (dragging.current) positionFromPointer(event.clientX);
                }}
                onPointerUp={(event) => {
                  dragging.current = false;
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                }}
                onPointerCancel={() => {
                  dragging.current = false;
                }}
                onKeyDown={handleKeyDown}
                role="slider"
                tabIndex={0}
                aria-label={`Before and after comparison for ${activeProject.title}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(position)}
                aria-valuetext={`Before image shown to ${Math.round(position)} percent`}
              >
                <motion.img
                  key={`${activeProject.id}-after`}
                  className="comparison-slider__after"
                  src={activeProject.afterImage}
                  alt={`Completed carpet installation: ${activeProject.title}`}
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  initial={{ opacity: 0.75, scale: 1.01 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.35 }}
                />
                <div
                  className="comparison-slider__before"
                  style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
                  aria-hidden="true"
                >
                  {activeProject.beforeImage ? (
                    <motion.img
                      key={`${activeProject.id}-before`}
                      src={activeProject.beforeImage}
                      alt=""
                      draggable={false}
                      loading="lazy"
                      decoding="async"
                      initial={{ opacity: 0.75, scale: 1.01 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.35 }}
                    />
                  ) : (
                    <div
                      className="comparison-slider__placeholder"
                      style={{ width: `${position}%` }}
                    >
                      <span className="comparison-slider__placeholder-mark" aria-hidden="true">K</span>
                      <strong>{activeProject.beforeNote ?? 'Before photo unavailable'}</strong>
                      <span>Only verified project photographs are shown.</span>
                    </div>
                  )}
                </div>
                <span className="comparison-slider__label comparison-slider__label--before">Before</span>
                <span className="comparison-slider__label comparison-slider__label--after">After</span>
                {activeProject.isDemo && (
                  <span className="comparison-slider__demo-tag">
                    Sample visual · not a completed project
                  </span>
                )}
                <span className="comparison-slider__divider" style={{ left: `${position}%` }}>
                  <span className="comparison-slider__handle" aria-hidden="true">
                    <span />
                    <span />
                  </span>
                </span>
              </div>
            </div>

            <div className="comparison-controls">
              <span>Drag to compare</span>
              <button type="button" onClick={() => setPosition(50)}>
                <RotateCcw size={14} /> Reset comparison
              </button>
            </div>

            <div className="gallery-projects" aria-label="Projects in this category">
              {filteredProjects.map((project) => (
                <button
                  type="button"
                  className={`gallery-project${activeProject.id === project.id ? ' is-selected' : ''}`}
                  key={project.id}
                  onClick={() => chooseProject(project)}
                  aria-pressed={activeProject.id === project.id}
                >
                  <span className="gallery-project__number">
                    {String(filteredProjects.indexOf(project) + 1).padStart(2, '0')}
                  </span>
                  <span>{project.title}</span>
                  <span className="gallery-project__category">{project.categories[0]}</span>
                </button>
              ))}
            </div>

            <div className="gallery-project-info">
              <div>
                <p className="eyebrow">
                  {activeProject.isDemo ? 'Clearly labelled visual demo' : 'Project details'}
                </p>
                <h3>{activeProject.title}</h3>
                <p>{activeProject.description}</p>
                <div className="gallery-project-info__facts">
                  <span>{activeProject.categories.join(' · ')}</span>
                  {activeProject.location && <span>{activeProject.location}</span>}
                  {activeProject.carpetType && <span>{activeProject.carpetType}</span>}
                </div>
              </div>
              <div className="gallery-project-info__cta">
                <p>Interested in a similar transformation?</p>
                <a
                  className="button button--dark"
                  href={getWhatsAppHref(activeProject)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get installation consultation <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          </>
        ) : (
          <div className="gallery-empty-state">
            <p className="eyebrow">{activeCategory}</p>
            <h3>Project photos are being prepared.</h3>
            <p>
              We only show verified installation photos. No before-and-after set is available for this
              category yet.
            </p>
            <a
              className="text-link"
              href="https://wa.me/919319106111?text=Hello%2C%20I%27d%20like%20to%20ask%20about%20your%20carpet%20installation%20projects."
              target="_blank"
              rel="noopener noreferrer"
            >
              Ask us about a project <ArrowUpRight size={15} />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
