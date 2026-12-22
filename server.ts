import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import type { SupportedLanguage } from './shared/types.ts';
import {
  generateId,
  generateSessionToken,
  hashPassword,
  verifyPassword,
} from './server/auth.ts';
import { DEMO_LEASE_REVISED_TEXT, DEMO_LEASE_TEXT } from './server/demoLease.ts';
import { extractUploadedDocument } from './server/extractor.ts';
import {
  analyzeAgreementWithGemini,
  compareVersionsWithGemini,
  runWhatIfSimulation,
} from './server/gemini.ts';
import {
  addActivity,
  DEMO_EMAIL,
  loadStore,
  saveStore,
  toPublicUser,
  type StoredUser,
} from './server/store.ts';

interface AuthedRequest extends Request {
  user?: StoredUser;
  sessionToken?: string;
}

const app = express();
app.use(express.json({ limit: '4mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

const SUPPORTED_LANGS = z.enum(['English', 'Hindi', 'Telugu']);

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  const store = loadStore();
  const session = store.sessions.find((s) => s.token === token);
  if (!session || new Date(session.expiresAt).getTime() < Date.now()) {
    if (session) {
      store.sessions = store.sessions.filter((s) => s.token !== token);
      saveStore(store);
    }
    res.status(401).json({ error: 'Your session has expired. Please log in again.' });
    return;
  }

  const user = store.users.find((u) => u.id === session.userId);
  if (!user) {
    res.status(401).json({ error: 'Account not found. Please log in again.' });
    return;
  }

  req.user = user;
  req.sessionToken = token;
  next();
}

function createSessionForUser(userId: string, rememberMe = true): string {
  const store = loadStore();
  const token = generateSessionToken();
  const days = rememberMe ? 14 : 1;
  store.sessions.push({
    token,
    userId,
    expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString(),
  });
  saveStore(store);
  return token;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : 'An unexpected error occurred.';
  if (raw.includes('GEMINI_API_KEY') || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 500,
      message:
        'AI analysis service could not authenticate. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'AI quota is temporarily exhausted. Please wait a moment and try again.',
    };
  }
  return { status: 400, message: raw };
}

// ─── Health & Demo Templates ──────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'ClauseClear API' });
});

app.get('/api/demo/templates', (_req, res) => {
  res.json({
    originalTitle: 'Meridian Heights Residential Lease (Original Draft)',
    originalText: DEMO_LEASE_TEXT,
    revisedTitle: 'Meridian Heights Residential Lease (Revised Draft v2)',
    revisedText: DEMO_LEASE_REVISED_TEXT,
  });
});

// ─── Auth Routes ──────────────────────────────────────────────────────────────
const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(100),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .max(128),
  preferredLanguage: SUPPORTED_LANGS.optional(),
});

app.post('/api/auth/signup', (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const store = loadStore();
  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const user: StoredUser = {
    id: generateId('usr'),
    fullName: parsed.data.fullName,
    email,
    passwordHash: hashPassword(parsed.data.password),
    preferredLanguage: parsed.data.preferredLanguage || 'English',
    notifications: {
      deadlineReminders: true,
      riskAlerts: true,
      weeklySummary: false,
    },
    privacy: {
      autoDeleteDays: 90,
      anonymizeReports: false,
    },
    createdAt: new Date().toISOString(),
  };

  store.users.push(user);
  addActivity(store, user.id, 'Account created', 'Welcome to ClauseClear. Upload your first rental agreement.');
  saveStore(store);

  const token = createSessionForUser(user.id, true);
  res.status(201).json({ token, user: toPublicUser(user) });
});

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Please enter your password.'),
  rememberMe: z.boolean().optional(),
});

app.post('/api/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    return;
  }

  const email = parsed.data.email.toLowerCase();
  const store = loadStore();
  const user = store.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }

  const token = createSessionForUser(user.id, parsed.data.rememberMe ?? true);
  res.json({ token, user: toPublicUser(user) });
});

// One-click demo account sign-in for easy hackathon review
app.post('/api/auth/demo', (_req, res) => {
  const store = loadStore();
  const demoUser = store.users.find((u) => u.email === DEMO_EMAIL);
  if (!demoUser) {
    res.status(404).json({ error: 'Demo account is unavailable.' });
    return;
  }
  const token = createSessionForUser(demoUser.id, false);
  res.json({ token, user: toPublicUser(demoUser) });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const parsed = z.object({ email: z.string().trim().email() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  res.json({
    ok: true,
    message:
      'If an account matches that email, password reset instructions have been queued. In local preview mode without SMTP configured, create a new account or sign in with the Demo Account.',
  });
});

app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  store.sessions = store.sessions.filter((s) => s.token !== req.sessionToken);
  saveStore(store);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: toPublicUser(req.user!) });
});

