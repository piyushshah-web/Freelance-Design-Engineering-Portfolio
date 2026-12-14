import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
}

const firebaseConfig = JSON.parse(
  fs.readFileSync(
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    'utf-8',
  ),
) as FirebaseAppletConfig;

// Studio owner email is retained exclusively on the backend and never exposed to public clients.
const STUDIO_NOTIFICATION_EMAIL = (
  process.env.STUDIO_NOTIFICATION_EMAIL || 'piyushshahgzb1@gmail.com'
).trim();

const ADMIN_EMAILS = (
  process.env.ADMIN_EMAILS || 'piyushshahgzb1@gmail.com,shahboy.gzb@gmail.com'
)
  .split(',')
  .map((entry) => entry.trim().toLowerCase())
  .filter(Boolean);

// In-memory fallback signing key if SESSION_SECRET is unset (never stored in .env.example).
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_LOGINS = 10;

interface ClaimedAdminRecord {
  username: string;
  saltHex: string;
  hashHex: string;
}

let claimedAdmin: ClaimedAdminRecord | null = null;
const failedLoginTracker = new Map<
  string,
  { count: number; resetAt: number }
>();

const VALID_SCOPES = new Set([
  'product-design',
  'design-system',
  'web-engineering',
  'advisory',
  'other',
]);

const VALID_BUDGETS = new Set([
  '$5k – $10k',
  '$10k – $25k',
  '$25k+',
  'Hourly / Retainer',
  'Other',
]);

