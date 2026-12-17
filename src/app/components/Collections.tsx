import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import { collectionsData } from '../../data/collectionsData';

const getVisibleCount = (width: number) => (width <= 700 ? 1 : width <= 1020 ? 2 : 4);
const transitionDuration = 640;

export function Collections() {
  const [imageIndex, setImageIndex] = useState(() => collectionsData.map(() => 0));
  const [activeIndex, setActiveIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(() =>
    typeof window === 'undefined' ? 4 : getVisibleCount(window.innerWidth),
  );
  const [direction, setDirection] = useState<-1 | 0 | 1>(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number; dragging: boolean } | null>(null);
  const suppressClick = useRef(false);
  const transitionTimeout = useRef<number | null>(null);
  const reduceMotion = Boolean(useReducedMotion());
  const visibleItems = Array.from(
    { length: Math.min(visibleCount, collectionsData.length) },
    (_, position) => (activeIndex + position) % collectionsData.length,
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setImageIndex((current) =>
        current.map((index, collectionIndex) => {
          const images = collectionsData[collectionIndex].image;
          return images.length ? (index + 1) % images.length : 0;
        }),
      );
    }, 5000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleResize = () => setVisibleCount(getVisibleCount(window.innerWidth));
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => () => {
    if (transitionTimeout.current !== null) window.clearTimeout(transitionTimeout.current);
  }, []);

  const moveCarousel = (step: -1 | 1) => {
    if (collectionsData.length < 2 || isAnimating) return;

    setDirection(step);
    setActiveIndex((current) => (current + step + collectionsData.length) % collectionsData.length);
    setIsAnimating(true);
    if (transitionTimeout.current !== null) window.clearTimeout(transitionTimeout.current);
    transitionTimeout.current = window.setTimeout(() => {
      setIsAnimating(false);
      transitionTimeout.current = null;
    }, reduceMotion ? 0 : transitionDuration + 50);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isAnimating || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    dragStart.current = { x: event.clientX, y: event.clientY, dragging: false };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    if (!start) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) > 8 && Math.abs(deltaX) > Math.abs(deltaY)) {
      start.dragging = true;
      setIsDragging(true);
      event.preventDefault();
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = dragStart.current;
    dragStart.current = null;
    setIsDragging(false);

    if (!start?.dragging) return;
    event.preventDefault();
    suppressClick.current = true;
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 0);
    moveCarousel(event.clientX < start.x ? 1 : -1);
  };

  const handlePointerCancel = () => {
    dragStart.current = null;
    setIsDragging(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      moveCarousel(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      moveCarousel(1);
    }
  };

  return (
    <motion.section
      className="section collections-section"
      id="collections"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduceMotion ? 0 : 0.48, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="section-shell">
        <motion.div
          className="section-heading"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <div>
            <p className="eyebrow">Made for living</p>
            <h2>Find your foundation.</h2>
          </div>
          <div className="collection-carousel__header-actions">
            <div className="collection-carousel__controls" aria-label="Collection carousel controls">
              <button
                type="button"
                onClick={() => moveCarousel(-1)}
                disabled={isAnimating || collectionsData.length < 2}
                aria-label="Previous collection"
              >
                <ArrowLeft size={17} />
              </button>
              <span aria-live="polite">
                {String(activeIndex + 1).padStart(2, '0')} / {String(collectionsData.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => moveCarousel(1)}
                disabled={isAnimating || collectionsData.length < 2}
                aria-label="Next collection"
              >
                <ArrowRight size={17} />
              </button>
            </div>
            <Link className="text-link" to="/collections">
              Explore all collections <ArrowUpRight size={16} />
            </Link>
          </div>
        </motion.div>

        <div className="collection-carousel">
          <div
            className={`collection-carousel__viewport${isDragging ? ' is-dragging' : ''}`}
            role="region"
            aria-label="Carpet collections carousel"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onClickCapture={(event) => {
              if (!suppressClick.current) return;
              event.preventDefault();
              event.stopPropagation();
              suppressClick.current = false;
            }}
          >
            <div className={`collection-grid${collectionsData.length < visibleCount ? ' collection-grid--few-items' : ''}`}>
              <AnimatePresence custom={direction} mode="popLayout">
                {visibleItems.map((index, position) => {
                  const collection = collectionsData[index];
                  const activeImage = collection.image[imageIndex[index]] ?? collection.image[0];

                  return (
                    <motion.article
                      className="collection-tile"
                      key={collection.title}
                      layout="position"
                      initial={{
                        opacity: 0,
                        x: reduceMotion || direction === 0 ? 0 : direction * 24,
                        y: !reduceMotion && direction === 0 ? 10 : 0,
                      }}
                      whileInView={{ opacity: 1, x: 0, y: 0 }}
                      exit={{
                        opacity: 0,
                        x: reduceMotion ? 0 : direction > 0 ? -24 : 24,
                      }}
                      viewport={{ once: true }}
                      transition={{
                        duration: reduceMotion ? 0 : transitionDuration / 1000,
                        delay: direction === 0 && !reduceMotion ? position * 0.07 : 0,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <Link
                        to="/collections"
                        className="collection-tile__link"
                        aria-label={`Explore ${collection.title}`}
                        draggable={false}
                      >
                        {activeImage && (
                          <img
                            className="collection-tile__image"
                            src={activeImage}
                            alt={`${collection.title} material`}
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                          />
                        )}
                        <span className="collection-tile__index">{String(index + 1).padStart(2, '0')}</span>
                        <span className="collection-tile__content">
                          <span className="collection-tile__subtitle">{collection.subtitle}</span>
                          <span className="collection-tile__title">{collection.title}</span>
                          <span className="collection-tile__more">Discover <ArrowRight size={15} /></span>
                        </span>
                      </Link>
                      <div className="collection-tile__dots" aria-label={`${collection.title} image selection`}>
                        {collection.image.map((image, imagePosition) => (
                          <button
                            key={image}
                            className={`collection-tile__dot${imageIndex[index] === imagePosition ? ' is-active' : ''}`}
                            type="button"
                            onClick={() =>
                              setImageIndex((current) =>
                                current.map((value, collectionPosition) =>
                                  collectionPosition === index ? imagePosition : value,
                                ),
                              )
                            }
                            aria-label={`Show image ${imagePosition + 1} of ${collection.title}`}
                            aria-pressed={imageIndex[index] === imagePosition}
                          />
                        ))}
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
          <div className="collection-carousel__pagination" aria-label="Current collection">
            {collectionsData.map((collection, index) => (
              <span
                key={collection.title}
                className={`collection-carousel__indicator${activeIndex === index ? ' is-active' : ''}`}
                aria-current={activeIndex === index ? 'true' : undefined}
                aria-label={`Slide ${index + 1}: ${collection.title}`}
              />
            ))}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
