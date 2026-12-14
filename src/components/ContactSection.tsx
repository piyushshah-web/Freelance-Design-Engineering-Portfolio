import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  Trash2,
} from 'lucide-react';
import type { ServiceScopeId } from '../data/portfolio';

export type DeliveryStatus =
  | 'sending'
  | 'delivered'
  | 'activation-pending'
  | 'mailto-fallback';

export interface SavedInquiry {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  company: string;
  scope: ServiceScopeId;
  budget: string;
  timeline: string;
  message: string;
  submittedAt: string;
  deliveryStatus?: DeliveryStatus;
}

interface ContactSectionProps {
  selectedScope: ServiceScopeId;
  onSelectScope: (scope: ServiceScopeId) => void;
  prefillNote: string;
  prefillVersion: number;
}

const STORAGE_KEY = 'forma_code_inquiries_v1';
const STUDIO_EMAIL = 'piyushshahgzb1@gmail.com';
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${STUDIO_EMAIL}`;

const SCOPE_OPTIONS: { id: ServiceScopeId; label: string }[] = [
  { id: 'product-design', label: 'Product Design' },
  { id: 'design-system', label: 'Design System' },
  { id: 'web-engineering', label: 'Web Engineering' },
  { id: 'advisory', label: 'Advisory Retainer' },
];

const BUDGET_OPTIONS = [
  '$5k – $10k',
  '$10k – $25k',
  '$25k+',
  'Hourly / Retainer',
];

const TIMELINE_OPTIONS = [
  'Immediate (2 weeks)',
  '1–2 Months',
  'Flexible',
];

function formatScopeLabel(id: ServiceScopeId): string {
  return SCOPE_OPTIONS.find((item) => item.id === id)?.label ?? 'Product Design';
}

export function ContactSection({
  selectedScope,
  onSelectScope,
  prefillNote,
  prefillVersion,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [timeline, setTimeline] = useState(TIMELINE_OPTIONS[1]);
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSentButton, setShowSentButton] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<SavedInquiry | null>(
    null,
  );
  const [savedInquiries, setSavedInquiries] = useState<SavedInquiry[]>([]);
  const [emailCopied, setEmailCopied] = useState(false);
  const [summaryCopied, setSummaryCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedInquiry[];
        if (Array.isArray(parsed)) {
          setSavedInquiries(parsed);
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }, []);

  useEffect(() => {
    if (prefillVersion > 0 && prefillNote) {
      setShowSentButton(false);
      setSubmittedInquiry(null);
      setMessage(prefillNote);
      setErrors((prev) => ({ ...prev, message: '' }));
    }
  }, [prefillVersion, prefillNote]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(STUDIO_EMAIL);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      setEmailCopied(false);
    }
  };

  const handleCopySummary = async (inquiry: SavedInquiry) => {
    const summary = [
      `Reference: ${inquiry.referenceCode}`,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      inquiry.company ? `Company: ${inquiry.company}` : null,
      `Scope: ${formatScopeLabel(inquiry.scope)}`,
      `Budget: ${inquiry.budget}`,
      `Timeline: ${inquiry.timeline}`,
      `Brief: ${inquiry.message}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setSummaryCopied(true);
      window.setTimeout(() => setSummaryCopied(false), 2000);
    } catch {
      setSummaryCopied(false);
    }
  };

  const validateForm = () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!email.trim()) {
      nextErrors.email = 'Please provide a work or personal email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address (for example, alex@company.com).';
    }
    if (message.trim().length < 20) {
      nextErrors.message =
        'Share at least 20 characters about your product goals or timeline.';
    }
    return nextErrors;
  };

  const buildMailtoHref = (inquiry: SavedInquiry) => {
    const subject = `[Forma & Code] ${formatScopeLabel(inquiry.scope)} Inquiry (${inquiry.referenceCode})`;
    const body = [
      `Reference: ${inquiry.referenceCode}`,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      inquiry.company ? `Company: ${inquiry.company}` : null,
      `Scope: ${formatScopeLabel(inquiry.scope)}`,
      `Budget: ${inquiry.budget}`,
      `Timeline: ${inquiry.timeline}`,
      '',
      'Project Brief:',
      inquiry.message,
    ]
      .filter((line) => line !== null)
      .join('\n');

    return `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});

    const code = `INQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedCompany = company.trim();
    const trimmedMessage = message.trim();
    const inquiryId = `${Date.now()}`;

    const initialEntry: SavedInquiry = {
      id: inquiryId,
      referenceCode: code,
      name: trimmedName,
      email: trimmedEmail,
      company: trimmedCompany,
      scope: selectedScope,
      budget,
      timeline,
      message: trimmedMessage,
      submittedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      deliveryStatus: 'sending',
    };

    const initialUpdated = [initialEntry, ...savedInquiries].slice(0, 5);
    setSavedInquiries(initialUpdated);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initialUpdated));
    } catch {
      // Storage quota fallback
    }

    let latestEntry = initialEntry;

    // Turn the Send button green ("Sent Successfully") immediately, then reveal full receipt
    setShowSentButton(true);
    setName('');
    setEmail('');
    setCompany('');
    setMessage('');

    window.setTimeout(() => {
      setShowSentButton(false);
      setSubmittedInquiry((current) => current ?? latestEntry);
    }, 950);

    let finalStatus: DeliveryStatus = 'mailto-fallback';
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          company: trimmedCompany || 'Not provided',
          scope: formatScopeLabel(selectedScope),
          budget,
          timeline,
          message: trimmedMessage,
          reference: code,
          _subject: `[Forma & Code] New ${formatScopeLabel(selectedScope)} Inquiry from ${trimmedName}`,
          _replyto: trimmedEmail,
          _template: 'table',
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        success?: boolean | string;
        message?: string;
      } | null;

      if (response.ok && data) {
        if (data.success === true || data.success === 'true') {
          finalStatus = 'delivered';
        } else if (
          typeof data.message === 'string' &&
          data.message.toLowerCase().includes('activat')
        ) {
          finalStatus = 'activation-pending';
        }
      }
    } catch {
      finalStatus = 'mailto-fallback';
    } finally {
      window.clearTimeout(timeoutId);
    }

    latestEntry = { ...latestEntry, deliveryStatus: finalStatus };
    setSubmittedInquiry((prev) =>
      prev && prev.id === inquiryId ? { ...prev, deliveryStatus: finalStatus } : prev,
    );
    setSavedInquiries((prev) => {
      const next = prev.map((item) =>
        item.id === inquiryId ? { ...item, deliveryStatus: finalStatus } : item,
      );
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Storage quota fallback
      }
      return next;
    });
  };

  const handleResetReceipt = () => {
    setSubmittedInquiry(null);
    setSummaryCopied(false);
  };

  const handleClearSaved = () => {
    setSavedInquiries([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <section
      id="contact"
      className="border-t border-zinc-200 bg-white py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1200px] px-6 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16 items-start">
          {/* Left Column: Direct Details & Availability */}
          <div className="lg:col-span-5 space-y-8">
            <div className="space-y-4">
              <p className="text-sm font-medium text-[#2563EB]">
                Project Inquiry
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] text-balance">
                Let’s build your next release with clarity.
              </h2>
              <p className="text-base text-zinc-600 leading-relaxed">
                Share a short brief about what you are shipping, your target
                launch window, and where you need design or frontend leadership.
                Every inquiry is reviewed directly within one business day.
              </p>
            </div>

            <div className="border-t border-zinc-200 pt-6 space-y-4">
              <div className="flex items-center justify-between gap-4 py-1 text-sm">
                <span className="text-zinc-500">Availability</span>
                <span className="font-medium text-[#111111] tabular-nums">
                  Booking 2026 (2 slots open)
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-1 text-sm">
                <span className="text-zinc-500">Studio Hours</span>
                <span className="font-medium text-[#111111] tabular-nums">
                  Remote · EST (UTC−5)
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 py-1 text-sm">
                <span className="text-zinc-500">Response Time</span>
                <span className="font-medium text-[#111111]">
                  Under 24 business hours
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-[#FAF9F6] p-5 space-y-3">
              <p className="text-xs font-medium text-zinc-500">
                Prefer direct email?
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <a
                  href={`mailto:${STUDIO_EMAIL}`}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#111111] hover:text-[#2563EB] transition-colors"
                >
                  <Mail className="h-4 w-4 text-zinc-500" />
                  <span>{STUDIO_EMAIL}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                >
                  {emailCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-zinc-500" />
                      <span>Copy Address</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {savedInquiries.length > 0 && (
              <div className="rounded-2xl border border-zinc-200 bg-[#FAF9F6] p-5 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-[#111111]">
                    Your Sent Briefs ({savedInquiries.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleClearSaved}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear History</span>
                  </button>
                </div>
                <ul className="divide-y divide-zinc-200">
                  {savedInquiries.map((item) => (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 font-mono">
                        <span>{item.referenceCode}</span>
                        <span>{item.submittedAt}</span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-[#111111]">
                        {formatScopeLabel(item.scope)} · {item.budget}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-600 line-clamp-2">
                        {item.message}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column: Interactive Project Brief Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-zinc-200 bg-[#FAF9F6] p-6 sm:p-8">
              {submittedInquiry ? (
                <div className="space-y-6 py-4" role="status" aria-live="polite">
                  <div className="flex items-start gap-3">
                    {submittedInquiry.deliveryStatus === 'sending' ? (
                      <Loader2 className="mt-0.5 h-6 w-6 shrink-0 animate-spin text-[#2563EB]" />
                    ) : (
                      <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                    )}
                    <div className="space-y-1">
                      <p
                        className={`font-mono text-xs font-medium ${
                          submittedInquiry.deliveryStatus === 'sending'
                            ? 'text-[#2563EB]'
                            : 'text-emerald-700'
                        }`}
                      >
                        {submittedInquiry.deliveryStatus === 'sending'
                          ? `Sending to ${STUDIO_EMAIL}... · ${submittedInquiry.referenceCode}`
                          : submittedInquiry.deliveryStatus === 'delivered'
                            ? `Sent to ${STUDIO_EMAIL} · ${submittedInquiry.referenceCode}`
                            : submittedInquiry.deliveryStatus === 'activation-pending'
                              ? `Activation Email Sent to ${STUDIO_EMAIL} · ${submittedInquiry.referenceCode}`
                              : `Brief Saved (${submittedInquiry.referenceCode})`}
                      </p>
                      <h3 className="font-display text-2xl font-semibold text-[#111111]">
                        Thanks, {submittedInquiry.name}. Your brief is{' '}
                        {submittedInquiry.deliveryStatus === 'sending'
                          ? 'on its way.'
                          : submittedInquiry.deliveryStatus === 'delivered'
                            ? 'delivered.'
                            : 'ready.'}
                      </h3>
                      <p className="text-sm text-zinc-600 leading-relaxed">
                        {submittedInquiry.deliveryStatus === 'sending' ? (
                          <>
                            Dispatching your{' '}
                            <span className="font-medium text-[#111111]">
                              {formatScopeLabel(submittedInquiry.scope)}
                            </span>{' '}
                            brief to{' '}
                            <span className="font-medium text-[#111111]">
                              {STUDIO_EMAIL}
                            </span>
                            . Your summary is already saved below.
                          </>
                        ) : submittedInquiry.deliveryStatus === 'delivered' ? (
                          <>
                            Your{' '}
                            <span className="font-medium text-[#111111]">
                              {formatScopeLabel(submittedInquiry.scope)}
                            </span>{' '}
                            inquiry has been forwarded to{' '}
                            <span className="font-medium text-[#111111]">
                              {STUDIO_EMAIL}
                            </span>
                            . Forma &amp; Code will follow up at{' '}
                            <span className="font-medium text-[#111111]">
                              {submittedInquiry.email}
                            </span>{' '}
                            within 24 business hours.
                          </>
                        ) : submittedInquiry.deliveryStatus === 'activation-pending' ? (
                          <>
                            Check the inbox for{' '}
                            <span className="font-medium text-[#111111]">
                              {STUDIO_EMAIL}
                            </span>{' '}
                            and click the one-time FormSubmit activation link so
                            future submissions arrive automatically, or send
                            this brief directly via your email app below.
                          </>
                        ) : (
                          <>
                            Your brief for{' '}
                            <span className="font-medium text-[#111111]">
                              {formatScopeLabel(submittedInquiry.scope)}
                            </span>{' '}
                            is saved locally. Click{' '}
                            <span className="font-medium text-[#111111]">
                              Send via Email App
                            </span>{' '}
                            below to deliver it straight to{' '}
                            <span className="font-medium text-[#111111]">
                              {STUDIO_EMAIL}
                            </span>
                            .
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3 text-sm">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-zinc-500">Scope</p>
                        <p className="mt-0.5 font-medium text-[#111111]">
                          {formatScopeLabel(submittedInquiry.scope)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500">Budget Range</p>
                        <p className="mt-0.5 font-medium text-[#111111] tabular-nums">
                          {submittedInquiry.budget}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500">Timeline</p>
                        <p className="mt-0.5 font-medium text-[#111111]">
                          {submittedInquiry.timeline}
                        </p>
                      </div>
                    </div>
                    <div className="border-t border-zinc-100 pt-3">
                      <p className="text-xs text-zinc-500">Project Summary</p>
                      <p className="mt-1 text-zinc-700 leading-relaxed">
                        {submittedInquiry.message}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {submittedInquiry.deliveryStatus !== 'delivered' &&
                      submittedInquiry.deliveryStatus !== 'sending' && (
                        <>
                          <a
                            href={buildMailtoHref(submittedInquiry)}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                          >
                            <Mail className="h-4 w-4" />
                            <span>Send via Email App</span>
                          </a>
                          <form
                            action={`https://formsubmit.co/${STUDIO_EMAIL}`}
                            method="POST"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block"
                          >
                            <input
                              type="hidden"
                              name="name"
                              value={submittedInquiry.name}
                            />
                            <input
                              type="hidden"
                              name="email"
                              value={submittedInquiry.email}
                            />
                            <input
                              type="hidden"
                              name="scope"
                              value={formatScopeLabel(submittedInquiry.scope)}
                            />
                            <input
                              type="hidden"
                              name="budget"
                              value={submittedInquiry.budget}
                            />
                            <input
                              type="hidden"
                              name="timeline"
                              value={submittedInquiry.timeline}
                            />
                            <input
                              type="hidden"
                              name="message"
                              value={submittedInquiry.message}
                            />
                            <input
                              type="hidden"
                              name="_subject"
                              value={`[Forma & Code] Inquiry ${submittedInquiry.referenceCode}`}
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-[#111111] transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                            >
                              Activate Auto-Email (1-Time)
                            </button>
                          </form>
                        </>
                      )}
                    <button
                      type="button"
                      onClick={handleResetReceipt}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
                    >
                      <Check className="h-4 w-4" />
                      <span>Sent Successfully · Send Another</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopySummary(submittedInquiry)}
                      className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]"
                    >
                      {summaryCopied ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-600" />
                          <span>Summary Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 text-zinc-500" />
                          <span>Copy Brief Summary</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-6">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-[#111111]"
                      >
                        Full Name <span className="text-[#2563EB]">*</span>
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) {
                            setErrors((prev) => ({ ...prev, name: '' }));
                          }
                        }}
                        placeholder="Jordan Patel"
                        aria-invalid={Boolean(errors.name)}
                        className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB] ${
                          errors.name ? 'border-rose-500' : 'border-zinc-200'
                        }`}
                      />
                      {errors.name && (
                        <p className="flex items-center gap-1.5 text-xs text-rose-600">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{errors.name}</span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="block text-sm font-medium text-[#111111]"
                      >
                        Email Address <span className="text-[#2563EB]">*</span>
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) {
                            setErrors((prev) => ({ ...prev, email: '' }));
                          }
                        }}
                        placeholder="jordan@company.com"
                        aria-invalid={Boolean(errors.email)}
                        className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB] ${
                          errors.email ? 'border-rose-500' : 'border-zinc-200'
                        }`}
                      />
                      {errors.email && (
                        <p className="flex items-center gap-1.5 text-xs text-rose-600">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-company"
                      className="block text-sm font-medium text-[#111111]"
                    >
                      Company or Organization{' '}
                      <span className="text-zinc-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      id="contact-company"
                      name="company"
                      type="text"
                      autoComplete="organization"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Northstar Labs"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB]"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-sm font-medium text-[#111111]">
                      Engagement Scope
                    </span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {SCOPE_OPTIONS.map((option) => {
                        const active = selectedScope === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => onSelectScope(option.id)}
                            aria-pressed={active}
                            className={`rounded-lg border px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                              active
                                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:text-[#111111]'
                            }`}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <span className="block text-sm font-medium text-[#111111]">
                        Estimated Budget
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {BUDGET_OPTIONS.map((option) => {
                          const active = budget === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setBudget(option)}
                              aria-pressed={active}
                              className={`rounded-lg border px-3 py-2 text-xs font-medium tabular-nums transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                                active
                                  ? 'border-[#111111] bg-[#111111] text-white'
                                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <span className="block text-sm font-medium text-[#111111]">
                        Target Kickoff
                      </span>
                      <div className="grid grid-cols-1 gap-2">
                        {TIMELINE_OPTIONS.map((option) => {
                          const active = timeline === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => setTimeline(option)}
                              aria-pressed={active}
                              className={`rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
                                active
                                  ? 'border-[#111111] bg-[#111111] text-white'
                                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                              }`}
                            >
                              {option}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="contact-brief"
                        className="block text-sm font-medium text-[#111111]"
                      >
                        Project Goals & Context{' '}
                        <span className="text-[#2563EB]">*</span>
                      </label>
                      <span className="font-mono text-xs text-zinc-400 tabular-nums">
                        {message.length} chars
                      </span>
                    </div>
                    <textarea
                      id="contact-brief"
                      name="message"
                      rows={4}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (errors.message) {
                          setErrors((prev) => ({ ...prev, message: '' }));
                        }
                      }}
                      placeholder="Describe what you are building, current bottlenecks, and any key launch milestones..."
                      aria-invalid={Boolean(errors.message)}
                      className={`w-full rounded-lg border bg-white px-4 py-3 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB] ${
                        errors.message ? 'border-rose-500' : 'border-zinc-200'
                      }`}
                    />
                    {errors.message && (
                      <p className="flex items-center gap-1.5 text-xs text-rose-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{errors.message}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
                    <p className="text-xs text-zinc-500">
                      No spam or automated mailing lists—direct studio reply only.
                    </p>
                    <button
                      type="submit"
                      disabled={showSentButton}
                      className={`inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        showSentButton
                          ? 'bg-emerald-600 hover:bg-emerald-600 focus-visible:outline-emerald-600'
                          : 'bg-[#2563EB] hover:bg-[#1D4ED8] focus-visible:outline-[#2563EB]'
                      }`}
                    >
                      {showSentButton ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>Sent Successfully</span>
                        </>
                      ) : (
                        <>
                          <span>Send Project Inquiry</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
