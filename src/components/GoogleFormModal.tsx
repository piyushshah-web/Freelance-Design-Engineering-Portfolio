import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardList,
  X,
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
  type SavedInquiry,
} from '../lib/inquiries';
import { BrandLogoMark } from './BrandLogo';

interface GoogleFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultScope: ServiceScopeId;
  onInquirySaved: (inquiry: SavedInquiry) => void;
  onInquiryStatusUpdated: (
    inquiryId: string,
    status: NonNullable<SavedInquiry['deliveryStatus']>,
  ) => void;
}

export function GoogleFormModal({
  isOpen,
  onClose,
  defaultScope,
  onInquirySaved,
  onInquiryStatusUpdated,
}: GoogleFormModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [scope, setScope] = useState<ServiceScopeId>(defaultScope);
  const [customScope, setCustomScope] = useState('');
  const [budget, setBudget] = useState(BUDGET_OPTIONS[1]);
  const [customBudget, setCustomBudget] = useState('');
  const [timeline, setTimeline] = useState(TIMELINE_OPTIONS[1]);
  const [message, setMessage] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showSentButton, setShowSentButton] = useState(false);
  const [submitted, setSubmitted] = useState<SavedInquiry | null>(null);

  useEffect(() => {
    setScope(defaultScope);
  }, [defaultScope]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleClearForm = () => {
    setName('');
    setEmail('');
    setCompany('');
    setScope(defaultScope);
    setCustomScope('');
    setBudget(BUDGET_OPTIONS[1]);
    setCustomBudget('');
    setTimeline(TIMELINE_OPTIONS[1]);
    setMessage('');
    setErrors({});
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateInquiryFields({
      name,
      email,
      company,
      scope,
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
    const inquiryId = `inq_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    const trimmedName = name.trim().slice(0, 100);
    const trimmedEmail = email.trim().slice(0, 160);
    const trimmedCompany = company.trim().slice(0, 120);
    const trimmedCustomScope =
      scope === 'other' ? customScope.trim().slice(0, 100) : '';
    const trimmedCustomBudget =
      budget === 'Other' ? customBudget.trim().slice(0, 80) : '';
    const trimmedMessage = message.trim().slice(0, 4000);

    const initialEntry: SavedInquiry = {
      id: inquiryId,
      referenceCode: code,
      name: trimmedName,
      email: trimmedEmail,
      company: trimmedCompany,
      scope,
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

    setShowSentButton(true);
    handleClearForm();

    window.setTimeout(() => {
      setShowSentButton(false);
      setSubmitted((current) => current ?? latestEntry);
    }, 950);

    const result = await postInquiryToBackend({
      id: inquiryId,
      referenceCode: code,
      name: trimmedName,
      email: trimmedEmail,
      company: trimmedCompany,
      scope,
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
    setSubmitted((prev) =>
      prev && prev.id === inquiryId
        ? { ...prev, deliveryStatus: result.status, emailSent: result.emailSent }
        : prev,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-form-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-[#F3F4F8] text-[#111111] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <ClipboardList className="h-5 w-5 shrink-0 text-[#2563EB]" />
            <span className="font-display text-base font-semibold text-[#111111] truncate">
              Forma &amp; Code · Google Form View
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Google Form"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-7 space-y-4">
          {/* Header Card */}
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <div className="h-2.5 w-full bg-[#2563EB]" />
            <div className="p-6 space-y-2">
              <h2
                id="google-form-modal-title"
                className="font-display text-2xl font-semibold tracking-tight text-[#111111]"
              >
                Project Inquiry Form
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Complete the structured questions below. A copy of your brief is
                automatically sent to your email and routed privately to the
                studio.
              </p>
              <p className="pt-1 text-xs font-medium text-[#2563EB]">
                * Indicates required question
              </p>
            </div>
          </div>

          {submitted ? (
            <div
              className="rounded-xl border border-zinc-200 bg-white p-6 space-y-5"
              role="status"
              aria-live="polite"
            >
              <div className="flex items-start gap-3">
                {submitted.deliveryStatus === 'sending' ? (
                  <BrandLogoMark className="mt-0.5 h-6 w-6 shrink-0 motion-safe:animate-pulse" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                )}
                <div className="space-y-1">
                  <p className="font-mono text-xs text-emerald-700">
                    {submitted.deliveryStatus === 'sending'
                      ? `Recording response... · ${submitted.referenceCode}`
                      : `Response recorded · ${submitted.referenceCode}`}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#111111]">
                    Thank you, {submitted.name}.
                  </h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {submitted.deliveryStatus === 'delivered'
                      ? submitted.emailSent
                        ? `Your inquiry (${formatScopeLabel(submitted.scope, submitted.customScope)} · ${formatBudgetLabel(submitted.budget, submitted.customBudget)}) has been delivered to the studio, and a copy has been automatically emailed to ${submitted.email}.`
                        : `Your inquiry (${formatScopeLabel(submitted.scope, submitted.customScope)} · ${formatBudgetLabel(submitted.budget, submitted.customBudget)}) has been saved to the Forma & Code Admin Inbox.`
                      : submitted.deliveryStatus === 'quota-exceeded'
                        ? 'Daily database quota was reached, so your response is saved locally on this device.'
                        : 'Your response is saved locally on this device.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors"
                >
                  <span>Submit another response</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  <span>Close</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Q1: Full Name */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2.5">
                <label
                  htmlFor="gform-name"
                  className="block text-sm font-medium text-[#111111]"
                >
                  Full Name <span className="text-[#2563EB]">*</span>
                </label>
                <input
                  id="gform-name"
                  type="text"
                  maxLength={100}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="Your answer"
                  className={`w-full border-b bg-transparent py-2 text-sm text-[#111111] placeholder:text-zinc-400 focus:outline-none ${
                    errors.name
                      ? 'border-rose-500'
                      : 'border-zinc-300 focus:border-[#2563EB]'
                  }`}
                />
                {errors.name && (
                  <p className="flex items-center gap-1.5 text-xs text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>

              {/* Q2: Email Address */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2.5">
                <label
                  htmlFor="gform-email"
                  className="block text-sm font-medium text-[#111111]"
                >
                  Email Address <span className="text-[#2563EB]">*</span>
                </label>
                <p className="text-xs text-zinc-500">
                  A copy of your submission will automatically be sent to this
                  address.
                </p>
                <input
                  id="gform-email"
                  type="email"
                  maxLength={160}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="your.name@company.com"
                  className={`w-full border-b bg-transparent py-2 text-sm text-[#111111] placeholder:text-zinc-400 focus:outline-none ${
                    errors.email
                      ? 'border-rose-500'
                      : 'border-zinc-300 focus:border-[#2563EB]'
                  }`}
                />
                {errors.email && (
                  <p className="flex items-center gap-1.5 text-xs text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>

              {/* Q3: Company */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2.5">
                <label
                  htmlFor="gform-company"
                  className="block text-sm font-medium text-[#111111]"
                >
                  Company or Organization
                </label>
                <input
                  id="gform-company"
                  type="text"
                  maxLength={120}
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Your answer"
                  className="w-full border-b border-zinc-300 bg-transparent py-2 text-sm text-[#111111] placeholder:text-zinc-400 focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              {/* Q4: Engagement Scope */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3">
                <span className="block text-sm font-medium text-[#111111]">
                  Engagement Scope <span className="text-[#2563EB]">*</span>
                </span>
                <div className="space-y-2.5">
                  {SCOPE_OPTIONS.map((option) => (
                    <label
                      key={option.id}
                      className="flex items-center gap-3 text-sm text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="gform-scope"
                        value={option.id}
                        checked={scope === option.id}
                        onChange={() => {
                          setScope(option.id);
                          if (option.id !== 'other' && errors.customScope) {
                            setErrors((p) => ({ ...p, customScope: '' }));
                          }
                        }}
                        className="h-4 w-4 accent-[#2563EB]"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
                {scope === 'other' && (
                  <div className="pl-7 pt-1 space-y-1.5">
                    <input
                      type="text"
                      maxLength={100}
                      value={customScope}
                      onChange={(e) => {
                        setCustomScope(e.target.value);
                        if (errors.customScope) {
                          setErrors((p) => ({ ...p, customScope: '' }));
                        }
                      }}
                      placeholder="Specify engagement scope"
                      aria-label="Specify engagement scope"
                      className={`w-full border-b bg-transparent py-1.5 text-sm text-[#111111] placeholder:text-zinc-400 focus:outline-none ${
                        errors.customScope
                          ? 'border-rose-500'
                          : 'border-zinc-300 focus:border-[#2563EB]'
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

              {/* Q5: Estimated Budget */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3">
                <span className="block text-sm font-medium text-[#111111]">
                  Estimated Budget <span className="text-[#2563EB]">*</span>
                </span>
                <div className="space-y-2.5">
                  {BUDGET_OPTIONS.map((option) => (
                    <label
                      key={option}
                      className="flex items-center gap-3 text-sm text-zinc-800 cursor-pointer tabular-nums"
                    >
                      <input
                        type="radio"
                        name="gform-budget"
                        value={option}
                        checked={budget === option}
                        onChange={() => {
                          setBudget(option);
                          if (option !== 'Other' && errors.customBudget) {
                            setErrors((p) => ({ ...p, customBudget: '' }));
                          }
                        }}
                        className="h-4 w-4 accent-[#2563EB]"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
                {budget === 'Other' && (
                  <div className="pl-7 pt-1 space-y-1.5">
                    <input
                      type="text"
                      maxLength={80}
                      value={customBudget}
                      onChange={(e) => {
                        setCustomBudget(e.target.value);
                        if (errors.customBudget) {
                          setErrors((p) => ({ ...p, customBudget: '' }));
                        }
                      }}
                      placeholder="Specify estimated budget"
                      aria-label="Specify estimated budget"
                      className={`w-full border-b bg-transparent py-1.5 text-sm text-[#111111] placeholder:text-zinc-400 focus:outline-none ${
                        errors.customBudget
                          ? 'border-rose-500'
                          : 'border-zinc-300 focus:border-[#2563EB]'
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

              {/* Q6: Target Kickoff */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-3">
                <span className="block text-sm font-medium text-[#111111]">
                  Target Kickoff <span className="text-[#2563EB]">*</span>
                </span>
                <div className="space-y-2.5">
                  {TIMELINE_OPTIONS.map((option) => (
                    <label
                      key={option}
                      className="flex items-center gap-3 text-sm text-zinc-800 cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="gform-timeline"
                        value={option}
                        checked={timeline === option}
                        onChange={() => setTimeline(option)}
                        className="h-4 w-4 accent-[#2563EB]"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Q7: Project Goals */}
              <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="gform-message"
                    className="block text-sm font-medium text-[#111111]"
                  >
                    Project Goals &amp; Context{' '}
                    <span className="text-[#2563EB]">*</span>
                  </label>
                  <span className="font-mono text-xs text-zinc-400 tabular-nums">
                    {message.length} chars
                  </span>
                </div>
                <textarea
                  id="gform-message"
                  rows={4}
                  maxLength={4000}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errors.message) {
                      setErrors((p) => ({ ...p, message: '' }));
                    }
                  }}
                  placeholder="Describe what you are building, current bottlenecks, and any key launch milestones..."
                  className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 focus:outline-none ${
                    errors.message
                      ? 'border-rose-500'
                      : 'border-zinc-200 focus:border-[#2563EB]'
                  }`}
                />
                {errors.message && (
                  <p className="flex items-center gap-1.5 text-xs text-rose-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{errors.message}</span>
                  </p>
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between gap-4 pt-1">
                <button
                  type="submit"
                  disabled={showSentButton}
                  className={`inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-sm font-medium text-white transition-colors whitespace-nowrap ${
                    showSentButton
                      ? 'bg-emerald-600'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                  }`}
                >
                  {showSentButton ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Sent Successfully</span>
                    </>
                  ) : (
                    <span>Submit</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleClearForm}
                  className="text-xs font-medium text-[#2563EB] hover:underline underline-offset-4"
                >
                  Clear form
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
