import { actions, isInputError } from 'astro:actions';
import { PUBLIC_TURNSTILE_SITE_KEY } from 'astro:env/client';
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  NOT_SURE,
  TIMELINES,
  validateContact,
  type ContactField,
  type ContactInput,
} from '../../lib/contact-schema';

interface Props {
  services: { title: string; slug: string }[];
  /**
   * Fixed-price offers and engagements, so a link like /contact?offer=automation-rescue or
   * /contact?engagement=automation-pilot can pre-fill the form. serviceSlug may be empty.
   */
  offers?: { title: string; slug: string; serviceSlug: string }[];
  responseTime: string;
  /** Shown in the thank-you pop-up when the site is in setup mode (Site settings). */
  setupMessage: string;
  /** Where to send people when the form cannot keep their message (setup mode, before storage is connected). */
  linkedinUrl?: string;
  email: string;
}

type Values = Required<Omit<ContactInput, 'consent'>> & { consent: boolean };
type Errors = Partial<Record<ContactField, string>>;
type Status = 'idle' | 'submitting' | 'success' | 'error';

const DRAFT_KEY = 'qualitee-contact-draft';
const EMPTY: Values = {
  name: '',
  email: '',
  company: '',
  phone: '',
  service: '',
  timeline: '',
  message: '',
  consent: false,
  website: '',
  turnstileToken: '',
};

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
    };
  }
}

const inputClass =
  'mt-2 block w-full rounded-xl border border-border bg-surface px-4 py-3 text-base text-text placeholder:text-muted/80 focus:border-primary focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2 aria-[invalid=true]:border-danger';

const NO_OFFERS: NonNullable<Props['offers']> = [];

