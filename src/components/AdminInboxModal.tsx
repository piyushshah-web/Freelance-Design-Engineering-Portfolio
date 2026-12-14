import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import {
  AlertCircle,
  Archive,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Eye,
  Inbox,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { ServiceScopeId } from '../data/portfolio';
import { BrandLoader } from './BrandLogo';

export type InquiryStatus = 'new' | 'reviewed' | 'replied' | 'archived';

export interface FirestoreInquiry {
  id: string;
  referenceCode: string;
  name: string;
  email: string;
  ccEmail?: string;
  company: string;
  scope: ServiceScopeId;
  customScope?: string;
  budget: string;
  customBudget?: string;
  timeline: string;
  message: string;
  status: InquiryStatus;
  adminNote?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

interface AdminInboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionToken: string | null;
  onSessionTokenChange: (token: string | null) => void;
}

const SCOPE_LABELS: Record<ServiceScopeId, string> = {
  'product-design': 'Product Design',
  'design-system': 'Design System',
  'web-engineering': 'Web Engineering',
  advisory: 'Advisory Retainer',
  other: 'Other',
};

function displayScope(scope: ServiceScopeId, customScope?: string): string {
  if (scope === 'other' && customScope) return `Other (${customScope})`;
  return SCOPE_LABELS[scope] ?? scope;
}

function displayBudget(budget: string, customBudget?: string): string {
  if (budget === 'Other' && customBudget) return `Other (${customBudget})`;
  return budget;
}

const STATUS_OPTIONS: { id: InquiryStatus; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'reviewed', label: 'Reviewed' },
  { id: 'replied', label: 'Replied' },
  { id: 'archived', label: 'Archived' },
];

