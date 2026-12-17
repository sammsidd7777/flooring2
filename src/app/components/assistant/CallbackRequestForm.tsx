import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Mail, MessageCircle, Phone } from 'lucide-react';
import { businessContact, createWhatsAppLink } from '../../../config/businessContact';

interface CallbackDraft {
  name: string;
  phone: string;
  email: string;
  enquiryType: string;
  message: string;
}

interface CallbackRequestFormProps {
  onBack: () => void;
  productContext?: { id: number; name: string };
}

const initialDraft: CallbackDraft = {
  name: '',
  phone: '',
  email: '',
  enquiryType: '',
  message: '',
};

export function CallbackRequestForm({ onBack, productContext }: CallbackRequestFormProps) {
  const [draft, setDraft] = useState(initialDraft);
  const [preparedDraft, setPreparedDraft] = useState<CallbackDraft | null>(null);
  const [phoneError, setPhoneError] = useState('');
  const whatsappLink = preparedDraft
    ? createWhatsAppLink([
        'Hello Krishna Enterprises,',
        'I would like to request a callback.',
        `Name: ${preparedDraft.name}`,
        `Phone: ${preparedDraft.phone}`,
        preparedDraft.email ? `Email: ${preparedDraft.email}` : '',
        `Enquiry type: ${preparedDraft.enquiryType}`,
        `Message: ${preparedDraft.message}`,
      ].filter(Boolean).join('\n'), productContext)
    : undefined;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    if (!/^[0-9+() -]+$/.test(draft.phone) || draft.phone.replace(/\D/g, '').length < 7) {
      setPhoneError('Enter a valid contact number with at least 7 digits.');
      return;
    }

    setPhoneError('');
    setPreparedDraft(draft);
  };

  if (preparedDraft) {
    return (
      <section className="assistant-callback-confirmation" aria-live="polite">
        <span className="assistant-callback-confirmation__icon"><Check size={18} /></span>
        <p className="assistant-panel__eyebrow">Request prepared, not submitted</p>
        <h3>Your details are still on this device.</h3>
        <p>
          This website has no callback service configured, so your request was not sent or saved.
          Contact the team directly using one of these options.
        </p>
        <div className="assistant-contact-actions">
          {whatsappLink && (
            <a href={whatsappLink} target="_blank" rel="noopener noreferrer" className="assistant-contact-action assistant-contact-action--primary">
              <MessageCircle size={16} /> Send on WhatsApp
            </a>
          )}
          {businessContact.phone && (
            <a href={`tel:${businessContact.phone}`} className="assistant-contact-action">
              <Phone size={16} /> Call {businessContact.phone}
            </a>
          )}
          {businessContact.email && (
            <a
              href={`mailto:${businessContact.email}?subject=${encodeURIComponent(`Callback request: ${preparedDraft.enquiryType}`)}&body=${encodeURIComponent(`Name: ${preparedDraft.name}\nPhone: ${preparedDraft.phone}\n${preparedDraft.email ? `Email: ${preparedDraft.email}\n` : ''}Enquiry: ${preparedDraft.enquiryType}\nMessage: ${preparedDraft.message}`)}`}
              className="assistant-contact-action"
            >
              <Mail size={16} /> Email the team
            </a>
          )}
        </div>
        <button type="button" className="assistant-back-button" onClick={onBack}>
          <ArrowLeft size={15} /> Back to assistant
        </button>
      </section>
    );
  }

  return (
    <section className="assistant-callback">
      <button type="button" className="assistant-back-button" onClick={onBack}>
        <ArrowLeft size={15} /> Back to assistant
      </button>
      <p className="assistant-panel__eyebrow">Human support · Callback request</p>
      <h3>Tell us how we can help.</h3>
      <p className="assistant-callback__notice">
        Your details are used only to prepare a message here. Without a configured enquiry service,
        this form cannot send or store a callback request.
      </p>
      <form className="assistant-callback__form" onSubmit={handleSubmit}>
        <label>
          Your name
          <input
            autoComplete="name"
            maxLength={100}
            name="name"
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            required
            value={draft.name}
          />
        </label>
        <label>
          Contact number
          <input
            autoComplete="tel"
            inputMode="tel"
            maxLength={24}
            name="phone"
            onChange={(event) => {
              setDraft({ ...draft, phone: event.target.value });
              setPhoneError('');
            }}
            required
            type="tel"
            value={draft.phone}
          />
          {phoneError && <span className="assistant-field-error">{phoneError}</span>}
        </label>
        <label>
          Email <span>(optional)</span>
          <input
            autoComplete="email"
            maxLength={160}
            name="email"
            onChange={(event) => setDraft({ ...draft, email: event.target.value })}
            type="email"
            value={draft.email}
          />
        </label>
        <label>
          Enquiry type
          <select
            name="enquiryType"
            onChange={(event) => setDraft({ ...draft, enquiryType: event.target.value })}
            required
            value={draft.enquiryType}
          >
            <option value="">Choose a topic</option>
            <option>Carpet recommendation</option>
            <option>Product pricing or samples</option>
            <option>Measurement and installation</option>
            <option>Custom carpet enquiry</option>
            <option>Other assistance</option>
          </select>
        </label>
        <label>
          How can we help?
          <textarea
            maxLength={1000}
            name="message"
            onChange={(event) => setDraft({ ...draft, message: event.target.value })}
            required
            rows={3}
            value={draft.message}
          />
        </label>
        <button type="submit" className="assistant-submit-button">
          Prepare callback request <ArrowUpRight size={16} />
        </button>
      </form>
    </section>
  );
}