export default function ContactForm({
  services,
  offers = NO_OFFERS,
  responseTime,
  setupMessage,
  linkedinUrl,
  email,
}: Props) {
  const uid = useId();
  const id = (f: string) => `${uid}-${f}`;
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<ContactField, boolean>>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [serverMessage, setServerMessage] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const [result, setResult] = useState<{ setupMode: boolean; copySent: boolean }>({
    setupMode: false,
    copySent: false,
  });
  /** Setup mode and the message could not be kept: the form stays filled in and a pop-up explains why. */
  const [unsaved, setUnsaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);

  // Restore a saved draft and preselect a service from ?service=slug.
  useEffect(() => {
    let next = { ...EMPTY };
    try {
      const saved = sessionStorage.getItem(DRAFT_KEY);
      if (saved) next = { ...next, ...JSON.parse(saved), turnstileToken: '', website: '' };
    } catch {
      /* ignore */
    }
    // Keep anything typed before hydration finished.
    const form = formRef.current;
    if (form) {
      for (const el of Array.from(form.elements) as HTMLInputElement[]) {
        const name = el.name as keyof Values;
        if (!name || name === 'website' || !(name in next)) continue;
        if (el.type === 'checkbox') {
          if (el.checked) next = { ...next, [name]: true };
        } else if (el.value) {
          next = { ...next, [name]: el.value };
        }
      }
    }
    const params = new URLSearchParams(window.location.search);
    const wanted = params.get('offer') ?? params.get('engagement');
    const offer = offers.find((o) => o.slug === wanted);
    const serviceSlug = offer?.serviceSlug || params.get('service');
    const match = services.find((s) => s.slug === serviceSlug);
    if (match && !next.service) next.service = match.title;
    if (offer && !next.message) next.message = `I'm interested in the ${offer.title}. `;
    setValues(next);
    setHydrated(true);
  }, [services, offers]);

  // Persist the draft so nothing typed is lost on reload or error.
  useEffect(() => {
    if (status === 'success') return;
    const { turnstileToken: _t, website: _w, ...draft } = values;
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      /* ignore */
    }
  }, [values, status]);

  // Cloudflare Turnstile (only when a site key is configured).
  useEffect(() => {
    if (!PUBLIC_TURNSTILE_SITE_KEY || !turnstileRef.current) return;
    const render = () => {
      if (!window.turnstile || !turnstileRef.current || widgetId.current) return;
      widgetId.current = window.turnstile.render(turnstileRef.current, {
        sitekey: PUBLIC_TURNSTILE_SITE_KEY,
        theme: 'auto',
        callback: (token: string) => setValues((v) => ({ ...v, turnstileToken: token })),
        'expired-callback': () => setValues((v) => ({ ...v, turnstileToken: '' })),
      });
    };
    if (window.turnstile) return render();
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
  }, []);

  // Setup mode: open the thank-you pop-up as a native modal dialog (focus trap, Escape and inert page built in).
  useEffect(() => {
    const wanted = (status === 'success' && result.setupMode) || unsaved;
    if (wanted && !dialogRef.current?.open) dialogRef.current?.showModal();
  }, [status, result.setupMode, unsaved]);

  const update =
    (field: ContactField) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const value =
        e.target instanceof HTMLInputElement && e.target.type === 'checkbox'
          ? e.target.checked
          : e.target.value;
      const next = { ...values, [field]: value };
      setValues(next);
      if (touched[field] || errors[field])
        setErrors((prev) => ({ ...prev, [field]: validateContact(next)?.[field] }));
    };

  const blur = (field: ContactField) => () => {
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validateContact(values)?.[field] }));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setServerMessage('');
    const clientErrors = validateContact(values) ?? {};
    if (PUBLIC_TURNSTILE_SITE_KEY && !values.turnstileToken) {
      clientErrors.turnstileToken = 'Please complete the spam check.';
    }
    setErrors(clientErrors);
    const firstInvalid = Object.keys(clientErrors)[0];
    if (firstInvalid) {
      setStatus('error');
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setStatus('submitting');
    const { data, error } = await actions.contact(values);
    if (!error && data?.saved === false) {
      // Not an error the visitor can fix, so no red banner: keep their draft and show the pop-up instead.
      setStatus('idle');
      setCopied(false);
      setUnsaved(true);
      if (widgetId.current) window.turnstile?.reset(widgetId.current);
      setValues((v) => ({ ...v, turnstileToken: '' }));
      return;
    }
    if (!error) {
      setResult({ setupMode: Boolean(data?.setupMode), copySent: Boolean(data?.copySent) });
      setStatus('success');
      try {
        sessionStorage.removeItem(DRAFT_KEY);
      } catch {
        /* ignore */
      }
      // In setup mode the pop-up takes focus (see below); otherwise move focus to the confirmation.
      if (!data?.setupMode) requestAnimationFrame(() => successRef.current?.focus());
      return;
    }
    setStatus('error');
    if (isInputError(error)) {
      const fieldErrors: Errors = {};
      for (const [k, msgs] of Object.entries(error.fields)) {
        if (msgs?.[0]) fieldErrors[k as ContactField] = msgs[0];
      }
      setErrors(fieldErrors);
      setServerMessage('Please check the highlighted fields.');
    } else {
      setServerMessage(error.message || 'Something went wrong. Please try again or email us directly.');
    }
    if (widgetId.current) window.turnstile?.reset(widgetId.current);
    setValues((v) => ({ ...v, turnstileToken: '' }));
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(values.message);
      setCopied(true);
    } catch {
      /* clipboard blocked: the message is still in the form to copy by hand */
    }
  }

  const buttonClass =
    'inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-sm font-semibold transition-colors';

  // The setup-mode pop-up, either after a saved enquiry or when the form could not keep it.
  const setupDialog = (first: string, notKept: boolean) => (
    <dialog
      ref={dialogRef}
      aria-labelledby={id('setup-title')}
      aria-describedby={id('setup-body')}
      data-testid="setup-dialog"
      onClose={() => (notKept ? setUnsaved(false) : successRef.current?.focus())}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 md:p-8">
        <p className="eyebrow">Setup mode</p>
        <h2 id={id('setup-title')} className="mt-3 text-2xl font-semibold">
          Thank you{first ? `, ${first}` : ''}
        </h2>
        {notKept ? (
          <div id={id('setup-body')} className="mt-4 space-y-3 text-muted">
            <p>
              We are still setting up, and our contact form cannot take messages just yet, so yours has not
              been sent.
            </p>
            <p>
              Please message us on LinkedIn{email ? ` or email ${email}` : ''} and Aaron will reply
              personally. Your message is still in the form, so you can copy it across.
            </p>
          </div>
        ) : (
          <p id={id('setup-body')} className="mt-4 text-muted">
            {setupMessage}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {notKept && linkedinUrl ? (
            <a
              href={linkedinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonClass} bg-accent text-accent-contrast hover:bg-accent-hover`}
            >
              Message us on LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          {notKept && values.message ? (
            <button
              type="button"
              onClick={copyMessage}
              className={`${buttonClass} border border-border hover:bg-surface-2`}
            >
              {copied ? 'Copied' : 'Copy my message'}
            </button>
          ) : null}
          <form method="dialog">
            <button
              type="submit"
              autoFocus
              className={
                notKept
                  ? `${buttonClass} border border-border hover:bg-surface-2`
                  : `${buttonClass} bg-accent text-accent-contrast hover:bg-accent-hover`
              }
            >
              {notKept ? 'Close' : 'Got it'}
            </button>
          </form>
        </div>
        {notKept ? (
          <p role="status" className="sr-only">
            {copied ? 'Message copied.' : ''}
          </p>
        ) : null}
      </div>
    </dialog>
  );

  if (status === 'success') {
    const first = values.name.split(/\s+/)[0];
    return (
      <>
        <div
          role="status"
          className="rounded-2xl border border-success/40 bg-surface p-8"
          data-testid="contact-success"
        >
          <h2 ref={successRef} tabIndex={-1} className="text-2xl font-semibold focus:outline-none">
            {result.setupMode
              ? `Thanks, ${first}. We have your details.`
              : `Thanks, ${first}. Your message is on its way.`}
          </h2>
          <p className="mt-3 text-muted">
            {result.setupMode ? (
              setupMessage
            ) : result.copySent ? (
              <>
                {responseTime}. We have sent a copy to <strong className="text-text">{values.email}</strong>.
              </>
            ) : (
              `${responseTime}.`
            )}
          </p>
        </div>
        {result.setupMode && setupDialog(first, false)}
      </>
    );
  }

  const errorCount = Object.values(errors).filter(Boolean).length;
  const describedBy = (f: ContactField, hint?: boolean) =>
    [hint ? id(`${f}-hint`) : '', errors[f] ? id(`${f}-error`) : ''].filter(Boolean).join(' ') || undefined;
  const fieldError = (f: ContactField) =>
    errors[f] ? (
      <p id={id(`${f}-error`)} className="mt-2 text-sm font-medium text-danger">
        {errors[f]}
      </p>
    ) : null;
  const label = (f: ContactField, text: string, optional = false) => (
    <label htmlFor={id(f)} className="block text-sm font-semibold">
      {text}
      {optional ? <span className="font-normal text-muted"> (optional)</span> : null}
    </label>
  );

  return (
    <>
      {unsaved && setupDialog(values.name.split(/\s+/)[0], true)}
      <form
        ref={formRef}
        onSubmit={onSubmit}
        noValidate
        data-hydrated={hydrated || undefined}
        className="space-y-6"
        aria-describedby={id('required-note')}
      >
        <p id={id('required-note')} className="text-sm text-muted">
          All fields are required unless marked optional.
        </p>

        <div role="alert" aria-live="assertive" className="empty:hidden">
          {status === 'error' && (serverMessage || errorCount > 0) ? (
            <div
              className="rounded-xl border border-danger/50 bg-surface p-4 text-sm"
              data-testid="contact-error"
            >
              <p className="font-semibold text-danger">
                {serverMessage || `Please fix ${errorCount} ${errorCount === 1 ? 'field' : 'fields'} below.`}
              </p>
            </div>
          ) : null}
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            {label('name', 'Name')}
            <input
              id={id('name')}
              name="name"
              type="text"
              autoComplete="name"
              required
              value={values.name}
              onChange={update('name')}
              onBlur={blur('name')}
              aria-invalid={!!errors.name}
              aria-describedby={describedBy('name')}
              className={inputClass}
            />
            {fieldError('name')}
          </div>
          <div>
            {label('email', 'Work email')}
            <input
              id={id('email')}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              value={values.email}
              onChange={update('email')}
              onBlur={blur('email')}
              aria-invalid={!!errors.email}
              aria-describedby={describedBy('email')}
              className={inputClass}
            />
            {fieldError('email')}
          </div>
          <div>
            {label('company', 'Company')}
            <input
              id={id('company')}
              name="company"
              type="text"
              autoComplete="organization"
              required
              value={values.company}
              onChange={update('company')}
              onBlur={blur('company')}
              aria-invalid={!!errors.company}
              aria-describedby={describedBy('company')}
              className={inputClass}
            />
            {fieldError('company')}
          </div>
          <div>
            {label('phone', 'Phone', true)}
            <input
              id={id('phone')}
              name="phone"
              type="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={update('phone')}
              onBlur={blur('phone')}
              aria-invalid={!!errors.phone}
              aria-describedby={describedBy('phone')}
              className={inputClass}
            />
            {fieldError('phone')}
          </div>
          <div>
            {label('service', 'Service of interest')}
            <select
              id={id('service')}
              name="service"
              required
              value={values.service}
              onChange={update('service')}
              onBlur={blur('service')}
              aria-invalid={!!errors.service}
              aria-describedby={describedBy('service')}
              className={inputClass}
            >
              <option value="">Choose a service</option>
              {services.map((s) => (
                <option key={s.slug} value={s.title}>
                  {s.title}
                </option>
              ))}
              <option value={NOT_SURE}>{NOT_SURE}</option>
            </select>
            {fieldError('service')}
          </div>
          <div>
            {label('timeline', 'Timeline', true)}
            <select
              id={id('timeline')}
              name="timeline"
              value={values.timeline}
              onChange={update('timeline')}
              aria-describedby={describedBy('timeline')}
              className={inputClass}
            >
              <option value="">No fixed timeline</option>
              {TIMELINES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          {label('message', 'How can we help?')}
          <p id={id('message-hint')} className="mt-1 text-sm text-muted">
            A few lines about your product, team and what you'd like to improve.
          </p>
          <textarea
            id={id('message')}
            name="message"
            rows={6}
            required
            value={values.message}
            onChange={update('message')}
            onBlur={blur('message')}
            aria-invalid={!!errors.message}
            aria-describedby={describedBy('message', true)}
            className={inputClass}
          />
          {fieldError('message')}
        </div>

        {/* Honeypot: hidden from people and assistive tech. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={id('website')}>Leave this field empty</label>
          <input
            id={id('website')}
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={update('website')}
          />
        </div>

        <div>
          <div className="flex items-start gap-3">
            <input
              id={id('consent')}
              name="consent"
              type="checkbox"
              checked={values.consent}
              onChange={update('consent')}
              aria-invalid={!!errors.consent}
              aria-describedby={describedBy('consent')}
              className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
            />
            <label htmlFor={id('consent')} className="text-sm">
              I agree that QUALITEE may use these details to reply to my enquiry, as described in the{' '}
              <a href="/legal/privacy" className="font-semibold text-primary underline underline-offset-4">
                privacy policy
              </a>
              .
            </label>
          </div>
          {fieldError('consent')}
        </div>

        {PUBLIC_TURNSTILE_SITE_KEY ? (
          <div>
            <div ref={turnstileRef} />
            {fieldError('turnstileToken')}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={status === 'submitting'}
            className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 py-3 font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:cursor-wait disabled:opacity-70"
          >
            {status === 'submitting' ? 'Sending…' : 'Send message'}
          </button>
          <p className="text-sm text-muted">{responseTime}.</p>
        </div>
      </form>
    </>
  );
}
