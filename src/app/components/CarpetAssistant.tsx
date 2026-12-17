import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Bot,
  Calculator,
  ChevronRight,
  Eye,
  Headset,
  MessageCircle,
  Minus,
  Paperclip,
  Send,
  X,
} from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { carpetCatalog, type CarpetItem } from '../../data/carpetCatalog';
import { businessContact, createWhatsAppLink } from '../../config/businessContact';
import { AssistantProductCard } from './assistant/AssistantProductCard';
import { CallbackRequestForm } from './assistant/CallbackRequestForm';

type AssistantAction = 'find' | 'collections' | 'calculator' | 'visualizer' | 'custom' | 'agent' | 'callback' | 'enquiry';
type AssistantStatus = 'checking' | 'ready' | 'not-configured' | 'unavailable';
type ApiMessage = { role: 'user' | 'assistant'; content: string };
type ChatMessage = {
  id: number;
  role: 'assistant' | 'customer';
  text: string;
  products?: CarpetItem[];
  contactRequest?: { name: string; phone: string; need: string };
  contactOptions?: boolean;
  contactPage?: boolean;
};

class AssistantApiError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message);
    this.name = 'AssistantApiError';
  }
}

const initialMessage: ChatMessage = {
  id: 0,
  role: 'assistant',
  text: 'Welcome to Krishna Enterprises! Tell me about your space and I can help you explore our carpet collection. Human support is available whenever you need it.',
};

const assistantApiBase = import.meta.env.VITE_ASSISTANT_API_URL?.replace(/\/+$/, '') ?? '';

const quickActions: { id: AssistantAction; label: string; icon: typeof Bot }[] = [
  { id: 'find', label: 'Find My Perfect Carpet', icon: Bot },
  { id: 'collections', label: 'Explore Collections', icon: ChevronRight },
  { id: 'calculator', label: 'Calculate Carpet Size', icon: Calculator },
  { id: 'visualizer', label: 'Visualize in My Room', icon: Eye },
  { id: 'custom', label: 'Custom Carpet Enquiry', icon: MessageCircle },
  { id: 'agent', label: 'Talk to a Real Person', icon: Headset },
];

function formatProductPrice(product: CarpetItem) {
  return product.priceRange ? `Listed price range: ${product.priceRange}.` : 'No price range is listed.';
}

function isHumanSupportRequest(text: string) {
  return /\b(agent|human support|real person|representative|customer care|sales team|talk to|speak to|connect me|whatsapp|call me|quotation|quote|request a callback)\b/i.test(text)
    || /\b(kisi se baat|kisi se connect|mujhe call|call karna|baat karni hai|agent se|insaan se|representative se)\b/i.test(text);
}