// ─── Profile & Settings Routes ────────────────────────────────────────────────
const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  preferredLanguage: SUPPORTED_LANGS.optional(),
  notifications: z
    .object({
      deadlineReminders: z.boolean(),
      riskAlerts: z.boolean(),
      weeklySummary: z.boolean(),
    })
    .optional(),
  privacy: z
    .object({
      autoDeleteDays: z.number().int().min(7).max(365),
      anonymizeReports: z.boolean(),
    })
    .optional(),
});

app.patch('/api/settings/profile', requireAuth, (req: AuthedRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile settings.' });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  if (parsed.data.fullName !== undefined) user.fullName = parsed.data.fullName;
  if (parsed.data.preferredLanguage !== undefined)
    user.preferredLanguage = parsed.data.preferredLanguage;
  if (parsed.data.notifications !== undefined)
    user.notifications = parsed.data.notifications;
  if (parsed.data.privacy !== undefined) user.privacy = parsed.data.privacy;

  addActivity(store, user.id, 'Settings updated', 'Updated account preferences.');
  saveStore(store);
  res.json({ user: toPublicUser(user) });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
});

app.post('/api/settings/password', requireAuth, (req: AuthedRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password input.' });
    return;
  }
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (user.isDemo) {
    res.status(403).json({ error: 'Password cannot be changed on the shared Demo Account.' });
    return;
  }
  if (!verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }
  user.passwordHash = hashPassword(parsed.data.newPassword);
  addActivity(store, user.id, 'Password changed', 'Account password updated securely.');
  saveStore(store);
  res.json({ ok: true, message: 'Password updated successfully.' });
});

app.delete('/api/settings/account', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const user = store.users.find((u) => u.id === req.user!.id);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  if (user.isDemo) {
    res.status(403).json({ error: 'The shared Demo Account cannot be deleted.' });
    return;
  }
  const uid = user.id;
  store.users = store.users.filter((u) => u.id !== uid);
  store.sessions = store.sessions.filter((s) => s.userId !== uid);
  store.documents = store.documents.filter((d) => d.userId !== uid);
  store.reminders = store.reminders.filter((r) => r.userId !== uid);
  store.activities = store.activities.filter((a) => a.userId !== uid);
  const remainingDocIds = new Set(store.documents.map((d) => d.id));
  store.whatIfHistory = store.whatIfHistory.filter((w) => remainingDocIds.has(w.documentId));
  store.comparisons = store.comparisons.filter((c) => c.userId !== uid);
  saveStore(store);
  res.json({ ok: true });
});

// ─── Documents & AI Analysis Routes ───────────────────────────────────────────
app.get('/api/documents', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const docs = store.documents
    .filter((d) => d.userId === req.user!.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ documents: docs });
});

app.get('/api/documents/:id', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const doc = store.documents.find(
    (d) => d.id === req.params.id && d.userId === req.user!.id
  );
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  const whatIfHistory = store.whatIfHistory
    .filter((w) => w.documentId === doc.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ document: doc, whatIfHistory });
});

