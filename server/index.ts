import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { db, UPLOADS_DIR } from './db.ts';
import { seedDatabase } from './seed.ts';
import {
  type AdminDirectoryEntry,
  type AdminRole,
  createSignedStorageUpload,
  createSupabaseAdminUser,
  deleteFileFromSupabase,
  deleteSupabaseAdminUser,
  getSupabaseAdmin,
  isSafeMediaUrl,
  isSupabaseConfigured,
  listSupabaseAdmins,
  sanitizeDbError,
  signInWithSupabase,
  updateSupabaseAdminUser,
  uploadFileToSupabase,
  verifySupabaseAdminToken,
} from './supabase.ts';

if (!isSupabaseConfigured() && !process.env.VERCEL) {
  seedDatabase();
}

const app = express();
app.set('trust proxy', 1);

const PORT = Number(process.env.PORT || 3000);
const LOCAL_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@runsa.run.edu.ng').trim();
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = 'runsa_admin_token';

app.use(express.json({ limit: '4mb' }));
if (!process.env.VERCEL) {
  app.use('/uploads', express.static(UPLOADS_DIR));
}

// File upload handling (memory storage so uploads stream cleanly to Supabase Storage or disk fallback)
const allowedExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.pdf']);
const complaintAllowedExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.pdf']);

function createUploader(allowedExts: Set<string>) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!allowedExts.has(ext)) {
        cb(new Error('Unsupported file type. Allowed: PNG, JPG, WEBP, GIF, PDF.'));
        return;
      }
      cb(null, true);
    },
  });
}

const upload = createUploader(allowedExtensions);
const uploadComplaint = createUploader(complaintAllowedExtensions);

function saveBufferToLocalUploads(file: Express.Multer.File): string {
  const ext = path.extname(file.originalname).toLowerCase();
  const base = path
    .basename(file.originalname, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);
  const filename = `${base || 'file'}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.writeFileSync(resolved, file.buffer);
  return `/uploads/${filename}`;
}

async function storeUploadedFile(
  file: Express.Multer.File,
  folder: 'executives' | 'memos' | 'events' | 'complaints' | 'gallery'
): Promise<string> {
  if (isSupabaseConfigured()) {
    return uploadFileToSupabase(file, folder);
  }
  return saveBufferToLocalUploads(file);
}

async function removeStoredFile(fileUrl: string | undefined | null): Promise<void> {
  if (!fileUrl) return;
  if (isSupabaseConfigured()) {
    await deleteFileFromSupabase(fileUrl);
    return;
  }
  if (fileUrl.startsWith('/uploads/') && !fileUrl.includes('/samples/')) {
    const filename = path.basename(fileUrl);
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  }
}

function detectFileType(filename: string): 'pdf' | 'image' | 'none' {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.pdf') return 'pdf';
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext)) return 'image';
  return 'none';
}

function sanitizeIcsValue(value: unknown): string {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function getLocalSetting(key: string): string | undefined {
  const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value;
}

function setLocalSetting(key: string, value: string): void {
  db.prepare(
    'INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function localAuthNeedsSetup(): boolean {
  if (isSupabaseConfigured()) return false;
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim()) return false;
  return !getLocalSetting('local_admin_password_hash');
}

// Local HMAC session tokens (used only when Supabase env vars are not configured yet)
function createLocalToken(email: string, role: AdminRole = 'super_admin'): string {
  const payload = Buffer.from(
    JSON.stringify({ email, role, exp: Date.now() + 1000 * 60 * 60 * 24 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyLocalToken(token: string | undefined): { email: string; role: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return { email: data.email, role: data.role };
  } catch {
    return null;
  }
}

function extractToken(req: Request): { token?: string; fromCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return { token: bearer, fromCookie: false };
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${COOKIE_NAME}=`));
    if (match) {
      const value = decodeURIComponent(match.slice(COOKIE_NAME.length + 1));
      if (value) return { token: value, fromCookie: true };
    }
  }
  return { fromCookie: false };
}

function isSameOriginRequest(req: Request): boolean {
  if (req.headers['x-requested-with']) return true;
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
    const host = forwardedHost || req.headers.host || '';
    return Boolean(host && originHost === host);
  } catch {
    return false;
  }
}