const VALID_TIMELINES = new Set([
  'Immediate (2 weeks)',
  '1–2 Months',
  'Flexible',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const REF_REGEX = /^[A-Z0-9-]{4,24}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.@-]{3,64}$/;

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function sha256Equal(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasswordScrypt(password: string, saltHex: string): string {
  return crypto.scryptSync(password, saltHex, 64).toString('hex');
}

function verifyScryptHash(
  password: string,
  saltHex: string,
  expectedHashHex: string,
): boolean {
  const computed = crypto.scryptSync(password, saltHex, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function isEnvAdminConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_USERNAME?.trim() && process.env.ADMIN_PASSWORD?.trim(),
  );
}

function createAdminSessionToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: username, exp: Date.now() + SESSION_TTL_MS }),
    'utf8',
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token || typeof token !== 'string' || token.length > 1024) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest();
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(sigB64, 'base64url');
  } catch {
    return false;
  }
  if (expectedSig.length !== providedSig.length) return false;
  if (!crypto.timingSafeEqual(expectedSig, providedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as { exp?: number };
    return typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function getClientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = failedLoginTracker.get(ip);
  if (!entry || entry.resetAt <= now) return false;
  return entry.count >= MAX_FAILED_LOGINS;
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = failedLoginTracker.get(ip);
  if (!entry || entry.resetAt <= now) {
    failedLoginTracker.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

async function persistInquiryToFirestore(params: {
  inquiryId: string;
  referenceCode: string;
  name: string;
  email: string;
  company: string;
  scope: string;
  customScope: string;
  budget: string;
  customBudget: string;
  timeline: string;
  message: string;
}): Promise<{ ok: true } | { ok: false; quotaExceeded: boolean; error: string }> {
  const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId,
  )}/databases/${encodeURIComponent(
    firebaseConfig.firestoreDatabaseId,
  )}/documents:commit?key=${encodeURIComponent(firebaseConfig.apiKey)}`;

  const docName = `projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/inquiries/${params.inquiryId}`;

  const fields: Record<string, { stringValue: string }> = {
    referenceCode: { stringValue: params.referenceCode },
    name: { stringValue: params.name },
    email: { stringValue: params.email },
    company: { stringValue: params.company },
    scope: { stringValue: params.scope },
    budget: { stringValue: params.budget },
    timeline: { stringValue: params.timeline },
    message: { stringValue: params.message },
    status: { stringValue: 'new' },
    recipientEmail: { stringValue: STUDIO_NOTIFICATION_EMAIL },
  };

  if (params.scope === 'other' && params.customScope) {
    fields.customScope = { stringValue: params.customScope };
  }
  if (params.budget === 'Other' && params.customBudget) {
    fields.customBudget = { stringValue: params.customBudget };
  }

  const response = await fetch(commitUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: docName,
            fields,
          },
          currentDocument: { exists: false },
          updateTransforms: [
            { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ],
    }),
  });

  if (response.ok) {
    return { ok: true };
  }

  const errText = await response.text().catch(() => '');
  const quotaExceeded =
    response.status === 429 || errText.toLowerCase().includes('quota');
  return {
    ok: false,
    quotaExceeded,
    error: `Database write failed (${response.status}).`,
  };
}

async function sendInquiryEmails(params: {
  referenceCode: string;
  name: string;
  email: string;
  company: string;
  scope: string;
  customScope: string;
  budget: string;
  customBudget: string;
  timeline: string;
  message: string;
}): Promise<boolean> {
  const scopeDisplay = stripHeaderBreaks(
    params.scope === 'other' && params.customScope
      ? `Other (${params.customScope})`
      : params.scope,
  );
  const budgetDisplay = stripHeaderBreaks(
    params.budget === 'Other' && params.customBudget
      ? `Other (${params.customBudget})`
      : params.budget,
  );

  const safeClientEmail = stripHeaderBreaks(params.email);
  const safeName = stripHeaderBreaks(params.name);
  const safeSubject = `[Forma & Code] ${scopeDisplay} Inquiry (${params.referenceCode})`;

  const textBody = [
    `New Forma & Code Inquiry (${params.referenceCode})`,
    `Name: ${safeName}`,
    `Client Email: ${safeClientEmail}`,
    params.company ? `Company: ${stripHeaderBreaks(params.company)}` : null,
    `Scope: ${scopeDisplay}`,
    `Budget: ${budgetDisplay}`,
    `Timeline: ${params.timeline}`,
    '',
    'Project Brief:',
    params.message,
  ]
    .filter((line) => line !== null)
    .join('\n');

  // 1. Primary: Direct Gmail SMTP via Google App Password
  const gmailUser = (
    process.env.GMAIL_USER || STUDIO_NOTIFICATION_EMAIL
  ).trim();
  const gmailPass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');

  if (gmailUser && gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      await transporter.sendMail({
        from: `Forma & Code <${gmailUser}>`,
        to: STUDIO_NOTIFICATION_EMAIL,
        cc: safeClientEmail,
        replyTo: safeClientEmail,
        subject: safeSubject,
        text: textBody,
      });
      return true;
    } catch (error) {
      console.error(
        'Gmail SMTP send failed:',
        error instanceof Error ? error.message : 'Unknown error',
      );
    }
  }

  // 2. Fallback: Resend API if configured
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() ||
      'Forma & Code <onboarding@resend.dev>';
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [STUDIO_NOTIFICATION_EMAIL],
          cc: [safeClientEmail],
          reply_to: safeClientEmail,
          subject: safeSubject,
          text: textBody,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  return false;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.post('/api/inquiries', async (req: Request, res: Response) => {
    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};

    const rawId = cleanString(body.id, 128);
    const inquiryId =
      rawId && ID_REGEX.test(rawId)
        ? rawId
        : `inq_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    const rawRef = cleanString(body.referenceCode, 24);
    const referenceCode =
      rawRef && REF_REGEX.test(rawRef)
        ? rawRef
        : `INQ-${Math.floor(1000 + Math.random() * 9000)}`;

    const name = cleanString(body.name, 100);
    const email = cleanString(body.email, 160);
    const company = cleanString(body.company, 120);
    const scope = cleanString(body.scope, 40);
    const customScope = scope === 'other' ? cleanString(body.customScope, 100) : '';
    const budget = cleanString(body.budget, 40);
    const customBudget = budget === 'Other' ? cleanString(body.customBudget, 80) : '';
    const timeline = cleanString(body.timeline, 40);
    const message = cleanString(body.message, 4000);

    if (!name) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (!email || email.length < 5 || !EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!VALID_SCOPES.has(scope)) {
      res.status(400).json({ error: 'Invalid engagement scope selected.' });
      return;
    }
    if (scope === 'other' && !customScope) {
      res.status(400).json({ error: 'Please specify your engagement scope.' });
      return;
    }
    if (!VALID_BUDGETS.has(budget)) {
      res.status(400).json({ error: 'Invalid budget range selected.' });
      return;
    }
    if (budget === 'Other' && !customBudget) {
      res.status(400).json({ error: 'Please specify your estimated budget.' });
      return;
    }
    if (!VALID_TIMELINES.has(timeline)) {
      res.status(400).json({ error: 'Invalid kickoff timeline selected.' });
      return;
    }
    if (message.length < 20) {
      res.status(400).json({
        error: 'Please share at least 20 characters about your project.',
      });
      return;
    }

    const writeResult = await persistInquiryToFirestore({
      inquiryId,
      referenceCode,
      name,
      email,
      company,
      scope,
      customScope,
      budget,
      customBudget,
      timeline,
      message,
    });

    if (!writeResult.ok) {
      res.status(writeResult.quotaExceeded ? 429 : 502).json({
        error: writeResult.quotaExceeded
          ? 'Daily database quota reached. Please try again tomorrow.'
          : 'Unable to save inquiry right now. Please try again.',
        quotaExceeded: writeResult.quotaExceeded,
      });
      return;
    }

    const emailSent = await sendInquiryEmails({
      referenceCode,
      name,
      email,
      company,
      scope,
      customScope,
      budget,
      customBudget,
      timeline,
      message,
    });

    res.status(201).json({
      ok: true,
      id: inquiryId,
      referenceCode,
      status: 'delivered',
      emailSent,
    });
  });

  app.get('/api/admin/status', (req: Request, res: Response) => {
    const sessionToken = req.header('X-Admin-Session');
    res.status(200).json({
      configured: isEnvAdminConfigured() || claimedAdmin !== null,
      authenticated: verifyAdminSessionToken(sessionToken),
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (isEnvAdminConfigured() || claimedAdmin !== null) {
      res.status(409).json({
        error: 'Admin credentials are already configured.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const username = cleanString(body.username, 64);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!USERNAME_REGEX.test(username)) {
      res.status(400).json({
        error:
          'Username must be 3–64 characters using letters, numbers, or _ . @ -.',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    const saltHex = crypto.randomBytes(16).toString('hex');
    const hashHex = hashPasswordScrypt(password, saltHex);
    claimedAdmin = { username, saltHex, hashHex };

    const token = createAdminSessionToken(username);
    res.status(201).json({ ok: true, token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      res.status(429).json({
        error: 'Too many failed attempts. Please try again in 15 minutes.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object'
        ? (req.body as Record<string, unknown>)
        : {};
    const username = cleanString(body.username, 64);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password || password.length > 128) {
      res.status(400).json({
        error: 'Please enter both username and password.',
      });
      return;
    }

    let valid = false;
    const envUser = process.env.ADMIN_USERNAME?.trim();
    const envPass = process.env.ADMIN_PASSWORD?.trim();

    if (envUser && envPass) {
      valid = sha256Equal(username, envUser) && sha256Equal(password, envPass);
    } else if (claimedAdmin) {
      valid =
        sha256Equal(username, claimedAdmin.username) &&
        verifyScryptHash(password, claimedAdmin.saltHex, claimedAdmin.hashHex);
    } else {
      res.status(409).json({
        error: 'Admin access has not been claimed yet.',
      });
      return;
    }

    if (!valid) {
      recordFailedLogin(ip);
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    failedLoginTracker.delete(ip);
    const token = createAdminSessionToken(username);
    res.status(200).json({ ok: true, token });
  });

  app.get('/api/admin/verify', async (req: Request, res: Response) => {
    const sessionToken = req.header('X-Admin-Session');
    if (!verifyAdminSessionToken(sessionToken)) {
      res.status(401).json({ authorized: false });
      return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ authorized: false });
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    if (!idToken || idToken.length > 8192) {
      res.status(401).json({ authorized: false });
      return;
    }

    try {
      const lookupUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey,
      )}`;
      const lookupRes = await fetch(lookupUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      if (!lookupRes.ok) {
        res.status(401).json({ authorized: false });
        return;
      }

      const data = (await lookupRes.json()) as {
        users?: Array<{ email?: string; emailVerified?: boolean }>;
      };
      const account = data.users?.[0];
      const authorized = Boolean(
        account?.email &&
          account.emailVerified === true &&
          ADMIN_EMAILS.includes(account.email.toLowerCase()),
      );

      res.status(200).json({ authorized });
    } catch {
      res.status(500).json({ authorized: false });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Forma & Code server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