app.post(
  '/api/documents/analyze',
  requireAuth,
  upload.single('file'),
  async (req: AuthedRequest, res) => {
    try {
      const documentName = String(req.body.documentName || '').trim();
      const rawLanguage = String(req.body.language || 'English');
      const langParsed = SUPPORTED_LANGS.safeParse(rawLanguage);
      const language: SupportedLanguage = langParsed.success
        ? langParsed.data
        : 'English';
      const pastedText = typeof req.body.text === 'string' ? req.body.text.trim() : '';

      let payload;
      if (req.file) {
        payload = await extractUploadedDocument({
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          buffer: req.file.buffer,
          size: req.file.size,
        });
      } else if (pastedText.length >= 40) {
        payload = {
          kind: 'text' as const,
          text: pastedText.includes('--- Page ')
            ? pastedText
            : `--- Page 1 ---\n${pastedText}`,
          mimeType: 'text/plain',
          fileName: `${(documentName || 'agreement').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`,
          pageCount: Math.max(
            1,
            (pastedText.match(/---\s*Page\s+\d+\s*---/gi) || []).length ||
              Math.ceil(pastedText.length / 2600)
          ),
        };
      } else {
        res.status(400).json({
          error:
            'Please upload a rental agreement file (PDF, DOCX, TXT, or image) or paste agreement text.',
        });
        return;
      }

      const { analysis, extractedText, pageCount } = await analyzeAgreementWithGemini(
        payload,
        language
      );

      const now = new Date().toISOString();
      const newDoc = {
        id: generateId('doc'),
        userId: req.user!.id,
        name:
          documentName ||
          payload.fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '),
        originalFileName: payload.fileName,
        fileType: payload.mimeType,
        language,
        status: 'analyzed' as const,
        pageCount,
        extractedText,
        analysis,
        createdAt: now,
        updatedAt: now,
      };

      const store = loadStore();
      store.documents.unshift(newDoc);
      addActivity(
        store,
        req.user!.id,
        'Agreement analyzed',
        `${newDoc.name} (${language}) — ${analysis.clauses.filter((c) => c.riskLevel === 'RED').length} high-risk clauses flagged.`,
        newDoc.id
      );
      saveStore(store);

      res.status(201).json({ document: newDoc });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  }
);

app.delete('/api/documents/:id', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const doc = store.documents.find(
    (d) => d.id === req.params.id && d.userId === req.user!.id
  );
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  store.documents = store.documents.filter((d) => d.id !== doc.id);
  store.reminders = store.reminders.filter((r) => r.documentId !== doc.id);
  store.whatIfHistory = store.whatIfHistory.filter((w) => w.documentId !== doc.id);
  addActivity(store, req.user!.id, 'Document deleted', `Removed "${doc.name}".`);
  saveStore(store);
  res.json({ ok: true });
});