export function CarpetAssistant() {
  const location = useLocation();
  const reduceMotion = Boolean(useReducedMotion());
  const [isOpen, setIsOpen] = useState(false);
  const [activeView, setActiveView] = useState<'chat' | 'callback'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [assistantStatus, setAssistantStatus] = useState<AssistantStatus>('checking');
  const messageSequence = useRef(1);
  const messageListRef = useRef<HTMLDivElement>(null);

  const contextualProduct = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const hashId = location.hash.match(/^#collection-(\d+)$/)?.[1];
    const id = Number(params.get('carpet') ?? params.get('product') ?? hashId);
    return Number.isInteger(id) ? carpetCatalog.find((product) => product.id === id) : undefined;
  }, [location.search]);

  const addMessage = (message: Omit<ChatMessage, 'id'>) => {
    setMessages((current) => [...current, { ...message, id: messageSequence.current++ }]);
  };

  useEffect(() => {
    let isCurrent = true;
    fetch(`${assistantApiBase}/api/assistant/status`)
      .then((response) => {
        if (!response.ok) throw new Error('Assistant status is unavailable.');
        return response.json() as Promise<{ configured?: boolean }>;
      })
      .then((status) => {
        if (isCurrent) setAssistantStatus(status.configured ? 'ready' : 'not-configured');
      })
      .catch(() => {
        if (isCurrent) setAssistantStatus('unavailable');
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: reduceMotion ? 'instant' : 'smooth',
    });
  }, [isOpen, messages, activeView, reduceMotion]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const beginHumanSupport = () => {
    setActiveView('chat');
    addMessage({
      role: 'assistant',
      text: 'Of course. There is no live chat agent connected on this website, but you can reach the Krishna Enterprises team directly using any option below.',
      contactOptions: true,
    });
  };

  const handleUserMessage = async (rawText: string, displayText = rawText) => {
    const text = rawText.trim();
    if (!text) return;
    setInput('');
    const conversation: ApiMessage[] = messages.map((message): ApiMessage => ({
      role: message.role === 'customer' ? 'user' : 'assistant',
      content: message.text,
    }));
    conversation.push({ role: 'user', content: text });
    conversation.splice(0, Math.max(0, conversation.length - 16));
    addMessage({ role: 'customer', text: displayText });

    if (isHumanSupportRequest(text)) {
      addMessage({
        role: 'assistant',
        text: 'Of course. There is no live chat agent connected on this website, but you can reach the Krishna Enterprises team directly using any option below.',
        contactOptions: true,
      });
      return;
    }

    setIsSending(true);
    try {
      const response = await fetch(`${assistantApiBase}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: conversation,
          contextualProductId: contextualProduct?.id,
        }),
      });
      const result = await response.json() as {
        reply?: string;
        productIds?: number[];
        error?: { code?: string; message?: string };
      };

      if (!response.ok) {
        throw new AssistantApiError(
          result.error?.message || 'The assistant could not answer right now.',
          result.error?.code,
        );
      }

      if (!result.reply?.trim()) throw new AssistantApiError('The assistant returned an empty response.');
      const productIds = new Set(Array.isArray(result.productIds) ? result.productIds : []);
      const products = carpetCatalog.filter((product) => productIds.has(product.id));
      addMessage({
        role: 'assistant',
        text: result.reply.trim(),
        products: products.length ? products : undefined,
      });
    } catch (error) {
      addMessage({
        role: 'assistant',
        text: error instanceof AssistantApiError && error.code === 'AI_NOT_CONFIGURED'
          ? 'The AI service is not configured, so I cannot generate a conversational answer yet. You can still contact the Krishna Enterprises team directly below.'
          : 'I could not get an AI response just now. No answer was generated; please try again or contact the Krishna Enterprises team below.',
        contactOptions: true,
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleAction = (action: AssistantAction) => {
    const actionLabel = quickActions.find((item) => item.id === action)?.label ?? action;
    if (action === 'agent') {
      addMessage({ role: 'customer', text: actionLabel });
      beginHumanSupport();
    } else if (action === 'callback') {
      addMessage({ role: 'customer', text: 'Request a Callback' });
      setActiveView('callback');
    } else if (action === 'enquiry') {
      addMessage({ role: 'customer', text: 'Send an Enquiry' });
      addMessage({
        role: 'assistant',
        text: 'You can contact the team directly, or open the website enquiry page.',
        contactOptions: true,
        contactPage: true,
      });
    } else {
      const prompts: Record<Exclude<AssistantAction, 'agent' | 'callback' | 'enquiry'>, string> = {
        find: 'Help me find a carpet that suits my space. Ask a useful follow-up question if you need more details.',
        collections: 'Please introduce the carpet types currently listed in the website catalogue and show relevant options.',
        calculator: 'Explain how I can measure a room and calculate the carpet area and wastage using the website calculator.',
        visualizer: 'Explain how to preview a carpet in my room using the website room visualizer.',
        custom: 'I have a custom carpet enquiry. Help me clarify what details the team will need and offer human assistance.',
      };
      void handleUserMessage(prompts[action], actionLabel);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleUserMessage(input);
  };

  const contactWhatsApp = (request?: { name: string; phone: string; need: string }) => {
    const message = request
      ? [
          'Hello Krishna Enterprises,',
          'I would like to speak with a representative.',
          `Name: ${request.name}`,
          `Contact number: ${request.phone}`,
          `Assistance needed: ${request.need}`,
          contextualProduct ? `I was viewing: ${contextualProduct.name}` : '',
        ].filter(Boolean).join('\n')
      : `Hello Krishna Enterprises, I need assistance with carpets. I was exploring your website and would like to speak with your representative.${contextualProduct ? ` I was viewing ${contextualProduct.name}.` : ''}`;

    return createWhatsAppLink(message, contextualProduct);
  };
  const generalWhatsApp = contactWhatsApp();
  const statusLabels: Record<AssistantStatus, string> = {
    checking: 'Checking AI service…',
    ready: 'AI provider configured · Messages sent for replies, not saved here',
    'not-configured': 'AI service is not configured · Human help is available',
    unavailable: 'AI service is unavailable · Human help is available',
  };
  const statusClass = assistantStatus === 'ready'
    ? 'assistant-status-dot--ready'
    : assistantStatus === 'not-configured' || assistantStatus === 'unavailable'
      ? 'assistant-status-dot--unavailable'
      : '';

  const assistantVariants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 14, scale: reduceMotion ? 1 : 0.98 },
    visible: { opacity: 1, y: 0, scale: 1, transition: { duration: reduceMotion ? 0 : 0.2 } },
    exit: { opacity: 0, y: reduceMotion ? 0 : 8, scale: reduceMotion ? 1 : 0.99, transition: { duration: reduceMotion ? 0 : 0.15 } },
  };

  return (
    <div className="carpet-assistant">
      <AnimatePresence>
        {isOpen && (
          <motion.section
            className="assistant-panel"
            role="dialog"
            aria-label="Krishna Carpet Assistant"
            aria-modal="false"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={assistantVariants}
          >
            <header className="assistant-panel__header">
              <span className="assistant-panel__brand-icon"><Bot size={19} /></span>
              <div className="assistant-panel__brand">
                <strong>Krishna Carpet Assistant</strong>
                <span>Carpet guidance · Human help available</span>
              </div>
              <button
                type="button"
                className="assistant-panel__agent"
                onClick={beginHumanSupport}
                aria-label="Talk to a Real Person"
                title="Talk to a Real Person"
              >
                <Headset size={16} /><span>Talk to an Agent</span>
              </button>
              <button
                type="button"
                className="assistant-panel__close"
                onClick={() => setIsOpen(false)}
                aria-label="Close carpet assistant"
              >
                <X size={19} />
              </button>
            </header>

            {contextualProduct && activeView === 'chat' && (
              <div className="assistant-context">
                <span>Viewing carpet</span>
                <strong>{contextualProduct.name}</strong>
                <span>{formatProductPrice(contextualProduct)}</span>
              </div>
            )}

            {activeView === 'callback' ? (
              <div className="assistant-panel__callback">
                <CallbackRequestForm
                  onBack={() => setActiveView('chat')}
                  productContext={contextualProduct}
                />
              </div>
            ) : (
              <>
                <div ref={messageListRef} className="assistant-conversation" aria-live="polite">
                  {messages.map((message) => (
                    <div className={`assistant-message assistant-message--${message.role}`} key={message.id}>
                      {message.role === 'assistant' && (
                        <span className="assistant-message__avatar"><Bot size={14} /></span>
                      )}
                      <div className="assistant-message__body">
                        <p className="assistant-message__text">{message.text}</p>
                        {message.products?.length ? (
                          <div className="assistant-product-list">
                            {message.products.map((product) => (
                              <AssistantProductCard key={product.id} product={product} />
                            ))}
                          </div>
                        ) : null}
                        {(message.contactOptions || message.contactRequest) && (
                          <div className="assistant-contact-card">
                            <span className="assistant-contact-card__label">Human assistance</span>
                            {message.contactRequest ? (
                              <>
                                <p>
                                  Prepared for {message.contactRequest.name} · {message.contactRequest.phone}
                                </p>
                                <p>{message.contactRequest.need}</p>
                              </>
                            ) : (
                              <p>Choose a direct contact method. This website does not connect a live agent or send your chat to the team.</p>
                            )}
                            {contactWhatsApp(message.contactRequest) && (
                              <a
                                className="assistant-contact-action assistant-contact-action--primary"
                                href={contactWhatsApp(message.contactRequest)}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <MessageCircle size={16} /> WhatsApp the team <ArrowUpRight size={14} />
                              </a>
                            )}
                            {businessContact.phone && (
                              <a className="assistant-contact-action" href={`tel:${businessContact.phone}`}>
                                <Headset size={15} /> Call {businessContact.phone}
                              </a>
                            )}
                            {businessContact.email && (
                              <a
                                className="assistant-contact-action"
                                href={`mailto:${businessContact.email}?subject=${encodeURIComponent('Carpet assistance request')}&body=${encodeURIComponent(message.contactRequest
                                  ? `Name: ${message.contactRequest.name}\nPhone: ${message.contactRequest.phone}\nAssistance: ${message.contactRequest.need}`
                                  : 'Hello Krishna Enterprises, I would like assistance with carpets.')}`}
                              >
                                <MessageCircle size={15} /> Email the team
                              </a>
                            )}
                            {message.contactPage && (
                              <Link
                                className="assistant-contact-action"
                                to="/contact"
                                onClick={() => setIsOpen(false)}
                              >
                                <ArrowUpRight size={15} /> Open Enquiry Form
                              </Link>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isSending && (
                    <div className="assistant-message assistant-message--assistant" role="status">
                      <span className="assistant-message__avatar"><Bot size={14} /></span>
                      <div className="assistant-message__body">
                        <p className="assistant-message__text assistant-message__text--typing">Thinking...</p>
                      </div>
                    </div>
                  )}
                </div>

                {messages.length === 1 && (
                  <div className="assistant-quick-actions" aria-label="Assistant quick actions">
                    {quickActions.map(({ id, label, icon: Icon }) => (
                      <button key={id} type="button" onClick={() => handleAction(id)}>
                        <Icon size={15} strokeWidth={1.7} />{label}<ChevronRight size={13} />
                      </button>
                    ))}
                    <button type="button" onClick={() => handleAction('callback')}>
                      <Paperclip size={15} strokeWidth={1.7} />Request a Callback<ChevronRight size={13} />
                    </button>
                    <button type="button" onClick={() => handleAction('enquiry')}>
                      <MessageCircle size={15} strokeWidth={1.7} />Send an Enquiry<ChevronRight size={13} />
                    </button>
                  </div>
                )}

                <footer className="assistant-panel__footer">
                  <p className="assistant-panel__disclosure">
                    <span className={`assistant-status-dot ${statusClass}`} />
                    {statusLabels[assistantStatus]} · Live inventory is not connected
                  </p>
                  <form className="assistant-composer" onSubmit={handleSubmit}>
                    <input
                      aria-label="Ask about carpets"
                      autoComplete="off"
                      maxLength={2000}
                      disabled={isSending}
                      onChange={(event) => {
                        setInput(event.target.value);
                      }}
                      placeholder="Ask about a carpet, room or service…"
                      value={input}
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || isSending}
                      aria-label="Send message"
                    >
                      {isSending ? <span className="assistant-send-spinner" aria-hidden="true" /> : <Send size={16} />}
                    </button>
                  </form>
                  <div className="assistant-footer-links">
                    <Link to="/carpet-calculator" onClick={() => setIsOpen(false)}>Calculator</Link>
                    <Link to="/visualize" onClick={() => setIsOpen(false)}>Visualizer</Link>
                    <button type="button" onClick={() => handleAction('agent')}>
                      <Headset size={13} /> Human help
                    </button>
                    <button type="button" onClick={() => handleAction('callback')}>
                      <Paperclip size={13} /> Callback
                    </button>
                    {generalWhatsApp && (
                      <a href={generalWhatsApp} target="_blank" rel="noopener noreferrer">
                        <MessageCircle size={13} /> WhatsApp
                      </a>
                    )}
                    {businessContact.phone && <a href={`tel:${businessContact.phone}`}>Call</a>}
                    {businessContact.email && <a href={`mailto:${businessContact.email}`}>Email</a>}
                  </div>
                </footer>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        className={`assistant-launcher${isOpen ? ' is-open' : ''}`}
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Minimize carpet assistant' : 'Open Krishna Carpet Assistant'}
        aria-expanded={isOpen}
        whileTap={reduceMotion ? undefined : { scale: 0.96 }}
      >
        {isOpen ? <Minus size={20} /> : <MessageCircle size={21} />}
        {!isOpen && <span>Ask our carpet consultant</span>}
      </motion.button>
    </div>
  );
}
