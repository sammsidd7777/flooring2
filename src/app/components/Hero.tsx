import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, type Variants } from 'motion/react';
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react';
import { Link } from 'react-router';

const autoplayIntervalMs = 5600;

interface HeroSlide {
  id: string;
  eyebrow: string;
  heading: string;
  highlight: string;
  description: string;
  image: string;
  imageAlt: string;
  collectionCta: string;
  destination?: string;
}

const defaultHeroSlides: HeroSlide[] = [
  {
    id: 'residential',
    eyebrow: 'Residential · Thoughtfully chosen',
    heading: 'Designed for Comfort.',
    highlight: 'Crafted for Living.',
    description:
      'Considered carpets and flooring, selected for the way you live and made to feel at home.',
    image: '/productImg/slider1.jpg',
    imageAlt: 'Sunlit living room with a textured area rug',
    collectionCta: 'Explore Collections',
  },
  {
    id: 'commercial',
    eyebrow: 'Commercial · Made for modern spaces',
    heading: 'Spaces That Inspire.',
    highlight: 'Built for Performance.',
    description:
      'Professional flooring solutions designed for modern offices and commercial environments.',
    image: '/serviceImg/company.jpeg',
    imageAlt: 'Commercial office carpet installation',
    collectionCta: 'Browse Commercial Carpets',
  },
  {
    id: 'hospitality',
    eyebrow: 'Hospitality · A warmer welcome',
    heading: 'Make Every Space.',
    highlight: 'Memorable.',
    description:
      'Elegant carpet solutions that bring warmth, character and comfort to hospitality spaces.',
    image: '/productImg/hotel carpet 2.jpeg',
    imageAlt: 'Patterned carpet in a hotel dining room',
    collectionCta: 'Discover Hospitality Carpets',
  },
  {
    id: 'flooring',
    eyebrow: 'Flooring · Considered in every detail',
    heading: 'A Foundation of.',
    highlight: 'Timeless Elegance.',
    description:
      'Discover thoughtfully selected carpets and flooring solutions for every environment.',
    image: '/productImg/slider2.jpg',
    imageAlt: 'Contemporary interior with layered flooring and carpet',
    collectionCta: 'Explore All Flooring',
  },
];

