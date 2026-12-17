import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, MapPin, X } from 'lucide-react';

const showroomAddress = 'G/F, House No. I Ii-311/8, Sangam Vihar, New Delhi - 110062';
const directionsUrl = new URL('https://www.google.com/maps/dir/');
directionsUrl.searchParams.set('api', '1');
directionsUrl.searchParams.set('destination', showroomAddress);

export function FloatingLocation() {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = Boolean(useReducedMotion());

  const closePopup = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePopup();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className="floating-location" ref={containerRef}>
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="showroom-location-popup"
            className="floating-location__popup"
            role="dialog"
            aria-labelledby="showroom-location-title"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : 7 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
          >
            <header className="floating-location__header">
              <span className="floating-location__popup-icon" aria-hidden="true">
                <MapPin size={18} />
              </span>
              <h2 id="showroom-location-title">Visit Our Showroom</h2>
              <button
                type="button"
                className="floating-location__close"
                onClick={closePopup}
                aria-label="Close showroom address"
              >
                <X size={17} />
              </button>
            </header>
            <p className="floating-location__address">{showroomAddress}</p>
            <a
              className="floating-location__directions"
              href={directionsUrl.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              Get Directions <ArrowUpRight size={15} />
            </a>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        ref={triggerRef}
        type="button"
        className="floating-location__trigger"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Toggle showroom address"
        aria-expanded={isOpen}
        aria-controls="showroom-location-popup"
        aria-haspopup="dialog"
        whileTap={reduceMotion ? undefined : { scale: 0.95 }}
      >
        <MapPin size={20} strokeWidth={1.8} aria-hidden="true" />
      </motion.button>
    </div>
  );
}