function setSessionCookie(res: Response, token: string, maxAgeSeconds: number) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSeconds}`
  );
}

function clearSessionCookie(res: Response) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
  );
}

interface ResolvedAdmin {
  email: string;
  role: AdminRole;
  isMainAdmin: boolean;
}

function getLocalPrimaryAdminEmail(): string {
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) return LOCAL_ADMIN_EMAIL.toLowerCase();
  return (getLocalSetting('local_admin_email') || LOCAL_ADMIN_EMAIL).toLowerCase();
}

function resolveLocalAdminRole(email: string): AdminRole | null {
  const lower = email.trim().toLowerCase();
  if (lower === getLocalPrimaryAdminEmail()) return 'super_admin';
  const row = db
    .prepare('SELECT role FROM admin_accounts WHERE LOWER(email) = ?')
    .get(lower) as { role: AdminRole } | undefined;
  return row ? row.role : null;
}

async function resolveAdminUser(req: Request): Promise<ResolvedAdmin | null> {
  const { token, fromCookie } = extractToken(req);
  if (!token) return null;

  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
  if (fromCookie && isMutating && !isSameOriginRequest(req)) {
    return null;
  }

  if (isSupabaseConfigured()) {
    const user = await verifySupabaseAdminToken(token);
    return user
      ? { email: user.email, role: user.role, isMainAdmin: user.isMainAdmin }
      : null;
  }
  const local = verifyLocalToken(token);
  if (!local) return null;
  const freshRole = resolveLocalAdminRole(local.email);
  if (!freshRole) return null;
  return { email: local.email, role: freshRole, isMainAdmin: freshRole === 'super_admin' };
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await resolveAdminUser(req);
    if (!user) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    res.locals.adminUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Admin authentication required.' });
  }
}

async function requireMainAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await resolveAdminUser(req);
    if (!user) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    if (!user.isMainAdmin) {
      res.status(403).json({ error: 'Only the main admin can manage administrator accounts.' });
      return;
    }
    res.locals.adminUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Admin authentication required.' });
  }
}

const COMPLAINT_FORM_SETTING_KEY = 'complaints_google_form_url';

function parseGoogleFormUrl(raw: unknown): { valid: boolean; url: string; embedUrl: string } {
  if (typeof raw !== 'string') return { valid: false, url: '', embedUrl: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { valid: true, url: '', embedUrl: '' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, url: '', embedUrl: '' };
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'forms.gle' && parsed.pathname.length > 1) {
      return { valid: true, url: parsed.toString(), embedUrl: '' };
    }
    if (host === 'docs.google.com' && parsed.pathname.startsWith('/forms/')) {
      const cleanUrl = parsed.toString();
      const embed = new URL(cleanUrl);
      embed.searchParams.set('embedded', 'true');
      return { valid: true, url: cleanUrl, embedUrl: embed.toString() };
    }
    return { valid: false, url: '', embedUrl: '' };
  } catch {
    return { valid: false, url: '', embedUrl: '' };
  }
}

async function readComplaintFormConfig(): Promise<{
  url: string;
  embedUrl: string;
  configured: boolean;
  storage: 'database' | 'env' | 'none';
}> {
  const envUrl = (process.env.COMPLAINT_GOOGLE_FORM_URL || '').trim();

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await getSupabaseAdmin()
        .from('app_settings')
        .select('value')
        .eq('key', COMPLAINT_FORM_SETTING_KEY)
        .maybeSingle();
      if (!error && data?.value) {
        const parsed = parseGoogleFormUrl(data.value);
        if (parsed.valid && parsed.url) {
          return { url: parsed.url, embedUrl: parsed.embedUrl, configured: true, storage: 'database' };
        }
      }
    } catch {
      // app_settings table may not be created yet in Supabase; fall back to env var
    }
  } else {
    const saved = getLocalSetting(COMPLAINT_FORM_SETTING_KEY);
    if (saved) {
      const parsed = parseGoogleFormUrl(saved);
      if (parsed.valid && parsed.url) {
        return { url: parsed.url, embedUrl: parsed.embedUrl, configured: true, storage: 'database' };
      }
    }
  }

  if (envUrl) {
    const parsed = parseGoogleFormUrl(envUrl);
    if (parsed.valid && parsed.url) {
      return { url: parsed.url, embedUrl: parsed.embedUrl, configured: true, storage: 'env' };
    }
  }

  return { url: '', embedUrl: '', configured: false, storage: 'none' };
}

// Health check
app.get('/api/health', (_req, res) => {
  const supabaseReady = isSupabaseConfigured();
  res.json({
    ok: supabaseReady || !process.env.VERCEL,
    service: 'RUNSA Portal API',
    backend: supabaseReady ? 'supabase' : process.env.VERCEL ? 'unconfigured' : 'local',
  });
});

// On Vercel, Supabase must be configured via Environment Variables (local SQLite does not persist in serverless)
app.use('/api', (req, res, next) => {
  if (process.env.VERCEL && !isSupabaseConfigured() && req.path !== '/health') {
    res.status(503).json({
      error:
        'Supabase environment variables are missing on Vercel. Add SUPABASE_URL and SUPABASE_SECRET_KEY in Vercel Project Settings and redeploy.',
    });
    return;
  }
  next();
});

// Signed direct upload URL for admin media (bypasses proxy multipart size limits when Supabase is active)
const ADMIN_UPLOAD_FOLDERS = new Set(['executives', 'memos', 'events', 'gallery']);
app.post('/api/uploads/sign', requireAdmin, async (req, res, next) => {
  try {
    const folder = String(req.body?.folder || '');
    const filename = String(req.body?.filename || '').trim();
    if (!ADMIN_UPLOAD_FOLDERS.has(folder)) {
      res.status(400).json({ error: 'Invalid upload folder.' });
      return;
    }
    const ext = path.extname(filename).toLowerCase();
    if (!filename || !allowedExtensions.has(ext)) {
      res.status(400).json({ error: 'Unsupported file type. Allowed: PNG, JPG, WEBP, GIF, SVG, PDF.' });
      return;
    }
    if (!isSupabaseConfigured()) {
      res.json({ mode: 'local' });
      return;
    }
    const signed = await createSignedStorageUpload(
      folder as 'executives' | 'memos' | 'events' | 'gallery',
      filename
    );
    res.json({ mode: 'supabase', ...signed });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Auth Routes (Supabase Auth when configured, safe local fallback otherwise)
// ============================================================================
app.post('/api/auth/setup', (req, res) => {
  if (isSupabaseConfigured()) {
    res.status(403).json({ error: 'Admin accounts are managed via Supabase Auth.' });
    return;
  }
  if (!localAuthNeedsSetup()) {
    res.status(403).json({ error: 'Admin password has already been configured.' });
    return;
  }
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || !email.trim().includes('@')) {
    res.status(400).json({ error: 'A valid admin email address is required.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  const cleanEmail = email.trim().toLowerCase();
  setLocalSetting('local_admin_email', cleanEmail);
  setLocalSetting('local_admin_password_hash', hashPasswordScrypt(password));
  const token = createLocalToken(cleanEmail, 'super_admin');
  setSessionCookie(res, token, 86400);
  res.json({
    authenticated: true,
    email: cleanEmail,
    role: 'super_admin',
    isMainAdmin: true,
    token,
    authProvider: 'local',
  });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  if (isSupabaseConfigured()) {
    const result = await signInWithSupabase(email.trim(), password);
    if ('error' in result) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    setSessionCookie(res, result.accessToken, 3600);
    res.json({
      authenticated: true,
      email: result.user.email,
      role: result.role,
      isMainAdmin: result.isMainAdmin,
      token: result.accessToken,
      authProvider: 'supabase',
    });
    return;
  }

  // Local fallback before Supabase env vars are configured
  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  const submittedEmail = email.trim().toLowerCase();

  if (envPassword) {
    const envEmail = LOCAL_ADMIN_EMAIL.toLowerCase();
    const pwBuf = Buffer.from(password);
    const envBuf = Buffer.from(envPassword);
    const passwordMatches = pwBuf.length === envBuf.length && crypto.timingSafeEqual(pwBuf, envBuf);
    if (submittedEmail === envEmail && passwordMatches) {
      const token = createLocalToken(LOCAL_ADMIN_EMAIL, 'super_admin');
      setSessionCookie(res, token, 86400);
      res.json({
        authenticated: true,
        email: LOCAL_ADMIN_EMAIL,
        role: 'super_admin',
        isMainAdmin: true,
        token,
        authProvider: 'local',
      });
      return;
    }
  } else {
    const storedHash = getLocalSetting('local_admin_password_hash');
    const storedEmail = (getLocalSetting('local_admin_email') || LOCAL_ADMIN_EMAIL).toLowerCase();
    if (storedHash && submittedEmail === storedEmail && verifyPasswordScrypt(password, storedHash)) {
      const token = createLocalToken(storedEmail, 'super_admin');
      setSessionCookie(res, token, 86400);
      res.json({
        authenticated: true,
        email: storedEmail,
        role: 'super_admin',
        isMainAdmin: true,
        token,
        authProvider: 'local',
      });
      return;
    }
  }

  // Check additional locally managed admin accounts
  const extraAdmin = db
    .prepare('SELECT id, email, role, password_hash FROM admin_accounts WHERE LOWER(email) = ?')
    .get(submittedEmail) as
    | { id: number; email: string; role: AdminRole; password_hash: string }
    | undefined;

  if (extraAdmin && verifyPasswordScrypt(password, extraAdmin.password_hash)) {
    db.prepare("UPDATE admin_accounts SET last_sign_in_at = datetime('now') WHERE id = ?").run(
      extraAdmin.id
    );
    const token = createLocalToken(extraAdmin.email, extraAdmin.role);
    setSessionCookie(res, token, 86400);
    res.json({
      authenticated: true,
      email: extraAdmin.email,
      role: extraAdmin.role,
      isMainAdmin: extraAdmin.role === 'super_admin',
      token,
      authProvider: 'local',
    });
    return;
  }

  if (!envPassword && !getLocalSetting('local_admin_password_hash')) {
    res.status(403).json({ error: 'Admin password has not been configured yet.' });
    return;
  }

  res.status(401).json({ error: 'Invalid admin email or password.' });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ authenticated: false });
});

app.get('/api/auth/me', async (req, res) => {
  const user = await resolveAdminUser(req);
  const authProvider = isSupabaseConfigured() ? 'supabase' : 'local';
  const needsSetup = localAuthNeedsSetup();
  if (!user) {
    res.json({ authenticated: false, authProvider, needsSetup });
    return;
  }
  res.json({
    authenticated: true,
    email: user.email,
    role: user.role,
    isMainAdmin: user.isMainAdmin,
    authProvider,
    needsSetup: false,
  });
});

// ============================================================================
// Admin Accounts Management (Main Admin Only)
// ============================================================================
function listLocalAdmins(currentEmail: string): AdminDirectoryEntry[] {
  const primaryEmail = getLocalPrimaryAdminEmail();
  const currentLower = currentEmail.trim().toLowerCase();
  const entries: AdminDirectoryEntry[] = [
    {
      id: 'primary',
      email: primaryEmail,
      full_name: 'Main Administrator',
      role: 'super_admin',
      notify_complaints: getLocalSetting('local_primary_notify_complaints') !== '0',
      created_at: '',
      last_sign_in_at: '',
      is_primary: true,
      is_current: primaryEmail === currentLower,
    },
  ];
  const rows = db
    .prepare(
      'SELECT id, email, full_name, role, notify_complaints, created_at, last_sign_in_at FROM admin_accounts ORDER BY id ASC'
    )
    .all() as Array<{
    id: number;
    email: string;
    full_name: string;
    role: AdminRole;
    notify_complaints: number;
    created_at: string;
    last_sign_in_at: string;
  }>;
  for (const row of rows) {
    if (row.email.trim().toLowerCase() === primaryEmail) continue;
    entries.push({
      id: String(row.id),
      email: row.email,
      full_name: row.full_name || '',
      role: row.role,
      notify_complaints: row.notify_complaints === 1,
      created_at: row.created_at || '',
      last_sign_in_at: row.last_sign_in_at || '',
      is_primary: false,
      is_current: row.email.trim().toLowerCase() === currentLower,
    });
  }
  return entries;
}

app.get('/api/admins', requireMainAdmin, async (_req, res, next) => {
  try {
    const adminUser = res.locals.adminUser as ResolvedAdmin;
    const admins = isSupabaseConfigured()
      ? await listSupabaseAdmins(adminUser.email)
      : listLocalAdmins(adminUser.email);
    res.json({ admins });
  } catch (err) {
    next(err);
  }
});

app.post('/api/admins', requireMainAdmin, async (req, res, _next) => {
  try {
    const adminUser = res.locals.adminUser as ResolvedAdmin;
    const {
      email,
      full_name = '',
      password = '',
      role = 'admin',
      notify_complaints = true,
    } = req.body ?? {};

    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const cleanRole: AdminRole = role === 'super_admin' ? 'super_admin' : 'admin';
    const cleanName = String(full_name || '').trim().slice(0, 120);
    const cleanPassword = String(password || '');
    const notify = notify_complaints !== false && notify_complaints !== '0' && notify_complaints !== 0;

    if (cleanPassword && cleanPassword.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }

    if (isSupabaseConfigured()) {
      const result = await createSupabaseAdminUser({
        email: cleanEmail,
        full_name: cleanName,
        password: cleanPassword || undefined,
        role: cleanRole,
        notify_complaints: notify,
        invitedBy: adminUser.email,
      });
      res.status(201).json(result);
      return;
    }

    if (!cleanPassword) {
      res.status(400).json({ error: 'An initial password (8+ characters) is required.' });
      return;
    }
    if (cleanEmail === getLocalPrimaryAdminEmail()) {
      res.status(409).json({ error: 'That email is already registered as the primary admin.' });
      return;
    }
    const existing = db
      .prepare('SELECT id FROM admin_accounts WHERE LOWER(email) = ?')
      .get(cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'An admin account with this email already exists.' });
      return;
    }
    const info = db
      .prepare(
        'INSERT INTO admin_accounts (email, full_name, role, password_hash, notify_complaints) VALUES (?, ?, ?, ?, ?)'
      )
      .run(cleanEmail, cleanName, cleanRole, hashPasswordScrypt(cleanPassword), notify ? 1 : 0);
    const created = db
      .prepare(
        'SELECT id, email, full_name, role, notify_complaints, created_at, last_sign_in_at FROM admin_accounts WHERE id = ?'
      )
      .get(info.lastInsertRowid) as {
      id: number;
      email: string;
      full_name: string;
      role: AdminRole;
      notify_complaints: number;
      created_at: string;
      last_sign_in_at: string;
    };
    res.status(201).json({
      invited: false,
      admin: {
        id: String(created.id),
        email: created.email,
        full_name: created.full_name,
        role: created.role,
        notify_complaints: created.notify_complaints === 1,
        created_at: created.created_at,
        last_sign_in_at: created.last_sign_in_at,
        is_primary: false,
        is_current: false,
      },
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to add admin.' });
  }
});

app.patch('/api/admins/:id', requireMainAdmin, async (req, res) => {
  try {
    const adminUser = res.locals.adminUser as ResolvedAdmin;
    const id = String(req.params.id || '').trim();
    const { full_name, role, notify_complaints, password } = req.body ?? {};

    if (password !== undefined && String(password) !== '' && String(password).length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    const parsedRole: AdminRole | undefined =
      role === undefined ? undefined : role === 'super_admin' ? 'super_admin' : 'admin';
    const parsedNotify =
      notify_complaints === undefined
        ? undefined
        : notify_complaints !== false && notify_complaints !== '0' && notify_complaints !== 0;

    if (isSupabaseConfigured()) {
      const updated = await updateSupabaseAdminUser(id, adminUser.email, {
        full_name: full_name !== undefined ? String(full_name).trim().slice(0, 120) : undefined,
        role: parsedRole,
        notify_complaints: parsedNotify,
        password: password ? String(password) : undefined,
      });
      res.json(updated);
      return;
    }

    if (id === 'primary') {
      if (parsedRole === 'admin') {
        res.status(400).json({ error: 'The primary main admin cannot be demoted.' });
        return;
      }
      if (parsedNotify !== undefined) {
        setLocalSetting('local_primary_notify_complaints', parsedNotify ? '1' : '0');
      }
      res.json(listLocalAdmins(adminUser.email)[0]);
      return;
    }

    const numId = Number(id);
    const existing = db
      .prepare('SELECT id, email, full_name, role, notify_complaints FROM admin_accounts WHERE id = ?')
      .get(numId) as
      | { id: number; email: string; full_name: string; role: AdminRole; notify_complaints: number }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }
    if (
      parsedRole === 'admin' &&
      existing.email.trim().toLowerCase() === adminUser.email.trim().toLowerCase()
    ) {
      res.status(400).json({ error: 'You cannot demote your own currently signed-in account.' });
      return;
    }

    const nextName =
      full_name !== undefined ? String(full_name).trim().slice(0, 120) : existing.full_name;
    const nextRole = parsedRole ?? existing.role;
    const nextNotify = parsedNotify !== undefined ? (parsedNotify ? 1 : 0) : existing.notify_complaints;

    if (password && String(password).length >= 8) {
      db.prepare(
        'UPDATE admin_accounts SET full_name = ?, role = ?, notify_complaints = ?, password_hash = ? WHERE id = ?'
      ).run(nextName, nextRole, nextNotify, hashPasswordScrypt(String(password)), numId);
    } else {
      db.prepare(
        'UPDATE admin_accounts SET full_name = ?, role = ?, notify_complaints = ? WHERE id = ?'
      ).run(nextName, nextRole, nextNotify, numId);
    }

    const updated = db
      .prepare(
        'SELECT id, email, full_name, role, notify_complaints, created_at, last_sign_in_at FROM admin_accounts WHERE id = ?'
      )
      .get(numId) as {
      id: number;
      email: string;
      full_name: string;
      role: AdminRole;
      notify_complaints: number;
      created_at: string;
      last_sign_in_at: string;
    };
    res.json({
      id: String(updated.id),
      email: updated.email,
      full_name: updated.full_name,
      role: updated.role,
      notify_complaints: updated.notify_complaints === 1,
      created_at: updated.created_at,
      last_sign_in_at: updated.last_sign_in_at,
      is_primary: false,
      is_current: updated.email.trim().toLowerCase() === adminUser.email.trim().toLowerCase(),
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to update admin.' });
  }
});

app.delete('/api/admins/:id', requireMainAdmin, async (req, res) => {
  try {
    const adminUser = res.locals.adminUser as ResolvedAdmin;
    const id = String(req.params.id || '').trim();

    if (isSupabaseConfigured()) {
      await deleteSupabaseAdminUser(id, adminUser.email);
      res.json({ deleted: true });
      return;
    }

    if (id === 'primary') {
      res.status(400).json({ error: 'The primary main admin account cannot be removed.' });
      return;
    }
    const numId = Number(id);
    const existing = db
      .prepare('SELECT id, email FROM admin_accounts WHERE id = ?')
      .get(numId) as { id: number; email: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }
    if (existing.email.trim().toLowerCase() === adminUser.email.trim().toLowerCase()) {
      res.status(400).json({ error: 'You cannot remove your own currently signed-in account.' });
      return;
    }
    db.prepare('DELETE FROM admin_accounts WHERE id = ?').run(numId);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Unable to remove admin.' });
  }
});

// ============================================================================
// Association Info
// ============================================================================
app.get('/api/association', async (_req, res, next) => {
  try {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('association_info')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw sanitizeDbError('get association_info', error);
      if (data) {
        res.json({
          ...data,
          governance_structure: Array.isArray(data.governance_structure) ? data.governance_structure : [],
        });
        return;
      }
      res.status(404).json({ error: 'Association profile not found.' });
      return;
    }

    const info = db.prepare('SELECT * FROM association_info WHERE id = 1').get() as Record<string, unknown>;
    let governance: unknown[] = [];
    try {
      governance = JSON.parse(String(info.governance_structure || '[]'));
    } catch {
      governance = [];
    }
    res.json({ ...info, governance_structure: governance });
  } catch (err) {
    next(err);
  }
});

app.put('/api/association', requireAdmin, async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const normalizeContactField = (value: unknown, maxLen: number): string | undefined => {
      if (typeof value !== 'string') return undefined;
      return value.trim().slice(0, maxLen);
    };

    const contactEmail = normalizeContactField(body.contact_email, 160);
    const contactPhone = normalizeContactField(body.contact_phone, 100);
    const secretariatAddress = normalizeContactField(body.secretariat_address, 400);
    const officeHours = normalizeContactField(body.office_hours, 200);

    if (contactEmail !== undefined && contactEmail !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      res.status(400).json({ error: 'Please enter a valid contact email address.' });
      return;
    }

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing, error: readErr } = await sb
        .from('association_info')
        .select('*')
        .eq('id', 1)
        .single();
      if (readErr || !existing) throw sanitizeDbError('read association_info', readErr);

      const { data: updated, error: updateErr } = await sb
        .from('association_info')
        .update({
          name: body.name ?? existing.name,
          acronym: body.acronym ?? existing.acronym,
          university_name: body.university_name ?? existing.university_name,
          motto: body.motto ?? existing.motto,
          established_year: body.established_year ?? existing.established_year,
          current_session: body.current_session ?? existing.current_session,
          hero_headline: body.hero_headline ?? existing.hero_headline,
          hero_subheadline: body.hero_subheadline ?? existing.hero_subheadline,
          announcement_banner: body.announcement_banner ?? existing.announcement_banner,
          about_summary: body.about_summary ?? existing.about_summary,
          history: body.history ?? existing.history,
          mission: body.mission ?? existing.mission,
          vision: body.vision ?? existing.vision,
          governance_structure: Array.isArray(body.governance_structure)
            ? body.governance_structure
            : existing.governance_structure,
          contact_email: contactEmail ?? existing.contact_email,
          contact_phone: contactPhone ?? existing.contact_phone,
          secretariat_address: secretariatAddress ?? existing.secretariat_address,
          office_hours: officeHours ?? existing.office_hours,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1)
        .select('*')
        .single();
      if (updateErr) throw sanitizeDbError('update association_info', updateErr);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM association_info WHERE id = 1').get() as Record<string, unknown>;
    const governanceStr = Array.isArray(body.governance_structure)
      ? JSON.stringify(body.governance_structure)
      : String(existing.governance_structure);

    db.prepare(`
      UPDATE association_info SET
        name = ?, acronym = ?, university_name = ?, motto = ?, established_year = ?,
        current_session = ?, hero_headline = ?, hero_subheadline = ?, announcement_banner = ?,
        about_summary = ?, history = ?, mission = ?, vision = ?, governance_structure = ?,
        contact_email = ?, contact_phone = ?, secretariat_address = ?, office_hours = ?,
        updated_at = datetime('now')
      WHERE id = 1
    `).run(
      body.name ?? existing.name,
      body.acronym ?? existing.acronym,
      body.university_name ?? existing.university_name,
      body.motto ?? existing.motto,
      body.established_year ?? existing.established_year,
      body.current_session ?? existing.current_session,
      body.hero_headline ?? existing.hero_headline,
      body.hero_subheadline ?? existing.hero_subheadline,
      body.announcement_banner ?? existing.announcement_banner,
      body.about_summary ?? existing.about_summary,
      body.history ?? existing.history,
      body.mission ?? existing.mission,
      body.vision ?? existing.vision,
      governanceStr,
      contactEmail ?? String(existing.contact_email ?? ''),
      contactPhone ?? String(existing.contact_phone ?? ''),
      secretariatAddress ?? String(existing.secretariat_address ?? ''),
      officeHours ?? String(existing.office_hours ?? '')
    );

    const updated = db.prepare('SELECT * FROM association_info WHERE id = 1').get() as Record<string, unknown>;
    res.json({
      ...updated,
      governance_structure: JSON.parse(String(updated.governance_structure || '[]')),
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Executives (current & past)
// ============================================================================
app.get('/api/executives', async (req, res, next) => {
  try {
    const tenure = req.query.tenure as string | undefined;
    const session = req.query.session as string | undefined;

    if (isSupabaseConfigured()) {
      let query = getSupabaseAdmin()
        .from('executives')
        .select('*')
        .order('tenure_type', { ascending: true })
        .order('session_year', { ascending: false })
        .order('display_order', { ascending: true })
        .order('id', { ascending: true });
      if (tenure === 'current' || tenure === 'past') query = query.eq('tenure_type', tenure);
      if (session && session !== 'all') query = query.eq('session_year', session);
      const { data, error } = await query;
      if (error) throw sanitizeDbError('list executives', error);
      res.json(data ?? []);
      return;
    }

    let query = 'SELECT * FROM executives WHERE 1=1';
    const params: string[] = [];
    if (tenure === 'current' || tenure === 'past') {
      query += ' AND tenure_type = ?';
      params.push(tenure);
    }
    if (session && session !== 'all') {
      query += ' AND session_year = ?';
      params.push(session);
    }
    query += ' ORDER BY tenure_type ASC, session_year DESC, display_order ASC, id ASC';
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    next(err);
  }
});

app.post('/api/executives', requireAdmin, upload.single('photo'), async (req, res, next) => {
  try {
    const {
      full_name,
      position,
      tenure_type = 'current',
      session_year = '2026/2027',
      faculty = '',
      department = '',
      level = '400 Level',
      bio = '',
      manifesto_quote = '',
      email = '',
      display_order = '10',
    } = req.body ?? {};

    if (!full_name || !position) {
      res.status(400).json({ error: 'Full name and position are required.' });
      return;
    }

    const rawPhotoUrl = String(req.body?.photo_url || '');
    if (!req.file && rawPhotoUrl && !isSafeMediaUrl(rawPhotoUrl)) {
      res.status(400).json({ error: 'Invalid photo URL.' });
      return;
    }

    const photoUrl = req.file ? await storeUploadedFile(req.file, 'executives') : rawPhotoUrl;
    const record = {
      full_name: String(full_name).trim(),
      position: String(position).trim(),
      tenure_type: tenure_type === 'past' ? 'past' : 'current',
      session_year: String(session_year),
      faculty: String(faculty),
      department: String(department),
      level: String(level),
      bio: String(bio),
      manifesto_quote: String(manifesto_quote),
      email: String(email),
      photo_url: photoUrl,
      display_order: Number(display_order) || 10,
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('executives')
        .insert(record)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('insert executive', error);
      res.status(201).json(data);
      return;
    }

    const result = db.prepare(`
      INSERT INTO executives (
        full_name, position, tenure_type, session_year, faculty, department, level,
        bio, manifesto_quote, email, photo_url, display_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.full_name,
      record.position,
      record.tenure_type,
      record.session_year,
      record.faculty,
      record.department,
      record.level,
      record.bio,
      record.manifesto_quote,
      record.email,
      record.photo_url,
      record.display_order
    );
    res.status(201).json(db.prepare('SELECT * FROM executives WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

app.put('/api/executives/:id', requireAdmin, upload.single('photo'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid executive ID.' });
      return;
    }
    const b = req.body ?? {};
    if (!req.file && b.photo_url !== undefined && !isSafeMediaUrl(String(b.photo_url))) {
      res.status(400).json({ error: 'Invalid photo URL.' });
      return;
    }

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing, error: readErr } = await sb
        .from('executives')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (readErr) throw sanitizeDbError('read executive', readErr);
      if (!existing) {
        res.status(404).json({ error: 'Executive not found.' });
        return;
      }

      const photoUrl = req.file
        ? await storeUploadedFile(req.file, 'executives')
        : String(b.photo_url ?? existing.photo_url);

      if (existing.photo_url && existing.photo_url !== photoUrl) {
        await removeStoredFile(String(existing.photo_url));
      }

      const { data: updated, error: updateErr } = await sb
        .from('executives')
        .update({
          full_name: b.full_name ?? existing.full_name,
          position: b.position ?? existing.position,
          tenure_type: b.tenure_type === 'past' ? 'past' : b.tenure_type === 'current' ? 'current' : existing.tenure_type,
          session_year: b.session_year ?? existing.session_year,
          faculty: b.faculty ?? existing.faculty,
          department: b.department ?? existing.department,
          level: b.level ?? existing.level,
          bio: b.bio ?? existing.bio,
          manifesto_quote: b.manifesto_quote ?? existing.manifesto_quote,
          email: b.email ?? existing.email,
          photo_url: photoUrl,
          display_order: b.display_order !== undefined ? Number(b.display_order) : Number(existing.display_order),
        })
        .eq('id', id)
        .select('*')
        .single();
      if (updateErr) throw sanitizeDbError('update executive', updateErr);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM executives WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Executive not found.' });
      return;
    }
    const photoUrl = req.file
      ? await storeUploadedFile(req.file, 'executives')
      : String(b.photo_url ?? existing.photo_url);
    if (existing.photo_url && existing.photo_url !== photoUrl) {
      await removeStoredFile(String(existing.photo_url));
    }

    db.prepare(`
      UPDATE executives SET
        full_name = ?, position = ?, tenure_type = ?, session_year = ?, faculty = ?,
        department = ?, level = ?, bio = ?, manifesto_quote = ?, email = ?,
        photo_url = ?, display_order = ?
      WHERE id = ?
    `).run(
      b.full_name ?? existing.full_name,
      b.position ?? existing.position,
      b.tenure_type ?? existing.tenure_type,
      b.session_year ?? existing.session_year,
      b.faculty ?? existing.faculty,
      b.department ?? existing.department,
      b.level ?? existing.level,
      b.bio ?? existing.bio,
      b.manifesto_quote ?? existing.manifesto_quote,
      b.email ?? existing.email,
      photoUrl,
      b.display_order !== undefined ? Number(b.display_order) : Number(existing.display_order),
      id
    );
    res.json(db.prepare('SELECT * FROM executives WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/executives/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('executives').select('photo_url').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Executive not found.' });
        return;
      }
      if (existing.photo_url) await removeStoredFile(String(existing.photo_url));
      const { error } = await sb.from('executives').delete().eq('id', id);
      if (error) throw sanitizeDbError('delete executive', error);
      res.json({ deleted: true });
      return;
    }

    const existing = db.prepare('SELECT photo_url FROM executives WHERE id = ?').get(id) as
      | { photo_url?: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Executive not found.' });
      return;
    }
    if (existing.photo_url) await removeStoredFile(existing.photo_url);
    db.prepare('DELETE FROM executives WHERE id = ?').run(id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Academic Programmes
// ============================================================================
app.get('/api/programmes', async (req, res, next) => {
  try {
    const faculty = req.query.faculty as string | undefined;
    const degree = req.query.degree as string | undefined;
    const search = req.query.q as string | undefined;

    if (isSupabaseConfigured()) {
      let query = getSupabaseAdmin()
        .from('programmes')
        .select('*')
        .eq('is_active', 1)
        .order('faculty', { ascending: true })
        .order('name', { ascending: true });
      if (faculty && faculty !== 'All') query = query.eq('faculty', faculty);
      if (degree && degree !== 'All') query = query.eq('degree_type', degree);
      const { data, error } = await query;
      if (error) throw sanitizeDbError('list programmes', error);
      let rows = data ?? [];
      if (search && search.trim()) {
        const needle = search.trim().toLowerCase();
        rows = rows.filter(
          (p) =>
            String(p.name || '').toLowerCase().includes(needle) ||
            String(p.faculty || '').toLowerCase().includes(needle) ||
            String(p.description || '').toLowerCase().includes(needle)
        );
      }
      res.json(rows);
      return;
    }

    let query = 'SELECT * FROM programmes WHERE is_active = 1';
    const params: string[] = [];
    if (faculty && faculty !== 'All') {
      query += ' AND faculty = ?';
      params.push(faculty);
    }
    if (degree && degree !== 'All') {
      query += ' AND degree_type = ?';
      params.push(degree);
    }
    if (search && search.trim()) {
      query += ' AND (name LIKE ? OR faculty LIKE ? OR description LIKE ?)';
      const like = `%${search.trim()}%`;
      params.push(like, like, like);
    }
    query += ' ORDER BY faculty ASC, name ASC';
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    next(err);
  }
});

app.post('/api/programmes', requireAdmin, async (req, res, next) => {
  try {
    const {
      name,
      faculty,
      degree_type = 'Undergraduate',
      duration = '4 Years',
      accreditation_status = 'NUC Full Accreditation',
      utme_requirements = '',
      description = '',
      career_prospects = '',
    } = req.body ?? {};

    if (!name || !faculty) {
      res.status(400).json({ error: 'Programme name and faculty are required.' });
      return;
    }

    const record = {
      name: String(name).trim(),
      faculty: String(faculty).trim(),
      degree_type: String(degree_type),
      duration: String(duration),
      accreditation_status: String(accreditation_status),
      utme_requirements: String(utme_requirements),
      description: String(description),
      career_prospects: String(career_prospects),
      is_active: 1,
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('programmes')
        .insert(record)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('insert programme', error);
      res.status(201).json(data);
      return;
    }

    const result = db.prepare(`
      INSERT INTO programmes (
        name, faculty, degree_type, duration, accreditation_status,
        utme_requirements, description, career_prospects, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `).run(
      record.name,
      record.faculty,
      record.degree_type,
      record.duration,
      record.accreditation_status,
      record.utme_requirements,
      record.description,
      record.career_prospects
    );
    res.status(201).json(db.prepare('SELECT * FROM programmes WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

app.put('/api/programmes/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const b = req.body ?? {};
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('programmes').select('*').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Programme not found.' });
        return;
      }
      const { data: updated, error } = await sb
        .from('programmes')
        .update({
          name: b.name ?? existing.name,
          faculty: b.faculty ?? existing.faculty,
          degree_type: b.degree_type ?? existing.degree_type,
          duration: b.duration ?? existing.duration,
          accreditation_status: b.accreditation_status ?? existing.accreditation_status,
          utme_requirements: b.utme_requirements ?? existing.utme_requirements,
          description: b.description ?? existing.description,
          career_prospects: b.career_prospects ?? existing.career_prospects,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('update programme', error);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM programmes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Programme not found.' });
      return;
    }
    db.prepare(`
      UPDATE programmes SET
        name = ?, faculty = ?, degree_type = ?, duration = ?, accreditation_status = ?,
        utme_requirements = ?, description = ?, career_prospects = ?
      WHERE id = ?
    `).run(
      b.name ?? existing.name,
      b.faculty ?? existing.faculty,
      b.degree_type ?? existing.degree_type,
      b.duration ?? existing.duration,
      b.accreditation_status ?? existing.accreditation_status,
      b.utme_requirements ?? existing.utme_requirements,
      b.description ?? existing.description,
      b.career_prospects ?? existing.career_prospects,
      id
    );
    res.json(db.prepare('SELECT * FROM programmes WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/programmes/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const { error, count } = await getSupabaseAdmin()
        .from('programmes')
        .delete({ count: 'exact' })
        .eq('id', id);
      if (error) throw sanitizeDbError('delete programme', error);
      if (!count) {
        res.status(404).json({ error: 'Programme not found.' });
        return;
      }
      res.json({ deleted: true });
      return;
    }

    const result = db.prepare('DELETE FROM programmes WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Programme not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Memos & Flyers
// ============================================================================
app.get('/api/memos', async (req, res, next) => {
  try {
    const category = req.query.category as string | undefined;
    if (isSupabaseConfigured()) {
      let query = getSupabaseAdmin()
        .from('memos')
        .select('*')
        .order('is_pinned', { ascending: false })
        .order('published_date', { ascending: false })
        .order('id', { ascending: false });
      if (category && category !== 'All') query = query.eq('category', category);
      const { data, error } = await query;
      if (error) throw sanitizeDbError('list memos', error);
      res.json(data ?? []);
      return;
    }

    let query = 'SELECT * FROM memos WHERE 1=1';
    const params: string[] = [];
    if (category && category !== 'All') {
      query += ' AND category = ?';
      params.push(category);
    }
    query += ' ORDER BY is_pinned DESC, published_date DESC, id DESC';
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    next(err);
  }
});

app.get('/api/memos/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin().from('memos').select('*').eq('id', id).maybeSingle();
      if (error) throw sanitizeDbError('get memo', error);
      if (!data) {
        res.status(404).json({ error: 'Memo not found.' });
        return;
      }
      res.json(data);
      return;
    }

    const row = db.prepare('SELECT * FROM memos WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Memo not found.' });
      return;
    }
    res.json(row);
  } catch (err) {
    next(err);
  }
});

app.post('/api/memos', requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    const {
      title,
      category = 'Official Memo',
      reference_code = '',
      issued_by = 'Office of the General Secretary',
      summary = '',
      is_pinned = '0',
      published_date = new Date().toISOString().slice(0, 10),
    } = req.body ?? {};

    if (!title || !summary) {
      res.status(400).json({ error: 'Memo title and summary are required.' });
      return;
    }

    const rawFileUrl = String(req.body?.file_url || '').trim();
    if (!req.file && rawFileUrl && !isSafeMediaUrl(rawFileUrl)) {
      res.status(400).json({ error: 'Invalid memo file URL.' });
      return;
    }
    const fileUrl = req.file ? await storeUploadedFile(req.file, 'memos') : rawFileUrl;
    const fileName = req.file ? req.file.originalname : String(req.body?.file_name || '').trim();
    const fileType = req.file
      ? detectFileType(req.file.originalname)
      : fileUrl
        ? detectFileType(fileName || fileUrl.split('?')[0])
        : 'none';
    const pinnedFlag = is_pinned === '1' || is_pinned === 'true' || is_pinned === true ? 1 : 0;

    const record = {
      title: String(title).trim(),
      category: String(category),
      reference_code: String(reference_code),
      issued_by: String(issued_by),
      summary: String(summary),
      file_url: fileUrl,
      file_name: fileName,
      file_type: fileType,
      is_pinned: pinnedFlag,
      published_date: String(published_date),
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin().from('memos').insert(record).select('*').single();
      if (error) throw sanitizeDbError('insert memo', error);
      res.status(201).json(data);
      return;
    }

    const result = db.prepare(`
      INSERT INTO memos (
        title, category, reference_code, issued_by, summary,
        file_url, file_name, file_type, is_pinned, published_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.title,
      record.category,
      record.reference_code,
      record.issued_by,
      record.summary,
      record.file_url,
      record.file_name,
      record.file_type,
      record.is_pinned,
      record.published_date
    );
    res.status(201).json(db.prepare('SELECT * FROM memos WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/memos/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const b = req.body ?? {};
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('memos').select('*').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Memo not found.' });
        return;
      }
      const pinnedFlag = b.is_pinned !== undefined ? (b.is_pinned ? 1 : 0) : Number(existing.is_pinned);
      const { data: updated, error } = await sb
        .from('memos')
        .update({
          title: b.title ?? existing.title,
          category: b.category ?? existing.category,
          reference_code: b.reference_code ?? existing.reference_code,
          issued_by: b.issued_by ?? existing.issued_by,
          summary: b.summary ?? existing.summary,
          is_pinned: pinnedFlag,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('update memo', error);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM memos WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Memo not found.' });
      return;
    }
    const pinnedFlag = b.is_pinned !== undefined ? (b.is_pinned ? 1 : 0) : Number(existing.is_pinned);
    db.prepare(`
      UPDATE memos SET
        title = ?, category = ?, reference_code = ?, issued_by = ?, summary = ?, is_pinned = ?
      WHERE id = ?
    `).run(
      b.title ?? existing.title,
      b.category ?? existing.category,
      b.reference_code ?? existing.reference_code,
      b.issued_by ?? existing.issued_by,
      b.summary ?? existing.summary,
      pinnedFlag,
      id
    );
    res.json(db.prepare('SELECT * FROM memos WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.put('/api/memos/:id', requireAdmin, upload.single('file'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid memo ID.' });
      return;
    }
    const b = req.body ?? {};
    const rawFileUrl = b.file_url !== undefined ? String(b.file_url).trim() : undefined;
    if (!req.file && rawFileUrl !== undefined && rawFileUrl !== '' && !isSafeMediaUrl(rawFileUrl)) {
      res.status(400).json({ error: 'Invalid memo file URL.' });
      return;
    }

    const resolveMemoFile = async (existing: Record<string, unknown>) => {
      const oldUrl = String(existing.file_url || '');
      if (req.file) {
        const nextUrl = await storeUploadedFile(req.file, 'memos');
        const nextName = req.file.originalname;
        const nextType = detectFileType(nextName);
        if (oldUrl && oldUrl !== nextUrl) await removeStoredFile(oldUrl);
        return { file_url: nextUrl, file_name: nextName, file_type: nextType };
      }
      if (rawFileUrl !== undefined) {
        if (oldUrl && oldUrl !== rawFileUrl) await removeStoredFile(oldUrl);
        const nextName = b.file_name !== undefined ? String(b.file_name).trim() : String(existing.file_name || '');
        const nextType = rawFileUrl ? detectFileType(nextName || rawFileUrl.split('?')[0]) : 'none';
        return { file_url: rawFileUrl, file_name: nextName, file_type: nextType };
      }
      return {
        file_url: oldUrl,
        file_name: String(existing.file_name || ''),
        file_type: String(existing.file_type || 'none'),
      };
    };

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing, error: readErr } = await sb.from('memos').select('*').eq('id', id).maybeSingle();
      if (readErr) throw sanitizeDbError('read memo', readErr);
      if (!existing) {
        res.status(404).json({ error: 'Memo not found.' });
        return;
      }
      const fileFields = await resolveMemoFile(existing);
      const pinnedFlag =
        b.is_pinned !== undefined
          ? b.is_pinned === '1' || b.is_pinned === 'true' || b.is_pinned === true || b.is_pinned === 1
            ? 1
            : 0
          : Number(existing.is_pinned);
      const { data: updated, error } = await sb
        .from('memos')
        .update({
          title: b.title !== undefined ? String(b.title).trim() : existing.title,
          category: b.category ?? existing.category,
          reference_code: b.reference_code ?? existing.reference_code,
          issued_by: b.issued_by ?? existing.issued_by,
          summary: b.summary ?? existing.summary,
          published_date: b.published_date ?? existing.published_date,
          is_pinned: pinnedFlag,
          ...fileFields,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('update memo', error);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM memos WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Memo not found.' });
      return;
    }
    const fileFields = await resolveMemoFile(existing);
    const pinnedFlag =
      b.is_pinned !== undefined
        ? b.is_pinned === '1' || b.is_pinned === 'true' || b.is_pinned === true || b.is_pinned === 1
          ? 1
          : 0
        : Number(existing.is_pinned);
    db.prepare(`
      UPDATE memos SET
        title = ?, category = ?, reference_code = ?, issued_by = ?, summary = ?,
        published_date = ?, is_pinned = ?, file_url = ?, file_name = ?, file_type = ?
      WHERE id = ?
    `).run(
      String(b.title !== undefined ? b.title : existing.title ?? '').trim(),
      String(b.category ?? existing.category ?? ''),
      String(b.reference_code ?? existing.reference_code ?? ''),
      String(b.issued_by ?? existing.issued_by ?? ''),
      String(b.summary ?? existing.summary ?? ''),
      String(b.published_date ?? existing.published_date ?? ''),
      pinnedFlag,
      fileFields.file_url,
      fileFields.file_name,
      fileFields.file_type,
      id
    );
    res.json(db.prepare('SELECT * FROM memos WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/memos/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('memos').select('file_url').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Memo not found.' });
        return;
      }
      if (existing.file_url) await removeStoredFile(String(existing.file_url));
      const { error } = await sb.from('memos').delete().eq('id', id);
      if (error) throw sanitizeDbError('delete memo', error);
      res.json({ deleted: true });
      return;
    }

    const existing = db.prepare('SELECT file_url FROM memos WHERE id = ?').get(id) as
      | { file_url?: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Memo not found.' });
      return;
    }
    if (existing.file_url) await removeStoredFile(existing.file_url);
    db.prepare('DELETE FROM memos WHERE id = ?').run(id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Events
// ============================================================================
app.get('/api/events', async (req, res, next) => {
  try {
    const category = req.query.category as string | undefined;
    if (isSupabaseConfigured()) {
      let query = getSupabaseAdmin()
        .from('events')
        .select('*')
        .order('is_featured', { ascending: false })
        .order('event_date', { ascending: true })
        .order('id', { ascending: false });
      if (category && category !== 'All') query = query.eq('category', category);
      const { data, error } = await query;
      if (error) throw sanitizeDbError('list events', error);
      res.json(data ?? []);
      return;
    }

    let query = 'SELECT * FROM events WHERE 1=1';
    const params: string[] = [];
    if (category && category !== 'All') {
      query += ' AND category = ?';
      params.push(category);
    }
    query += ' ORDER BY is_featured DESC, event_date ASC, id DESC';
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    next(err);
  }
});

app.get('/api/events/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin().from('events').select('*').eq('id', id).maybeSingle();
      if (error) throw sanitizeDbError('get event', error);
      if (!data) {
        res.status(404).json({ error: 'Event not found.' });
        return;
      }
      res.json(data);
      return;
    }

    const row = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
    if (!row) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json(row);
  } catch (err) {
    next(err);
  }
});

app.post('/api/events', requireAdmin, upload.single('banner'), async (req, res, next) => {
  try {
    const {
      title,
      category = 'RUNSA Week',
      event_date,
      start_time = '10:00 AM',
      end_time = '',
      venue,
      organizer = 'RUNSA Executive Council',
      description,
      is_featured = '0',
    } = req.body ?? {};

    if (!title || !event_date || !venue || !description) {
      res.status(400).json({ error: 'Title, date, venue, and description are required.' });
      return;
    }

    const rawBannerUrl = String(req.body?.banner_url || '').trim();
    if (!req.file && rawBannerUrl && !isSafeMediaUrl(rawBannerUrl)) {
      res.status(400).json({ error: 'Invalid banner URL.' });
      return;
    }
    const bannerUrl = req.file ? await storeUploadedFile(req.file, 'events') : rawBannerUrl;
    const featuredFlag = is_featured === '1' || is_featured === 'true' || is_featured === true ? 1 : 0;

    const record = {
      title: String(title).trim(),
      category: String(category),
      event_date: String(event_date),
      start_time: String(start_time),
      end_time: String(end_time),
      venue: String(venue),
      organizer: String(organizer),
      description: String(description),
      banner_url: bannerUrl,
      is_featured: featuredFlag,
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin().from('events').insert(record).select('*').single();
      if (error) throw sanitizeDbError('insert event', error);
      res.status(201).json(data);
      return;
    }

    const result = db.prepare(`
      INSERT INTO events (
        title, category, event_date, start_time, end_time, venue, organizer,
        description, banner_url, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.title,
      record.category,
      record.event_date,
      record.start_time,
      record.end_time,
      record.venue,
      record.organizer,
      record.description,
      record.banner_url,
      record.is_featured
    );
    res.status(201).json(db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

app.put('/api/events/:id', requireAdmin, upload.single('banner'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid event ID.' });
      return;
    }
    const b = req.body ?? {};
    const rawBannerUrl = b.banner_url !== undefined ? String(b.banner_url).trim() : undefined;
    if (!req.file && rawBannerUrl !== undefined && rawBannerUrl !== '' && !isSafeMediaUrl(rawBannerUrl)) {
      res.status(400).json({ error: 'Invalid banner URL.' });
      return;
    }

    const resolveBanner = async (existing: Record<string, unknown>) => {
      const oldUrl = String(existing.banner_url || '');
      if (req.file) {
        const nextUrl = await storeUploadedFile(req.file, 'events');
        if (oldUrl && oldUrl !== nextUrl) await removeStoredFile(oldUrl);
        return nextUrl;
      }
      if (rawBannerUrl !== undefined) {
        if (oldUrl && oldUrl !== rawBannerUrl) await removeStoredFile(oldUrl);
        return rawBannerUrl;
      }
      return oldUrl;
    };

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing, error: readErr } = await sb.from('events').select('*').eq('id', id).maybeSingle();
      if (readErr) throw sanitizeDbError('read event', readErr);
      if (!existing) {
        res.status(404).json({ error: 'Event not found.' });
        return;
      }
      const bannerUrl = await resolveBanner(existing);
      const featuredFlag =
        b.is_featured !== undefined
          ? b.is_featured === '1' || b.is_featured === 'true' || b.is_featured === true || b.is_featured === 1
            ? 1
            : 0
          : Number(existing.is_featured);
      const { data: updated, error } = await sb
        .from('events')
        .update({
          title: b.title !== undefined ? String(b.title).trim() : existing.title,
          category: b.category ?? existing.category,
          event_date: b.event_date ?? existing.event_date,
          start_time: b.start_time ?? existing.start_time,
          end_time: b.end_time ?? existing.end_time,
          venue: b.venue ?? existing.venue,
          organizer: b.organizer ?? existing.organizer,
          description: b.description ?? existing.description,
          banner_url: bannerUrl,
          is_featured: featuredFlag,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('update event', error);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const bannerUrl = await resolveBanner(existing);
    const featuredFlag =
      b.is_featured !== undefined
        ? b.is_featured === '1' || b.is_featured === 'true' || b.is_featured === true || b.is_featured === 1
          ? 1
          : 0
        : Number(existing.is_featured);
    db.prepare(`
      UPDATE events SET
        title = ?, category = ?, event_date = ?, start_time = ?, end_time = ?,
        venue = ?, organizer = ?, description = ?, banner_url = ?, is_featured = ?
      WHERE id = ?
    `).run(
      String(b.title !== undefined ? b.title : existing.title ?? '').trim(),
      String(b.category ?? existing.category ?? ''),
      String(b.event_date ?? existing.event_date ?? ''),
      String(b.start_time ?? existing.start_time ?? ''),
      String(b.end_time ?? existing.end_time ?? ''),
      String(b.venue ?? existing.venue ?? ''),
      String(b.organizer ?? existing.organizer ?? ''),
      String(b.description ?? existing.description ?? ''),
      bannerUrl,
      featuredFlag,
      id
    );
    res.json(db.prepare('SELECT * FROM events WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.post('/api/events/:id/rsvp', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: rpcData, error: rpcErr } = await sb.rpc('increment_event_rsvp', {
        target_event_id: id,
      });
      if (!rpcErr && rpcData) {
        res.json(rpcData);
        return;
      }
      // Fallback if RPC isn't installed yet in Supabase
      const { data: existing } = await sb.from('events').select('rsvp_count').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Event not found.' });
        return;
      }
      const { data: updated, error } = await sb
        .from('events')
        .update({ rsvp_count: Number(existing.rsvp_count || 0) + 1 })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('rsvp event', error);
      res.json(updated);
      return;
    }

    const result = db.prepare('UPDATE events SET rsvp_count = rsvp_count + 1 WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    res.json(db.prepare('SELECT * FROM events WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.get('/api/events/:id/ics', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    let ev: Record<string, unknown> | null = null;
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin().from('events').select('*').eq('id', id).maybeSingle();
      if (error) throw sanitizeDbError('get event ics', error);
      ev = data;
    } else {
      ev = (db.prepare('SELECT * FROM events WHERE id = ?').get(id) as Record<string, unknown>) || null;
    }

    if (!ev) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const dateCompact = String(ev.event_date || '').replace(/[^0-9]/g, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//RUNSA//Redeemers University Ede//EN',
      'BEGIN:VEVENT',
      `UID:runsa-event-${id}@run.edu.ng`,
      `DTSTART;VALUE=DATE:${dateCompact}`,
      `SUMMARY:${sanitizeIcsValue(ev.title)}`,
      `LOCATION:${sanitizeIcsValue(ev.venue)}\\, Redeemer's University\\, Ede`,
      `DESCRIPTION:${sanitizeIcsValue(ev.description)} (${sanitizeIcsValue(ev.start_time)})`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="runsa-event-${id}.ics"`);
    res.send(ics);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/events/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('events').select('banner_url').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Event not found.' });
        return;
      }
      if (existing.banner_url) await removeStoredFile(String(existing.banner_url));
      const { error } = await sb.from('events').delete().eq('id', id);
      if (error) throw sanitizeDbError('delete event', error);
      res.json({ deleted: true });
      return;
    }

    const existing = db.prepare('SELECT banner_url FROM events WHERE id = ?').get(id) as
      | { banner_url?: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    if (existing.banner_url) await removeStoredFile(existing.banner_url);
    db.prepare('DELETE FROM events WHERE id = ?').run(id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Complaints (Public submit & non-PII tracking; Admin full list & management)
// ============================================================================
app.post('/api/complaints', uploadComplaint.single('attachment'), async (req, res, next) => {
  try {
    const {
      student_name = '',
      matric_number = '',
      student_email = '',
      faculty = '',
      is_anonymous = '0',
      category,
      priority = 'Medium',
      subject,
      description,
      location = '',
    } = req.body ?? {};

    if (!category || !subject || !description) {
      res.status(400).json({ error: 'Category, subject, and description are required.' });
      return;
    }

    const anon = is_anonymous === '1' || is_anonymous === 'true' || is_anonymous === true ? 1 : 0;
    const trackingCode = `RUNSA26${crypto.randomInt(1200, 9999)}`;
    const attachmentUrl = req.file ? await storeUploadedFile(req.file, 'complaints') : '';

    const record = {
      tracking_code: trackingCode,
      student_name: anon ? 'Anonymous' : String(student_name || 'Student'),
      matric_number: anon ? '' : String(matric_number),
      student_email: anon ? '' : String(student_email),
      faculty: String(faculty),
      is_anonymous: anon,
      category: String(category),
      priority: String(priority),
      subject: String(subject).trim(),
      description: String(description).trim(),
      location: String(location),
      attachment_url: attachmentUrl,
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('complaints')
        .insert(record)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('insert complaint', error);
      res.status(201).json(data);
      return;
    }

    const result = db.prepare(`
      INSERT INTO complaints (
        tracking_code, student_name, matric_number, student_email, faculty,
        is_anonymous, category, priority, subject, description, location, attachment_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.tracking_code,
      record.student_name,
      record.matric_number,
      record.student_email,
      record.faculty,
      record.is_anonymous,
      record.category,
      record.priority,
      record.subject,
      record.description,
      record.location,
      record.attachment_url
    );
    res.status(201).json(db.prepare('SELECT * FROM complaints WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

// Public read & admin update for the official Google Form complaints link
app.get('/api/complaints/form-url', async (_req, res, next) => {
  try {
    res.json(await readComplaintFormConfig());
  } catch (err) {
    next(err);
  }
});

app.put('/api/complaints/form-url', requireAdmin, async (req, res, next) => {
  try {
    const rawUrl = String(req.body?.url ?? '').trim();
    const parsed = parseGoogleFormUrl(rawUrl);
    if (!parsed.valid) {
      res.status(400).json({
        error: 'Please enter a valid Google Form HTTPS link (docs.google.com/forms/... or forms.gle/...).',
      });
      return;
    }

    if (isSupabaseConfigured()) {
      const { error } = await getSupabaseAdmin()
        .from('app_settings')
        .upsert(
          { key: COMPLAINT_FORM_SETTING_KEY, value: parsed.url },
          { onConflict: 'key' }
        );
      if (error) {
        res.status(400).json({
          error:
            'To save the Google Form link from the Admin Console, run the app_settings table SQL from supabase/schema.sql once in Supabase — or set COMPLAINT_GOOGLE_FORM_URL in your server environment settings.',
        });
        return;
      }
      res.json({
        url: parsed.url,
        embedUrl: parsed.embedUrl,
        configured: Boolean(parsed.url),
        storage: 'database',
      });
      return;
    }

    setLocalSetting(COMPLAINT_FORM_SETTING_KEY, parsed.url);
    res.json({
      url: parsed.url,
      embedUrl: parsed.embedUrl,
      configured: Boolean(parsed.url),
      storage: 'database',
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/complaints/track/:code', async (req, res, next) => {
  try {
    const code = req.params.code.trim().toUpperCase().replace(/-/g, '');
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('complaints')
        .select('tracking_code, category, priority, subject, description, location, status, admin_response, responded_at, created_at')
        .eq('tracking_code', code)
        .maybeSingle();
      if (error) throw sanitizeDbError('track complaint', error);
      if (!data) {
        res.status(404).json({ error: 'No complaint found with that tracking code.' });
        return;
      }
      res.json(data);
      return;
    }

    const row = db
      .prepare(
        `SELECT tracking_code, category, priority, subject, description, location, status, admin_response, responded_at, created_at
         FROM complaints WHERE REPLACE(UPPER(tracking_code), '-', '') = ?`
      )
      .get(code);
    if (!row) {
      res.status(404).json({ error: 'No complaint found with that tracking code.' });
      return;
    }
    res.json(row);
  } catch (err) {
    next(err);
  }
});

app.get('/api/complaints', requireAdmin, async (req, res, next) => {
  try {
    const status = req.query.status as string | undefined;
    if (isSupabaseConfigured()) {
      let query = getSupabaseAdmin().from('complaints').select('*').order('id', { ascending: false });
      if (status && status !== 'All') query = query.eq('status', status);
      const { data, error } = await query;
      if (error) throw sanitizeDbError('list complaints', error);
      res.json(data ?? []);
      return;
    }

    let query = 'SELECT * FROM complaints WHERE 1=1';
    const params: string[] = [];
    if (status && status !== 'All') {
      query += ' AND status = ?';
      params.push(status);
    }
    query += ' ORDER BY id DESC';
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/complaints/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { status, admin_response } = req.body ?? {};
    const validStatuses = new Set(['Pending', 'In Review', 'Resolved', 'Closed']);
    if (status !== undefined && !validStatuses.has(String(status))) {
      res.status(400).json({ error: 'Invalid complaint status.' });
      return;
    }

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('complaints').select('*').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }
      const nextStatus = status ?? existing.status;
      const nextResponse = admin_response ?? existing.admin_response;
      const respondedAt = String(nextResponse || '').trim()
        ? new Date().toISOString()
        : existing.responded_at;

      const { data: updated, error } = await sb
        .from('complaints')
        .update({ status: nextStatus, admin_response: nextResponse, responded_at: respondedAt })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('update complaint', error);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id) as Record<string, unknown> | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    const nextStatus = status ?? existing.status;
    const nextResponse = admin_response ?? existing.admin_response;
    db.prepare(`
      UPDATE complaints SET
        status = ?,
        admin_response = ?,
        responded_at = CASE WHEN ? != '' THEN datetime('now') ELSE responded_at END
      WHERE id = ?
    `).run(nextStatus, nextResponse, String(nextResponse || ''), id);
    res.json(db.prepare('SELECT * FROM complaints WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/complaints/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('complaints').select('attachment_url').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Complaint not found.' });
        return;
      }
      if (existing.attachment_url) await removeStoredFile(String(existing.attachment_url));
      const { error } = await sb.from('complaints').delete().eq('id', id);
      if (error) throw sanitizeDbError('delete complaint', error);
      res.json({ deleted: true });
      return;
    }

    const existing = db.prepare('SELECT attachment_url FROM complaints WHERE id = ?').get(id) as
      | { attachment_url?: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }
    if (existing.attachment_url) await removeStoredFile(existing.attachment_url);
    db.prepare('DELETE FROM complaints WHERE id = ?').run(id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Campus Landmarks
// ============================================================================
app.get('/api/landmarks', async (_req, res, next) => {
  try {
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('campus_landmarks')
        .select('*')
        .order('category', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw sanitizeDbError('list landmarks', error);
      res.json(data ?? []);
      return;
    }
    res.json(db.prepare('SELECT * FROM campus_landmarks ORDER BY category ASC, name ASC').all());
  } catch (err) {
    next(err);
  }
});

app.post('/api/landmarks', requireAdmin, async (req, res, next) => {
  try {
    const { name, category = 'Landmark', latitude, longitude, description, hours = '' } = req.body ?? {};
    if (!name || latitude === undefined || longitude === undefined || !description) {
      res.status(400).json({ error: 'Name, latitude, longitude, and description are required.' });
      return;
    }
    const record = {
      name: String(name).trim(),
      category: String(category),
      latitude: Number(latitude),
      longitude: Number(longitude),
      description: String(description),
      hours: String(hours),
    };
    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('campus_landmarks')
        .insert(record)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('insert landmark', error);
      res.status(201).json(data);
      return;
    }
    const result = db.prepare(`
      INSERT INTO campus_landmarks (name, category, latitude, longitude, description, hours)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(record.name, record.category, record.latitude, record.longitude, record.description, record.hours);
    res.status(201).json(db.prepare('SELECT * FROM campus_landmarks WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

app.put('/api/landmarks/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid landmark ID.' });
      return;
    }
    const b = req.body ?? {};
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing, error: readErr } = await sb
        .from('campus_landmarks')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (readErr) throw sanitizeDbError('read landmark', readErr);
      if (!existing) {
        res.status(404).json({ error: 'Landmark not found.' });
        return;
      }
      const { data: updated, error } = await sb
        .from('campus_landmarks')
        .update({
          name: b.name !== undefined ? String(b.name).trim() : existing.name,
          category: b.category ?? existing.category,
          latitude: b.latitude !== undefined ? Number(b.latitude) : Number(existing.latitude),
          longitude: b.longitude !== undefined ? Number(b.longitude) : Number(existing.longitude),
          description: b.description ?? existing.description,
          hours: b.hours ?? existing.hours,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('update landmark', error);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM campus_landmarks WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Landmark not found.' });
      return;
    }
    db.prepare(`
      UPDATE campus_landmarks SET
        name = ?, category = ?, latitude = ?, longitude = ?, description = ?, hours = ?
      WHERE id = ?
    `).run(
      String(b.name !== undefined ? b.name : existing.name ?? '').trim(),
      String(b.category ?? existing.category ?? ''),
      b.latitude !== undefined ? Number(b.latitude) : Number(existing.latitude),
      b.longitude !== undefined ? Number(b.longitude) : Number(existing.longitude),
      String(b.description ?? existing.description ?? ''),
      String(b.hours ?? existing.hours ?? ''),
      id
    );
    res.json(db.prepare('SELECT * FROM campus_landmarks WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/landmarks/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const { error, count } = await getSupabaseAdmin()
        .from('campus_landmarks')
        .delete({ count: 'exact' })
        .eq('id', id);
      if (error) throw sanitizeDbError('delete landmark', error);
      if (!count) {
        res.status(404).json({ error: 'Landmark not found.' });
        return;
      }
      res.json({ deleted: true });
      return;
    }

    const result = db.prepare('DELETE FROM campus_landmarks WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Landmark not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Campus Gallery
// ============================================================================
app.get('/api/gallery', async (req, res, next) => {
  try {
    const category = req.query.category as string | undefined;
    if (isSupabaseConfigured()) {
      let query = getSupabaseAdmin()
        .from('gallery_items')
        .select('*')
        .order('is_featured', { ascending: false })
        .order('event_date', { ascending: false })
        .order('id', { ascending: false });
      if (category && category !== 'All') query = query.eq('category', category);
      const { data, error } = await query;
      if (error) throw sanitizeDbError('list gallery', error);
      res.json(data ?? []);
      return;
    }

    let query = 'SELECT * FROM gallery_items WHERE 1=1';
    const params: string[] = [];
    if (category && category !== 'All') {
      query += ' AND category = ?';
      params.push(category);
    }
    query += ' ORDER BY is_featured DESC, event_date DESC, id DESC';
    res.json(db.prepare(query).all(...params));
  } catch (err) {
    next(err);
  }
});

app.post('/api/gallery', requireAdmin, upload.single('image'), async (req, res, next) => {
  try {
    const {
      title,
      category = 'Campus Life',
      caption = '',
      event_date = new Date().toISOString().slice(0, 10),
      photographer = 'RUNSA Media',
      is_featured = '0',
    } = req.body ?? {};

    const rawUrl = String(req.body?.image_url || '');
    if (!req.file && rawUrl && !isSafeMediaUrl(rawUrl)) {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }

    const cleanCategory = String(category).trim().replace(/\s+/g, ' ') || 'Campus Life';
    const imageUrl = req.file ? await storeUploadedFile(req.file, 'gallery') : rawUrl;
    if (!imageUrl) {
      res.status(400).json({ error: 'An image upload is required.' });
      return;
    }

    const featuredFlag = is_featured === '1' || is_featured === 'true' || is_featured === true ? 1 : 0;
    const record = {
      title: String(title ?? '').trim() || cleanCategory,
      category: cleanCategory,
      caption: String(caption),
      event_date: String(event_date),
      photographer: String(photographer),
      image_url: imageUrl,
      is_featured: featuredFlag,
    };

    if (isSupabaseConfigured()) {
      const { data, error } = await getSupabaseAdmin()
        .from('gallery_items')
        .insert(record)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('insert gallery', error);
      res.status(201).json(data);
      return;
    }

    const result = db.prepare(`
      INSERT INTO gallery_items (
        title, category, caption, event_date, photographer, image_url, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      record.title,
      record.category,
      record.caption,
      record.event_date,
      record.photographer,
      record.image_url,
      record.is_featured
    );
    res.status(201).json(db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(result.lastInsertRowid));
  } catch (err) {
    next(err);
  }
});

app.put('/api/gallery/:id', requireAdmin, upload.single('image'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: 'Invalid gallery item ID.' });
      return;
    }
    const b = req.body ?? {};
    const rawImageUrl = b.image_url !== undefined ? String(b.image_url).trim() : undefined;
    if (!req.file && rawImageUrl !== undefined && rawImageUrl !== '' && !isSafeMediaUrl(rawImageUrl)) {
      res.status(400).json({ error: 'Invalid image URL.' });
      return;
    }

    const resolveImage = async (existing: Record<string, unknown>) => {
      const oldUrl = String(existing.image_url || '');
      if (req.file) {
        const nextUrl = await storeUploadedFile(req.file, 'gallery');
        if (oldUrl && oldUrl !== nextUrl) await removeStoredFile(oldUrl);
        return nextUrl;
      }
      if (rawImageUrl !== undefined && rawImageUrl !== '') {
        if (oldUrl && oldUrl !== rawImageUrl) await removeStoredFile(oldUrl);
        return rawImageUrl;
      }
      return oldUrl;
    };

    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing, error: readErr } = await sb
        .from('gallery_items')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (readErr) throw sanitizeDbError('read gallery item', readErr);
      if (!existing) {
        res.status(404).json({ error: 'Gallery item not found.' });
        return;
      }
      const imageUrl = await resolveImage(existing);
      const featuredFlag =
        b.is_featured !== undefined
          ? b.is_featured === '1' || b.is_featured === 'true' || b.is_featured === true || b.is_featured === 1
            ? 1
            : 0
          : Number(existing.is_featured);
      const { data: updated, error } = await sb
        .from('gallery_items')
        .update({
          title: b.title !== undefined ? String(b.title).trim() : existing.title,
          category:
            b.category !== undefined
              ? String(b.category).trim().replace(/\s+/g, ' ') || String(existing.category)
              : existing.category,
          caption: b.caption ?? existing.caption,
          event_date: b.event_date ?? existing.event_date,
          photographer: b.photographer ?? existing.photographer,
          image_url: imageUrl,
          is_featured: featuredFlag,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw sanitizeDbError('update gallery item', error);
      res.json(updated);
      return;
    }

    const existing = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Gallery item not found.' });
      return;
    }
    const imageUrl = await resolveImage(existing);
    const featuredFlag =
      b.is_featured !== undefined
        ? b.is_featured === '1' || b.is_featured === 'true' || b.is_featured === true || b.is_featured === 1
          ? 1
          : 0
        : Number(existing.is_featured);
    db.prepare(`
      UPDATE gallery_items SET
        title = ?, category = ?, caption = ?, event_date = ?, photographer = ?, image_url = ?, is_featured = ?
      WHERE id = ?
    `).run(
      String(b.title !== undefined ? b.title : existing.title ?? '').trim(),
      String(
        b.category !== undefined
          ? String(b.category).trim().replace(/\s+/g, ' ') || existing.category || 'Campus Life'
          : existing.category ?? 'Campus Life'
      ),
      String(b.caption ?? existing.caption ?? ''),
      String(b.event_date ?? existing.event_date ?? ''),
      String(b.photographer ?? existing.photographer ?? ''),
      imageUrl,
      featuredFlag,
      id
    );
    res.json(db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(id));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/gallery/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const { data: existing } = await sb.from('gallery_items').select('image_url').eq('id', id).maybeSingle();
      if (!existing) {
        res.status(404).json({ error: 'Gallery item not found.' });
        return;
      }
      if (existing.image_url) await removeStoredFile(String(existing.image_url));
      const { error } = await sb.from('gallery_items').delete().eq('id', id);
      if (error) throw sanitizeDbError('delete gallery', error);
      res.json({ deleted: true });
      return;
    }

    const existing = db.prepare('SELECT image_url FROM gallery_items WHERE id = ?').get(id) as
      | { image_url?: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Gallery item not found.' });
      return;
    }
    if (existing.image_url) await removeStoredFile(existing.image_url);
    db.prepare('DELETE FROM gallery_items WHERE id = ?').run(id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

// ============================================================================
// Admin Overview Metrics
// ============================================================================
app.get('/api/admin/stats', requireAdmin, async (_req, res, next) => {
  try {
    if (isSupabaseConfigured()) {
      const sb = getSupabaseAdmin();
      const [
        executives,
        programmes,
        memos,
        events,
        openComplaints,
        totalComplaints,
        landmarks,
        gallery,
      ] = await Promise.all([
        sb.from('executives').select('id', { count: 'exact', head: true }),
        sb.from('programmes').select('id', { count: 'exact', head: true }),
        sb.from('memos').select('id', { count: 'exact', head: true }),
        sb.from('events').select('id', { count: 'exact', head: true }),
        sb.from('complaints').select('id', { count: 'exact', head: true }).in('status', ['Pending', 'In Review']),
        sb.from('complaints').select('id', { count: 'exact', head: true }),
        sb.from('campus_landmarks').select('id', { count: 'exact', head: true }),
        sb.from('gallery_items').select('id', { count: 'exact', head: true }),
      ]);
      res.json({
        executives: executives.count ?? 0,
        programmes: programmes.count ?? 0,
        memos: memos.count ?? 0,
        events: events.count ?? 0,
        openComplaints: openComplaints.count ?? 0,
        totalComplaints: totalComplaints.count ?? 0,
        landmarks: landmarks.count ?? 0,
        gallery: gallery.count ?? 0,
      });
      return;
    }

    const executives = (db.prepare('SELECT COUNT(*) as c FROM executives').get() as { c: number }).c;
    const programmes = (db.prepare('SELECT COUNT(*) as c FROM programmes').get() as { c: number }).c;
    const memos = (db.prepare('SELECT COUNT(*) as c FROM memos').get() as { c: number }).c;
    const events = (db.prepare('SELECT COUNT(*) as c FROM events').get() as { c: number }).c;
    const openComplaints = (
      db.prepare("SELECT COUNT(*) as c FROM complaints WHERE status IN ('Pending', 'In Review')").get() as { c: number }
    ).c;
    const totalComplaints = (db.prepare('SELECT COUNT(*) as c FROM complaints').get() as { c: number }).c;
    const landmarks = (db.prepare('SELECT COUNT(*) as c FROM campus_landmarks').get() as { c: number }).c;
    const gallery = (db.prepare('SELECT COUNT(*) as c FROM gallery_items').get() as { c: number }).c;

    res.json({
      executives,
      programmes,
      memos,
      events,
      openComplaints,
      totalComplaints,
      landmarks,
      gallery,
    });
  } catch (err) {
    next(err);
  }
});

// Always return JSON for unmatched /api/* routes instead of Express HTML 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Serve built Vite frontend in standalone production (Vercel serves dist/ via CDN)
const DIST_DIR = path.resolve(process.cwd(), 'dist');
if (!process.env.VERCEL && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      next();
      return;
    }
    res.sendFile('index.html', { root: DIST_DIR });
  });
}

// Error handler for Multer & API
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ error: 'File is too large. Maximum allowed size is 10 MB.' });
      return;
    }
    res.status(400).json({ error: err.message || 'Invalid file upload.' });
    return;
  }
  const message = err.message || 'Request failed.';
  const status = message.startsWith('A database error') ? 500 : 400;
  res.status(status).json({ error: message });
});

export default app;

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    const mode = isSupabaseConfigured()
      ? 'Supabase'
      : 'Local SQLite fallback (set SUPABASE_* env vars to enable Supabase)';
    console.log(`RUNSA Portal API running on http://0.0.0.0:${PORT} [${mode}]`);
  });
}