export function Hero() {
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [managedSlides, setManagedSlides] = useState<HeroSlide[] | null>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isAutoplayPaused = isHovering || isManuallyPaused || prefersReducedMotion;
  const heroSlides = managedSlides?.length ? managedSlides : defaultHeroSlides;
  const currentSlideIndex = activeSlideIndex % heroSlides.length;
  const activeSlide = heroSlides[currentSlideIndex];
  const slideNumber = String(currentSlideIndex + 1).padStart(2, '0');
  const playbackLabel = prefersReducedMotion
    ? 'Automatic playback disabled to respect reduced motion'
    : isManuallyPaused
      ? 'Resume automatic slides'
      : 'Pause automatic slides';
  const contentVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.11,
        delayChildren: prefersReducedMotion ? 0 : 0.12,
      },
    },
  };
  const textVariants: Variants = {
    hidden: { opacity: 0, y: prefersReducedMotion ? 0 : 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: prefersReducedMotion ? 0 : 0.48, ease: 'easeOut' },
    },
  };

  useEffect(() => {
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) return;
    let active = true;
    void import('../../lib/supabase').then(({ supabase }) => {
      if (!supabase) return;
      return supabase.from('banners').select('*').eq('is_enabled', true).order('display_order').then(({ data, error }) => {
        if (error) throw new Error(error.message);
        if (!active || !data?.length) return;
        setManagedSlides(data.map((banner) => ({
          id: banner.id,
          eyebrow: 'Krishna Enterprises · Featured',
          heading: banner.title,
          highlight: '',
          description: banner.subtitle,
          image: banner.image_url,
          imageAlt: banner.image_alt,
          collectionCta: banner.cta_text || 'Explore Collections',
          destination: banner.destination_url,
        })));
      });
    }).catch((error: unknown) => console.error('Published homepage banners could not be loaded:', error));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isAutoplayPaused) return;

    const intervalId = window.setInterval(() => {
      setActiveSlideIndex((current) => (current + 1) % heroSlides.length);
    }, autoplayIntervalMs);

    return () => window.clearInterval(intervalId);
  }, [activeSlideIndex, heroSlides.length, isAutoplayPaused]);

  useEffect(() => {
    const nextSlide = heroSlides[(currentSlideIndex + 1) % heroSlides.length];
    const preloadImage = new window.Image();
    preloadImage.decoding = 'async';
    preloadImage.src = nextSlide.image;
  }, [currentSlideIndex, heroSlides]);

  const showSlide = (index: number) => {
    setActiveSlideIndex((index + heroSlides.length) % heroSlides.length);
  };

  return (
    <section
      className="hero"
      aria-labelledby="hero-title"
      aria-roledescription="carousel"
      aria-label="Featured carpet and flooring solutions"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <div className="hero__visual" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.img
            key={activeSlide.id}
            className="hero__image"
            src={activeSlide.image}
            alt=""
            decoding="async"
            initial={{
              opacity: 0,
              scale: prefersReducedMotion ? 1 : 1.045,
            }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: prefersReducedMotion ? 0 : 0.8, ease: 'easeInOut' },
              scale: { duration: prefersReducedMotion ? 0 : autoplayIntervalMs / 1000, ease: 'linear' },
            }}
          />
        </AnimatePresence>
      </div>
      <div className="hero__shade" />

      <motion.div
        key={activeSlide.id}
        className="hero__content"
        variants={contentVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.p className="eyebrow hero__eyebrow" variants={textVariants}>
          {activeSlide.eyebrow}
        </motion.p>
        <h1 id="hero-title">
          <motion.span className="hero__title-line" variants={textVariants}>
            {activeSlide.heading}
          </motion.span>
          <motion.em variants={textVariants}>{activeSlide.highlight}</motion.em>
        </h1>
        <motion.p className="hero__intro" variants={textVariants}>
          {activeSlide.description}
        </motion.p>
        <motion.div className="hero__actions" variants={textVariants}>
          <Link className="button button--light" to="/visualize">
            Room Carpet Visualizer <ArrowUpRight size={16} />
          </Link>
          {activeSlide.destination?.startsWith('https://') ? (
          <a className="button button--outline-light" href={activeSlide.destination} target="_blank" rel="noopener noreferrer">
            {activeSlide.collectionCta} <ArrowUpRight size={16} />
          </a>
          ) : activeSlide.destination?.startsWith('/') ? (
          <Link className="button button--outline-light" to={activeSlide.destination}>
            {activeSlide.collectionCta} <ArrowUpRight size={16} />
          </Link>
          ) : (
          <Link className="button button--outline-light" to="/collections">
            {activeSlide.collectionCta} <ArrowUpRight size={16} />
          </Link>
          )}
          <a
            className="button button--outline-light"
            href="https://wa.me/919319106111?text=Hello%2C%20I%27d%20like%20to%20book%20a%20consultation."
            target="_blank"
            rel="noopener noreferrer"
          >
            Book a Consultation
          </a>
        </motion.div>
      </motion.div>

      <a className="hero__scroll" href="#collections" aria-label="Scroll to collections">
        <span>Discover the collection</span>
        <ArrowDown size={16} />
      </a>
      <span className="hero__caption">Krishna Enterprises · Carpets & flooring</span>

      <div className="hero__slider-controls" role="group" aria-label="Hero carousel controls">
        <span className="hero__slide-count" aria-hidden="true">
          {slideNumber}<span>/</span>{String(heroSlides.length).padStart(2, '0')}
        </span>
        <span className="hero__progress-track" aria-hidden="true">
          <span
            key={`${activeSlideIndex}-${isAutoplayPaused ? 'paused' : 'running'}`}
            className="hero__progress-fill"
            style={{ animationPlayState: isAutoplayPaused ? 'paused' : 'running' }}
          />
        </span>
        <div className="hero__indicators" role="group" aria-label="Choose a hero slide">
          {heroSlides.map((slide, index) => (
            <button
              className={`hero__indicator${index === activeSlideIndex ? ' is-active' : ''}`}
              key={slide.id}
              type="button"
              onClick={() => showSlide(index)}
              aria-label={`Show slide ${index + 1}: ${slide.eyebrow}`}
              aria-pressed={index === currentSlideIndex}
            >
              <span />
            </button>
          ))}
        </div>
        <button
          className="hero__control"
          type="button"
          onClick={() => showSlide(currentSlideIndex - 1)}
          aria-label="Previous hero slide"
        >
          <ChevronLeft size={17} strokeWidth={1.5} />
        </button>
        <button
          className="hero__control"
          type="button"
          onClick={() => showSlide(currentSlideIndex + 1)}
          aria-label="Next hero slide"
        >
          <ChevronRight size={17} strokeWidth={1.5} />
        </button>
        <button
          className="hero__control hero__control--playback"
          type="button"
          onClick={() => setIsManuallyPaused((paused) => !paused)}
          aria-label={playbackLabel}
          aria-pressed={isManuallyPaused}
          disabled={prefersReducedMotion}
        >
          {isManuallyPaused || prefersReducedMotion
            ? <Play size={14} strokeWidth={1.5} />
            : <Pause size={14} strokeWidth={1.5} />}
        </button>
        <span className="sr-only" aria-live="polite">
          Slide {currentSlideIndex + 1} of {heroSlides.length}: {activeSlide.eyebrow}
        </span>
      </div>
    </section>
  );
}
