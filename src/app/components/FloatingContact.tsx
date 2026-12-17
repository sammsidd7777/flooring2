import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MessageCircle, Phone, X } from 'lucide-react';

const phoneNumber = '+919625852201';
const whatsappUrl =
  "https://wa.me/919319106111?text=Hello%2C%20I%27d%20like%20to%20enquire%20about%20carpets%20and%20flooring.";

export function FloatingContact() {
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
    <div className="floating-contact" ref={containerRef}>
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="floating-contact-popup"
            className="floating-contact__popup"
            role="dialog"
            aria-labelledby="floating-contact-title"
            initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
          >
            <header className="floating-contact__header">
              <div>
                <p className="floating-contact__eyebrow">Krishna Enterprises</p>
                <h2 id="floating-contact-title">Get in touch</h2>
              </div>
              <button
                type="button"
                className="floating-contact__close"
                onClick={closePopup}
                aria-label="Close contact options"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </header>
            <nav className="floating-contact__options" aria-label="Contact options">
              <a className="floating-contact__option" href={`tel:${phoneNumber}`}>
                <Phone size={15} aria-hidden="true" />
                <span>Direct Call</span>
              </a>
              <a
                className="floating-contact__option floating-contact__option--whatsapp"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle size={15} aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </nav>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        ref={triggerRef}
        type="button"
        className="floating-contact__trigger"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Toggle contact options"
        aria-expanded={isOpen}
        aria-controls="floating-contact-popup"
        aria-haspopup="dialog"
        whileTap={reduceMotion ? undefined : { scale: 0.95 }}
      >
        <Phone size={19} strokeWidth={1.8} aria-hidden="true" />
      </motion.button>
    </div>
  );
}
