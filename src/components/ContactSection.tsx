import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import type { ServiceScopeId } from '../data/portfolio';
import {
  BUDGET_OPTIONS,
  formatBudgetLabel,
  formatScopeLabel,
  postInquiryToBackend,
  SCOPE_OPTIONS,
  TIMELINE_OPTIONS,
  validateInquiryFields,
  type DeliveryStatus,
  type SavedInquiry,
} from '../lib/inquiries';
import { BrandLogoMark } from './BrandLogo';

interface ContactSectionProps {
  selectedScope: ServiceScopeId;
  onSelectScope: (scope: ServiceScopeId) => void;
  prefillNote: string;
  prefillVersion: number;
  savedInquiries: SavedInquiry[];
  onInquirySaved: (inquiry: SavedInquiry) => void;
  onInquiryStatusUpdated: (inquiryId: string, status: DeliveryStatus) => void;
  onClearSavedInquiries: () => void;
}

export function ContactSection({
  selectedScope,
  onSelectScope,
  prefillNote,
  prefillVersion,
  savedInquiries,
  onInquirySaved,
  onInquiryStatusUpdated,
  onClearSavedInquiries,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [customScope, setCustomScope] = useState('');
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [customBudget, setCustomBudget] = useState('');
  const [timeline, setTimeline] = useState(TIMELINE_OPTIONS[1]);
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSentButton, setShowSentButton] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<SavedInquiry | null>(
    null,
  );
  const [summaryCopied, setSummaryCopied] = useState(false);

  useEffect(() => {
    if (prefillVersion > 0 && prefillNote) {
      setShowSentButton(false);
      setSubmittedInquiry(null);
      setMessage(prefillNote);
      setErrors((prev) => ({ ...prev, message: '' }));
    }
  }, [prefillVersion, prefillNote]);

  const handleCopySummary = async (inquiry: SavedInquiry) => {
    const summary = [
      `Reference: ${inquiry.referenceCode}`,
      `Name: ${inquiry.name}`,
      `Email: ${inquiry.email}`,
      inquiry.company ? `Company: ${inquiry.company}` : null,
      `Scope: ${formatScopeLabel(inquiry.scope, inquiry.customScope)}`,
      `Budget: ${formatBudgetLabel(inquiry.budget, inquiry.customBudget)}`,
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateInquiryFields({
      name,
      email,
      company,
      scope: selectedScope,
      customScope,
      budget,
      customBudget,
      message,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});

    const code = `INQ-${Math.floor(1000 + Math.random() * 9000)}`;
    const trimmedName = name.trim().slice(0, 100);
    const trimmedEmail = email.trim().slice(0, 160);
    const trimmedCompany = company.trim().slice(0, 120);
    const trimmedCustomScope =
      selectedScope === 'other' ? customScope.trim().slice(0, 100) : '';
    const trimmedCustomBudget =
      budget === 'Other' ? customBudget.trim().slice(0, 80) : '';
    const trimmedMessage = message.trim().slice(0, 4000);
    const inquiryId = `inq_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    const initialEntry: SavedInquiry = {
      id: inquiryId,
      referenceCode: code,
      name: trimmedName,
      email: trimmedEmail,
      company: trimmedCompany,
      scope: selectedScope,
      ...(trimmedCustomScope ? { customScope: trimmedCustomScope } : {}),
      budget,
      ...(trimmedCustomBudget ? { customBudget: trimmedCustomBudget } : {}),
      timeline,
      message: trimmedMessage,
      submittedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      deliveryStatus: 'sending',
    };

    onInquirySaved(initialEntry);
    let latestEntry = initialEntry;

    // Turn the Send button green ("Sent Successfully") immediately, then reveal full receipt
    setShowSentButton(true);
    setName('');
    setEmail('');
    setCompany('');
    setCustomScope('');
    setCustomBudget('');
    setMessage('');

    window.setTimeout(() => {
      setShowSentButton(false);
      setSubmittedInquiry((current) => current ?? latestEntry);
    }, 950);

    const result = await postInquiryToBackend({
      id: inquiryId,
      referenceCode: code,
      name: trimmedName,
      email: trimmedEmail,
      company: trimmedCompany,
      scope: selectedScope,
      customScope: trimmedCustomScope,
      budget,
      customBudget: trimmedCustomBudget,
      timeline,
      message: trimmedMessage,
    });

    latestEntry = {
      ...latestEntry,
      deliveryStatus: result.status,
      emailSent: result.emailSent,
    };
    onInquiryStatusUpdated(inquiryId, result.status);
    setSubmittedInquiry((prev) =>
      prev && prev.id === inquiryId
        ? { ...prev, deliveryStatus: result.status, emailSent: result.emailSent }
        : prev,
    );
  };

  const handleResetReceipt = () => {
    setSubmittedInquiry(null);
    setSummaryCopied(false);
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
                Every inquiry is routed privately and reviewed within one
                business day.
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

            <div className="rounded-2xl border border-zinc-200 bg-[#FAF9F6] p-5 flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#111111]">
                  Private Studio Routing
                </p>
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Direct contact addresses stay hidden from public pages to
                  prevent spam and scraping. When you submit, your brief goes to
                  the studio backend and a copy is automatically sent to your
                  email.
                </p>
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
                    onClick={onClearSavedInquiries}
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
                        {formatScopeLabel(item.scope, item.customScope)} ·{' '}
                        {formatBudgetLabel(item.budget, item.customBudget)}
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
                      <BrandLogoMark className="mt-0.5 h-6 w-6 shrink-0 motion-safe:animate-pulse" />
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
                          ? `Routing inquiry... · ${submittedInquiry.referenceCode}`
                          : submittedInquiry.deliveryStatus === 'delivered'
                            ? `Delivered to Forma & Code · ${submittedInquiry.referenceCode}`
                            : submittedInquiry.deliveryStatus === 'quota-exceeded'
                              ? `Database Quota Reached · ${submittedInquiry.referenceCode}`
                              : `Saved Locally · ${submittedInquiry.referenceCode}`}
                      </p>
                      <h3 className="font-display text-2xl font-semibold text-[#111111]">
                        Thanks, {submittedInquiry.name}. Your brief is{' '}
                        {submittedInquiry.deliveryStatus === 'sending'
                          ? 'sending.'
                          : submittedInquiry.deliveryStatus === 'delivered'
                            ? 'in our inbox.'
                            : 'saved locally.'}
                      </h3>
                      <p className="text-sm text-zinc-600 leading-relaxed">
                        {submittedInquiry.deliveryStatus === 'sending' ? (
                          <>
                            Routing your{' '}
                            <span className="font-medium text-[#111111]">
                              {formatScopeLabel(
                                submittedInquiry.scope,
                                submittedInquiry.customScope,
                              )}
                            </span>{' '}
                            brief securely to the studio backend.
                          </>
                        ) : submittedInquiry.deliveryStatus === 'delivered' ? (
                          <>
                            Your{' '}
                            <span className="font-medium text-[#111111]">
                              {formatScopeLabel(
                                submittedInquiry.scope,
                                submittedInquiry.customScope,
                              )}
                            </span>{' '}
                            inquiry has been delivered to our inbox
                            {submittedInquiry.emailSent ? (
                              <>
                                , and a copy has been automatically emailed to{' '}
                                <span className="font-medium text-[#111111]">
                                  {submittedInquiry.email}
                                </span>
                              </>
                            ) : (
                              <>
                                . Expect a follow-up at{' '}
                                <span className="font-medium text-[#111111]">
                                  {submittedInquiry.email}
                                </span>
                              </>
                            )}
                            . Expect a response within 24 business hours.
                          </>
                        ) : submittedInquiry.deliveryStatus === 'quota-exceeded' ? (
                          <>
                            Daily free-tier database write quota has been
                            reached (resets midnight Pacific). Your summary is
                            preserved below so you can copy it or try again
                            later.
                          </>
                        ) : (
                          <>
                            Your brief for{' '}
                            <span className="font-medium text-[#111111]">
                              {formatScopeLabel(
                                submittedInquiry.scope,
                                submittedInquiry.customScope,
                              )}
                            </span>{' '}
                            could not reach the server right now and is saved
                            locally on this device. Please try submitting again
                            shortly.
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
                          {formatScopeLabel(
                            submittedInquiry.scope,
                            submittedInquiry.customScope,
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500">Budget Range</p>
                        <p className="mt-0.5 font-medium text-[#111111] tabular-nums">
                          {formatBudgetLabel(
                            submittedInquiry.budget,
                            submittedInquiry.customBudget,
                          )}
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
                        maxLength={100}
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
                        maxLength={160}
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
                      <p className="text-xs text-zinc-500">
                        You will automatically receive an email copy of your
                        inquiry.
                      </p>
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
                      <span className="text-zinc-400 font-normal">
                        (Optional)
                      </span>
                    </label>
                    <input
                      id="contact-company"
                      name="company"
                      type="text"
                      maxLength={120}
                      autoComplete="organization"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Northstar Labs"
                      className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB]"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <span className="block text-sm font-medium text-[#111111]">
                      Engagement Scope
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {SCOPE_OPTIONS.map((option) => {
                        const active = selectedScope === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              onSelectScope(option.id);
                              if (option.id !== 'other' && errors.customScope) {
                                setErrors((prev) => ({
                                  ...prev,
                                  customScope: '',
                                }));
                              }
                            }}
                            aria-pressed={active}
                            className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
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

                    {selectedScope === 'other' && (
                      <div className="pt-1 space-y-1.5">
                        <label
                          htmlFor="contact-custom-scope"
                          className="block text-xs font-medium text-[#111111]"
                        >
                          Specify Engagement Scope{' '}
                          <span className="text-[#2563EB]">*</span>
                        </label>
                        <input
                          id="contact-custom-scope"
                          name="customScope"
                          type="text"
                          maxLength={100}
                          value={customScope}
                          onChange={(e) => {
                            setCustomScope(e.target.value);
                            if (errors.customScope) {
                              setErrors((prev) => ({
                                ...prev,
                                customScope: '',
                              }));
                            }
                          }}
                          placeholder="e.g., UX Audit, Framer Marketing Build, Pitch Deck"
                          aria-invalid={Boolean(errors.customScope)}
                          className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB] ${
                            errors.customScope
                              ? 'border-rose-500'
                              : 'border-zinc-200'
                          }`}
                        />
                        {errors.customScope && (
                          <p className="flex items-center gap-1.5 text-xs text-rose-600">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>{errors.customScope}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2.5">
                      <span className="block text-sm font-medium text-[#111111]">
                        Estimated Budget
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {BUDGET_OPTIONS.map((option) => {
                          const active = budget === option;
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() => {
                                setBudget(option);
                                if (option !== 'Other' && errors.customBudget) {
                                  setErrors((prev) => ({
                                    ...prev,
                                    customBudget: '',
                                  }));
                                }
                              }}
                              aria-pressed={active}
                              className={`rounded-lg border px-3 py-2 text-xs font-medium tabular-nums transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] ${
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

                      {budget === 'Other' && (
                        <div className="pt-1 space-y-1.5">
                          <label
                            htmlFor="contact-custom-budget"
                            className="block text-xs font-medium text-[#111111]"
                          >
                            Specify Estimated Budget{' '}
                            <span className="text-[#2563EB]">*</span>
                          </label>
                          <input
                            id="contact-custom-budget"
                            name="customBudget"
                            type="text"
                            maxLength={80}
                            value={customBudget}
                            onChange={(e) => {
                              setCustomBudget(e.target.value);
                              if (errors.customBudget) {
                                setErrors((prev) => ({
                                  ...prev,
                                  customBudget: '',
                                }));
                              }
                            }}
                            placeholder="e.g., $3,000 fixed or phased milestone"
                            aria-invalid={Boolean(errors.customBudget)}
                            className={`w-full rounded-lg border bg-white px-4 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB] ${
                              errors.customBudget
                                ? 'border-rose-500'
                                : 'border-zinc-200'
                            }`}
                          />
                          {errors.customBudget && (
                            <p className="flex items-center gap-1.5 text-xs text-rose-600">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>{errors.customBudget}</span>
                            </p>
                          )}
                        </div>
                      )}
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
                      maxLength={4000}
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

                  <div className="flex items-center justify-end pt-2">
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