// ─── What-If Scenario Simulator ───────────────────────────────────────────────
app.post('/api/documents/:id/what-if', requireAuth, async (req: AuthedRequest, res) => {
  try {
    const schema = z.object({
      question: z.string().trim().min(5, 'Please enter a scenario question.').max(600),
      language: SUPPORTED_LANGS.optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid question.' });
      return;
    }

    const store = loadStore();
    const doc = store.documents.find(
      (d) => d.id === req.params.id && d.userId === req.user!.id
    );
    if (!doc) {
      res.status(404).json({ error: 'Document not found.' });
      return;
    }

    const language = parsed.data.language || doc.language || 'English';
    const result = await runWhatIfSimulation(
      doc.id,
      doc.extractedText,
      parsed.data.question,
      language
    );

    store.whatIfHistory.unshift(result);
    addActivity(
      store,
      req.user!.id,
      'What-If scenario simulated',
      `"${parsed.data.question.slice(0, 64)}" on ${doc.name}.`,
      doc.id
    );
    saveStore(store);

    res.json({ result });
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

// ─── Version Comparison ───────────────────────────────────────────────────────
app.get('/api/comparisons', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const comparisons = store.comparisons
    .filter((c) => c.userId === req.user!.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ comparisons });
});

app.post(
  '/api/documents/compare',
  requireAuth,
  upload.fields([
    { name: 'oldFile', maxCount: 1 },
    { name: 'newFile', maxCount: 1 },
  ]),
  async (req: AuthedRequest, res) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const store = loadStore();

      const rawLang = String(req.body.language || req.user!.preferredLanguage || 'English');
      const langParsed = SUPPORTED_LANGS.safeParse(rawLang);
      const language: SupportedLanguage = langParsed.success
        ? langParsed.data
        : 'English';

      let oldTitle = String(req.body.oldTitle || 'Original Version').trim();
      let newTitle = String(req.body.newTitle || 'New Version').trim();
      let oldText = typeof req.body.oldText === 'string' ? req.body.oldText.trim() : '';
      let newText = typeof req.body.newText === 'string' ? req.body.newText.trim() : '';

      if (req.body.oldDocId) {
        const doc = store.documents.find(
          (d) => d.id === req.body.oldDocId && d.userId === req.user!.id
        );
        if (doc) {
          oldTitle = doc.name;
          oldText = doc.extractedText;
        }
      }
      if (req.body.newDocId) {
        const doc = store.documents.find(
          (d) => d.id === req.body.newDocId && d.userId === req.user!.id
        );
        if (doc) {
          newTitle = doc.name;
          newText = doc.extractedText;
        }
      }

      if (files?.oldFile?.[0]) {
        const extracted = await extractUploadedDocument({
          originalname: files.oldFile[0].originalname,
          mimetype: files.oldFile[0].mimetype,
          buffer: files.oldFile[0].buffer,
          size: files.oldFile[0].size,
        });
        if (extracted.kind === 'text' && extracted.text) {
          oldText = extracted.text;
          oldTitle = extracted.fileName;
        } else {
          res.status(400).json({
            error: 'For side-by-side Version Diff uploads, please use TXT or DOCX files, or select/paste text.',
          });
          return;
        }
      }

      if (files?.newFile?.[0]) {
        const extracted = await extractUploadedDocument({
          originalname: files.newFile[0].originalname,
          mimetype: files.newFile[0].mimetype,
          buffer: files.newFile[0].buffer,
          size: files.newFile[0].size,
        });
        if (extracted.kind === 'text' && extracted.text) {
          newText = extracted.text;
          newTitle = extracted.fileName;
        } else {
          res.status(400).json({
            error: 'For side-by-side Version Diff uploads, please use TXT or DOCX files, or select/paste text.',
          });
          return;
        }
      }

      if (oldText.length < 20 || newText.length < 20) {
        res.status(400).json({
          error: 'Please provide both the old and new agreement texts to compare.',
        });
        return;
      }

      const comparison = await compareVersionsWithGemini(
        req.user!.id,
        oldTitle,
        oldText,
        newTitle,
        newText,
        language
      );

      store.comparisons.unshift(comparison);
      addActivity(
        store,
        req.user!.id,
        'Versions compared',
        `Compared "${oldTitle}" vs "${newTitle}".`
      );
      saveStore(store);

      res.json({ comparison, oldText, newText });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  }
);

// ─── Reminders & Activities ───────────────────────────────────────────────────
app.get('/api/dashboard', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const documents = store.documents
    .filter((d) => d.userId === req.user!.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const reminders = store.reminders
    .filter((r) => r.userId === req.user!.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const activities = store.activities
    .filter((a) => a.userId === req.user!.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 12);

  res.json({ documents, reminders, activities });
});

app.get('/api/reminders', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const reminders = store.reminders
    .filter((r) => r.userId === req.user!.id)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  res.json({ reminders });
});

const createReminderSchema = z.object({
  documentId: z.string().min(1),
  title: z.string().trim().min(2).max(140),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Please pick a valid date.'),
  note: z.string().trim().max(400).optional(),
});

app.post('/api/reminders', requireAuth, (req: AuthedRequest, res) => {
  const parsed = createReminderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid reminder.' });
    return;
  }
  const store = loadStore();
  const doc = store.documents.find(
    (d) => d.id === parsed.data.documentId && d.userId === req.user!.id
  );
  if (!doc) {
    res.status(404).json({ error: 'Selected document not found.' });
    return;
  }
  const reminder = {
    id: generateId('rem'),
    userId: req.user!.id,
    documentId: doc.id,
    documentName: doc.name,
    title: parsed.data.title,
    dueDate: parsed.data.dueDate,
    note: parsed.data.note || '',
    completed: false,
    createdAt: new Date().toISOString(),
  };
  store.reminders.push(reminder);
  addActivity(
    store,
    req.user!.id,
    'Reminder created',
    `${reminder.title} on ${reminder.dueDate}.`,
    doc.id
  );
  saveStore(store);
  res.status(201).json({ reminder });
});

app.patch('/api/reminders/:id', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const reminder = store.reminders.find(
    (r) => r.id === req.params.id && r.userId === req.user!.id
  );
  if (!reminder) {
    res.status(404).json({ error: 'Reminder not found.' });
    return;
  }
  if (typeof req.body.completed === 'boolean') {
    reminder.completed = req.body.completed;
  }
  saveStore(store);
  res.json({ reminder });
});

app.delete('/api/reminders/:id', requireAuth, (req: AuthedRequest, res) => {
  const store = loadStore();
  const exists = store.reminders.some(
    (r) => r.id === req.params.id && r.userId === req.user!.id
  );
  if (!exists) {
    res.status(404).json({ error: 'Reminder not found.' });
    return;
  }
  store.reminders = store.reminders.filter((r) => r.id !== req.params.id);
  saveStore(store);
  res.json({ ok: true });
});

// ─── Error Handler for Multer & API ───────────────────────────────────────────
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: `Upload error: ${err.message}` });
    return;
  }
  res.status(500).json({
    error: err instanceof Error ? err.message : 'Internal server error',
  });
});

// ─── Vite Dev Middleware / Production Static Serve ────────────────────────────
async function startServer(): Promise<void> {
  const port = Number(process.env.PORT) || 3000;
  const distPath = path.resolve(process.cwd(), 'dist');

  if (process.env.NODE_ENV !== 'production' || !fs.existsSync(distPath)) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`ClauseClear server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ClauseClear server:', err);
  process.exit(1);
});
