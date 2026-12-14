import type { ServiceScopeId } from '../data/portfolio';

export type DeliveryStatus =
  | 'sending'
  | 'delivered'
  | 'quota-exceeded'
  | 'saved-locally';

export interface SavedInquiry {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  company: string;
  scope: ServiceScopeId;
  customScope?: string;
  budget: string;
  customBudget?: string;
  timeline: string;
  message: string;
  submittedAt: string;
  deliveryStatus?: DeliveryStatus;
  emailSent?: boolean;
}

export const INQUIRY_STORAGE_KEY = 'forma_code_inquiries_v1';

export const SCOPE_OPTIONS: { id: ServiceScopeId; label: string }[] = [
  { id: 'product-design', label: 'Product Design' },
  { id: 'design-system', label: 'Design System' },
  { id: 'web-engineering', label: 'Web Engineering' },
  { id: 'advisory', label: 'Advisory Retainer' },
  { id: 'other', label: 'Other' },
];

export const BUDGET_OPTIONS = [
  '$5k – $10k',
  '$10k – $25k',
  '$25k+',
  'Hourly / Retainer',
  'Other',
];

export const TIMELINE_OPTIONS = [
  'Immediate (2 weeks)',
  '1–2 Months',
  'Flexible',
];

export function formatScopeLabel(
  id: ServiceScopeId,
  customScope?: string,
): string {
  if (id === 'other') {
    return customScope?.trim() ? `Other (${customScope.trim()})` : 'Other';
  }
  return SCOPE_OPTIONS.find((item) => item.id === id)?.label ?? 'Product Design';
}

export function formatBudgetLabel(
  budget: string,
  customBudget?: string,
): string {
  if (budget === 'Other' && customBudget?.trim()) {
    return `Other (${customBudget.trim()})`;
  }
  return budget;
}

export function loadSavedInquiries(): SavedInquiry[] {
  try {
    const raw = window.localStorage.getItem(INQUIRY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedInquiry[];
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Ignore malformed storage entries
  }
  return [];
}

export function persistSavedInquiries(list: SavedInquiry[]): void {
  try {
    window.localStorage.setItem(INQUIRY_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Storage quota fallback
  }
}

export function validateInquiryFields(fields: {
  name: string;
  email: string;
  company: string;
  scope: ServiceScopeId;
  customScope: string;
  budget: string;
  customBudget: string;
  message: string;
}): Record<string, string> {
  const nextErrors: Record<string, string> = {};
  const trimmedName = fields.name.trim();
  const trimmedEmail = fields.email.trim();
  const trimmedCompany = fields.company.trim();
  const trimmedCustomScope = fields.customScope.trim();
  const trimmedCustomBudget = fields.customBudget.trim();
  const trimmedMessage = fields.message.trim();

  if (!trimmedName) {
    nextErrors.name = 'Please enter your full name.';
  } else if (trimmedName.length > 100) {
    nextErrors.name = 'Name must be 100 characters or fewer.';
  }

  if (!trimmedEmail) {
    nextErrors.email = 'Please provide a work or personal email address.';
  } else if (
    trimmedEmail.length > 160 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)
  ) {
    nextErrors.email =
      'Enter a valid email address (for example, alex@company.com).';
  }

  if (trimmedCompany.length > 120) {
    nextErrors.company = 'Company name must be 120 characters or fewer.';
  }

  if (fields.scope === 'other') {
    if (!trimmedCustomScope) {
      nextErrors.customScope = 'Please specify the engagement scope.';
    } else if (trimmedCustomScope.length > 100) {
      nextErrors.customScope =
        'Custom scope must be 100 characters or fewer.';
    }
  }

  if (fields.budget === 'Other') {
    if (!trimmedCustomBudget) {
      nextErrors.customBudget = 'Please specify your estimated budget.';
    } else if (trimmedCustomBudget.length > 80) {
      nextErrors.customBudget =
        'Custom budget must be 80 characters or fewer.';
    }
  }

  if (trimmedMessage.length < 20) {
    nextErrors.message =
      'Share at least 20 characters about your product goals or timeline.';
  } else if (trimmedMessage.length > 4000) {
    nextErrors.message = 'Project brief must be 4000 characters or fewer.';
  }

  return nextErrors;
}

export async function postInquiryToBackend(payload: {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  company: string;
  scope: ServiceScopeId;
  customScope: string;
  budget: string;
  customBudget: string;
  timeline: string;
  message: string;
}): Promise<{ status: DeliveryStatus; emailSent: boolean }> {
  try {
    const response = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const body = (await response.json().catch(() => ({}))) as {
      quotaExceeded?: boolean;
      emailSent?: boolean;
    };

    if (response.ok) {
      return { status: 'delivered', emailSent: Boolean(body.emailSent) };
    }

    return {
      status:
        response.status === 429 || body.quotaExceeded
          ? 'quota-exceeded'
          : 'saved-locally',
      emailSent: false,
    };
  } catch {
    return { status: 'saved-locally', emailSent: false };
  }
}