function formatDate(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function StatusIcon({ status }: { status: InquiryStatus }) {
  if (status === 'new') {
    return <Clock className="h-3.5 w-3.5 text-[#2563EB]" />;
  }
  if (status === 'reviewed') {
    return <Eye className="h-3.5 w-3.5 text-amber-600" />;
  }
  if (status === 'replied') {
    return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />;
  }
  return <Archive className="h-3.5 w-3.5 text-zinc-500" />;
}

export function AdminInboxModal({
  isOpen,
  onClose,
  sessionToken,
  onSessionTokenChange,
}: AdminInboxModalProps) {
  const [statusLoading, setStatusLoading] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [sessionAuthenticated, setSessionAuthenticated] = useState(false);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [inquiries, setInquiries] = useState<FirestoreInquiry[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setStatusLoading(true);
    fetch('/api/admin/status', {
      headers: sessionToken ? { 'X-Admin-Session': sessionToken } : {},
    })
      .then(async (res) => {
        if (!res.ok) return { configured: true, authenticated: false };
        return (await res.json()) as {
          configured?: boolean;
          authenticated?: boolean;
        };
      })
      .then((data) => {
        if (cancelled) return;
        setAdminConfigured(Boolean(data.configured));
        const authed = Boolean(data.authenticated);
        setSessionAuthenticated(authed);
        if (!authed && sessionToken) {
          onSessionTokenChange(null);
        }
        setStatusLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setSessionAuthenticated(false);
          setStatusLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, sessionToken, onSessionTokenChange]);

  useEffect(() => {
    if (!isOpen || !sessionAuthenticated || !sessionToken || !authReady) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }
    if (!user) {
      setIsAdmin(false);
      setCheckingAdmin(false);
      return;
    }

    let cancelled = false;
    setCheckingAdmin(true);
    user
      .getIdToken()
      .then((idToken) =>
        fetch('/api/admin/verify', {
          headers: {
            Authorization: `Bearer ${idToken}`,
            'X-Admin-Session': sessionToken,
          },
        }),
      )
      .then(async (res) => {
        if (!res.ok) return { authorized: false };
        return (await res.json()) as { authorized?: boolean };
      })
      .then((data) => {
        if (!cancelled) {
          setIsAdmin(Boolean(data.authorized));
          setCheckingAdmin(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsAdmin(false);
          setCheckingAdmin(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, sessionAuthenticated, sessionToken, authReady, user]);

  useEffect(() => {
    if (!isOpen || !sessionAuthenticated || !authReady || !isAdmin) {
      setInquiries([]);
      setLoadingInquiries(false);
      return;
    }

    setLoadingInquiries(true);
    const path = 'inquiries';
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: FirestoreInquiry[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            referenceCode: String(data.referenceCode ?? ''),
            name: String(data.name ?? ''),
            email: String(data.email ?? ''),
            ccEmail: typeof data.ccEmail === 'string' ? data.ccEmail : '',
            company: String(data.company ?? ''),
            scope: (data.scope as ServiceScopeId) ?? 'product-design',
            customScope:
              typeof data.customScope === 'string' ? data.customScope : '',
            budget: String(data.budget ?? ''),
            customBudget:
              typeof data.customBudget === 'string' ? data.customBudget : '',
            timeline: String(data.timeline ?? ''),
            message: String(data.message ?? ''),
            status: (data.status as InquiryStatus) ?? 'new',
            adminNote:
              typeof data.adminNote === 'string' ? data.adminNote : '',
            createdAt: (data.createdAt as Timestamp) ?? null,
            updatedAt: (data.updatedAt as Timestamp) ?? null,
          };
        });
        setInquiries(list);
        setLoadingInquiries(false);
        setSelectedId((prev) =>
          prev && list.some((item) => item.id === prev)
            ? prev
            : list[0]?.id ?? null,
        );
      },
      (error) => {
        setLoadingInquiries(false);
        try {
          handleFirestoreError(error, OperationType.LIST, path);
        } catch (err) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      },
    );

    return unsubscribe;
  }, [isOpen, sessionAuthenticated, authReady, isAdmin]);

  const filteredInquiries = useMemo(() => {
    if (statusFilter === 'all') return inquiries;
    return inquiries.filter((item) => item.status === statusFilter);
  }, [inquiries, statusFilter]);

  const selectedInquiry = useMemo(
    () =>
      filteredInquiries.find((item) => item.id === selectedId) ??
      filteredInquiries[0] ??
      null,
    [filteredInquiries, selectedId],
  );

  useEffect(() => {
    setNoteDraft(selectedInquiry?.adminNote ?? '');
    setNoteSaved(false);
    setConfirmDeleteId(null);
    setActionError('');
  }, [selectedInquiry?.id, selectedInquiry?.adminNote]);

  const counts = useMemo(() => {
    return {
      all: inquiries.length,
      new: inquiries.filter((i) => i.status === 'new').length,
      reviewed: inquiries.filter((i) => i.status === 'reviewed').length,
      replied: inquiries.filter((i) => i.status === 'replied').length,
      archived: inquiries.filter((i) => i.status === 'archived').length,
    };
  }, [inquiries]);

  if (!isOpen) return null;

  const handleCredentialsSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoginError('');
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setLoginError('Please enter both username and password.');
      return;
    }

    setLoginSubmitting(true);
    const endpoint = adminConfigured ? '/api/admin/login' : '/api/admin/setup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: trimmedUser, password }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        error?: string;
      };

      if (!res.ok || !data.token) {
        setLoginError(data.error || 'Authentication failed.');
        setLoginSubmitting(false);
        return;
      }

      setAdminConfigured(true);
      setSessionAuthenticated(true);
      onSessionTokenChange(data.token);
      setUsername('');
      setPassword('');
    } catch {
      setLoginError('Unable to reach server. Please try again.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleLockAdmin = () => {
    setSessionAuthenticated(false);
    onSessionTokenChange(null);
    setUsername('');
    setPassword('');
    setLoginError('');
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Google sign-in could not be completed.',
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError('');
    await signOut(auth);
  };

  const handleStatusChange = async (
    inquiryId: string,
    nextStatus: InquiryStatus,
  ) => {
    setActionError('');
    const path = `inquiries/${inquiryId}`;
    try {
      await updateDoc(doc(db, 'inquiries', inquiryId), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : 'Unable to update status.',
        );
      }
    }
  };

  const handleSaveNote = async () => {
    if (!selectedInquiry) return;
    const trimmed = noteDraft.trim().slice(0, 1000);
    if (trimmed === (selectedInquiry.adminNote ?? '')) return;

    setSavingNote(true);
    setActionError('');
    const path = `inquiries/${selectedInquiry.id}`;
    try {
      await updateDoc(doc(db, 'inquiries', selectedInquiry.id), {
        adminNote: trimmed,
        updatedAt: serverTimestamp(),
      });
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 2000);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : 'Unable to save note.',
        );
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleDelete = async (inquiryId: string) => {
    setActionError('');
    const path = `inquiries/${inquiryId}`;
    try {
      await deleteDoc(doc(db, 'inquiries', inquiryId));
      setConfirmDeleteId(null);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch (err) {
        setActionError(
          err instanceof Error ? err.message : 'Unable to delete inquiry.',
        );
      }
    }
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-inbox-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-5xl max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-[#FAF9F6] text-[#111111] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <Inbox className="h-5 w-5 shrink-0 text-[#2563EB]" />
            <div className="min-w-0">
              <h2
                id="admin-inbox-title"
                className="font-display text-lg font-semibold text-[#111111] truncate"
              >
                Forma &amp; Code Admin · Firestore Queries
              </h2>
              {sessionAuthenticated && user && (
                <p className="text-xs text-zinc-500 truncate font-mono">
                  {user.email}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {sessionAuthenticated && (
              <button
                type="button"
                onClick={handleLockAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Lock Admin</span>
              </button>
            )}
            {sessionAuthenticated && user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Switch Google</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Gate 1: Server-Verified Username & Password */}
        {statusLoading ? (
          <BrandLoader label="Checking admin session..." />
        ) : !sessionAuthenticated ? (
          <div className="p-8 sm:p-12 flex flex-col items-center justify-center">
            <form
              onSubmit={handleCredentialsSubmit}
              className="w-full max-w-sm space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-7"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-[#FAF9F6]">
                  <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#111111]">
                    {adminConfigured ? 'Admin Sign-In' : 'Set Admin Access'}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {adminConfigured
                      ? 'Verified server-side before opening Firestore queries.'
                      : 'First-time setup: claim your studio username and password.'}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-username"
                  className="block text-xs font-medium text-[#111111]"
                >
                  Username
                </label>
                <input
                  id="admin-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder="Enter admin username"
                  className="w-full rounded-lg border border-zinc-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-medium text-[#111111]"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  name="password"
                  type="password"
                  autoComplete={
                    adminConfigured ? 'current-password' : 'new-password'
                  }
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder="Enter admin password"
                  className="w-full rounded-lg border border-zinc-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB]"
                />
              </div>

              {loginError && (
                <p className="flex items-center gap-2 text-xs text-rose-600">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{loginError}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={loginSubmitting}
                className="w-full inline-flex items-center justify-center rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
              >
                {loginSubmitting
                  ? 'Verifying...'
                  : adminConfigured
                    ? 'Unlock Admin Inbox'
                    : 'Claim & Unlock Admin'}
              </button>
            </form>
          </div>
        ) : !authReady || checkingAdmin ? (
          <BrandLoader label="Connecting to Firestore..." />
        ) : !user ? (
          <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-5 max-w-md mx-auto">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-white">
              <Database className="h-5 w-5 text-[#2563EB]" />
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-xl font-semibold text-[#111111]">
                Connect Firestore Queries
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Admin credentials verified. Sign in with your authorized studio
                Google account to stream live client queries from Firestore.
              </p>
            </div>
            {authError && (
              <p className="flex items-center gap-2 text-xs text-rose-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </p>
            )}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
            >
              <span>
                {isSigningIn ? 'Connecting...' : 'Connect with Google'}
              </span>
            </button>
          </div>
        ) : !isAdmin ? (
          <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center space-y-4 max-w-md mx-auto">
            <AlertCircle className="h-8 w-8 text-rose-600" />
            <div className="space-y-1.5">
              <h3 className="font-display text-xl font-semibold text-[#111111]">
                Firestore Access Restricted
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Signed in as{' '}
                <span className="font-medium text-[#111111]">
                  {user.email}
                </span>
                . Only verified Forma &amp; Code studio Google accounts can read
                Firestore client queries.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              <span>Switch Google Account</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col overflow-hidden">
            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 bg-[#FAF9F6] px-6 py-3">
              <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200 bg-white p-1">
                {(
                  [
                    { id: 'all', label: `All (${counts.all})` },
                    { id: 'new', label: `New (${counts.new})` },
                    { id: 'reviewed', label: `Reviewed (${counts.reviewed})` },
                    { id: 'replied', label: `Replied (${counts.replied})` },
                    { id: 'archived', label: `Archived (${counts.archived})` },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#111111] text-white'
                          : 'text-zinc-600 hover:bg-zinc-100 hover:text-[#111111]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <span className="font-mono text-xs text-zinc-500 tabular-nums">
                Firestore Live Sync
              </span>
            </div>

            {actionError && (
              <div className="border-b border-rose-200 bg-rose-50 px-6 py-2.5 flex items-center gap-2 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            {loadingInquiries ? (
              <BrandLoader label="Syncing Firestore queries..." />
            ) : filteredInquiries.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <p className="font-display text-base font-medium text-[#111111]">
                  No queries in this view
                </p>
                <p className="text-sm text-zinc-500">
                  Submissions from your contact form and Google Form appear here
                  immediately.
                </p>
              </div>
            ) : (
              <div className="grid flex-1 overflow-hidden md:grid-cols-12">
                {/* Left List */}
                <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-zinc-200 overflow-y-auto divide-y divide-zinc-200 bg-white max-h-[300px] md:max-h-none">
                  {filteredInquiries.map((item) => {
                    const isSelected = selectedInquiry?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`w-full p-4 text-left transition-colors ${
                          isSelected
                            ? 'bg-zinc-100'
                            : 'bg-white hover:bg-zinc-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 font-mono">
                          <span className="tabular-nums">
                            {item.referenceCode}
                          </span>
                          <span className="inline-flex items-center gap-1 text-zinc-700 capitalize">
                            <StatusIcon status={item.status} />
                            <span>{item.status}</span>
                          </span>
                        </div>
                        <p className="mt-1.5 font-display text-sm font-semibold text-[#111111] truncate">
                          {item.name}
                          {item.company ? ` · ${item.company}` : ''}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-500 truncate">
                          {displayScope(item.scope, item.customScope)} ·{' '}
                          {displayBudget(item.budget, item.customBudget)}
                        </p>
                        <p className="mt-1.5 text-xs text-zinc-600 line-clamp-2">
                          {item.message}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Right Detail Pane */}
                {selectedInquiry && (
                  <div className="md:col-span-7 overflow-y-auto p-6 space-y-6 bg-[#FAF9F6]">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500">
                          <span>{selectedInquiry.referenceCode}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {formatDate(selectedInquiry.createdAt)}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-semibold text-[#111111]">
                          {selectedInquiry.name}
                        </h3>
                        <p className="text-sm text-zinc-600">
                          {selectedInquiry.email}
                          {selectedInquiry.company
                            ? ` · ${selectedInquiry.company}`
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(selectedInquiry.email)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
                        >
                          {copiedEmail ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy Email</span>
                            </>
                          )}
                        </button>
                        <a
                          href={`mailto:${selectedInquiry.email}?subject=${encodeURIComponent(
                            `Re: [Forma & Code] ${displayScope(selectedInquiry.scope, selectedInquiry.customScope)} Inquiry (${selectedInquiry.referenceCode})`,
                          )}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] whitespace-nowrap"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>Reply</span>
                        </a>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 rounded-xl border border-zinc-200 bg-white p-4 text-xs">
                      <div>
                        <p className="text-zinc-500">Scope</p>
                        <p className="mt-0.5 font-medium text-[#111111]">
                          {displayScope(
                            selectedInquiry.scope,
                            selectedInquiry.customScope,
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-zinc-500">Budget</p>
                        <p className="mt-0.5 font-medium text-[#111111] tabular-nums">
                          {displayBudget(
                            selectedInquiry.budget,
                            selectedInquiry.customBudget,
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-zinc-500">Timeline</p>
                        <p className="mt-0.5 font-medium text-[#111111]">
                          {selectedInquiry.timeline}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-zinc-500">
                        Project Brief
                      </p>
                      <div className="rounded-xl border border-zinc-200 bg-white p-4 text-sm text-zinc-800 leading-relaxed whitespace-pre-wrap">
                        {selectedInquiry.message}
                      </div>
                    </div>

                    {/* Status Controls */}
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-zinc-500">
                        Workflow Status
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {STATUS_OPTIONS.map((opt) => {
                          const active = selectedInquiry.status === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                handleStatusChange(selectedInquiry.id, opt.id)
                              }
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                active
                                  ? 'border-[#111111] bg-[#111111] text-white'
                                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Internal Note */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="admin-note-input"
                          className="text-xs font-medium text-zinc-500"
                        >
                          Internal Admin Note
                        </label>
                        <span className="font-mono text-xs text-zinc-400 tabular-nums">
                          {noteDraft.length}/1000
                        </span>
                      </div>
                      <textarea
                        id="admin-note-input"
                        rows={2}
                        maxLength={1000}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add private follow-up notes, call link, or quote status..."
                        className="w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-[#111111] placeholder:text-zinc-400 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#2563EB]"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={handleSaveNote}
                          disabled={
                            savingNote ||
                            noteDraft.trim() ===
                              (selectedInquiry.adminNote ?? '')
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#111111] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 whitespace-nowrap"
                        >
                          {noteSaved ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Note Saved</span>
                            </>
                          ) : (
                            <span>
                              {savingNote ? 'Saving...' : 'Save Note'}
                            </span>
                          )}
                        </button>

                        {confirmDeleteId === selectedInquiry.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDelete(selectedInquiry.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 whitespace-nowrap"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId(selectedInquiry.id)
                            }
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-rose-600 transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete Inquiry</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
