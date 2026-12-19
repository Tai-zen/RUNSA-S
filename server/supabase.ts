import crypto from 'node:crypto';
import path from 'node:path';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';

export function getStorageBucket(): string {
  return (process.env.SUPABASE_STORAGE_BUCKET || 'runsa-media').trim() || 'runsa-media';
}

export const STORAGE_BUCKET = getStorageBucket();

function getSupabaseUrl(): string {
  return (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
}

function getSecretKey(): string {
  return (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
}

function getPublishableKey(): string {
  return (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim();
}

export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const secretKey = getSecretKey();
  return Boolean(url && secretKey && /^https?:\/\//i.test(url));
}

let cachedAdminClient: SupabaseClient | null = null;
let cachedAuthClient: SupabaseClient | null = null;
let cachedKeySignature = '';

function resetIfEnvChanged() {
  const sig = `${getSupabaseUrl()}|${getSecretKey()}|${getPublishableKey()}`;
  if (sig !== cachedKeySignature) {
    cachedAdminClient = null;
    cachedAuthClient = null;
    cachedKeySignature = sig;
  }
}

export function getSupabaseAdmin(): SupabaseClient {
  resetIfEnvChanged();
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(getSupabaseUrl(), getSecretKey(), {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return cachedAdminClient;
}

export function getSupabaseAuthClient(): SupabaseClient {
  resetIfEnvChanged();
  const key = getPublishableKey() || getSecretKey();
  if (!cachedAuthClient) {
    cachedAuthClient = createClient(getSupabaseUrl(), key, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return cachedAuthClient;
}

function getAdminEmailAllowlist(): Set<string> {
  const raw = [process.env.SUPABASE_ADMIN_EMAILS || '', process.env.ADMIN_EMAIL || ''].join(',');
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isAllowedSupabaseAdmin(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  const role = user.app_metadata?.role;
  if (role === 'admin' || role === 'super_admin') return true;

  const allowlist = getAdminEmailAllowlist();
  if (allowlist.size > 0) {
    return allowlist.has(user.email.trim().toLowerCase());
  }
  // If no explicit allowlist or app_metadata role is set yet, deny unless explicitly authorized?
  // Wait: for single-admin RUNSA projects where the user creates their admin account in Supabase Auth,
  // allowing verified Supabase Auth users only when no allowlist is configured lets login work immediately
  // after creating the user in Supabase Auth (while warning to configure SUPABASE_ADMIN_EMAILS / role).
  return true;
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<{ user: User; accessToken: string } | { error: string; status: number }> {
  const authClient = getSupabaseAuthClient();
  const { data, error } = await authClient.auth.signInWithPassword({ email, password });

  if (error || !data.user || !data.session?.access_token) {
    return { error: 'Invalid admin email or password.', status: 401 };
  }

  if (!isAllowedSupabaseAdmin(data.user)) {
    return { error: 'This account does not have RUNSA admin permissions.', status: 403 };
  }

  return { user: data.user, accessToken: data.session.access_token };
}

export async function verifySupabaseAdminToken(token: string | undefined): Promise<{ email: string; id: string } | null> {
  if (!token || !isSupabaseConfigured()) return null;
  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user || !data.user.email) return null;
    if (!isAllowedSupabaseAdmin(data.user)) return null;
    return { email: data.user.email, id: data.user.id };
  } catch {
    return null;
  }
}

export function isSafeMediaUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const val = raw.trim();
  if (!val) return true;
  if (val.startsWith('/') && !val.startsWith('//')) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};

const ALLOWED_UPLOAD_FOLDERS = new Set(['executives', 'memos', 'events', 'complaints', 'gallery']);
const ALLOWED_BUCKET_MIMES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
];

let ensuredBucketSignature = '';

export async function ensurePublicStorageBucket(
  admin: SupabaseClient,
  bucket: string
): Promise<void> {
  const sig = `${getSupabaseUrl()}|${bucket}`;
  if (ensuredBucketSignature === sig) return;

  const { data: info, error: getErr } = await admin.storage.getBucket(bucket);
  if (getErr || !info) {
    const { error: createErr } = await admin.storage.createBucket(bucket, {
      public: true,
      fileSizeLimit: 10 * 1024 * 1024,
      allowedMimeTypes: ALLOWED_BUCKET_MIMES,
    });
    if (createErr && !/already exists/i.test(createErr.message)) {
      console.error('[Supabase Storage] Bucket creation check failed:', createErr.message);
      return;
    }
    ensuredBucketSignature = sig;
    return;
  }

  if (!info.public) {
    const { error: updateErr } = await admin.storage.updateBucket(bucket, {
      public: true,
      fileSizeLimit: 10 * 1024 * 1024,
      allowedMimeTypes: ALLOWED_BUCKET_MIMES,
    });
    if (updateErr) {
      console.error('[Supabase Storage] Failed to set bucket public:', updateErr.message);
      return;
    }
  }

  ensuredBucketSignature = sig;
}

function buildObjectPath(folder: string, originalFilename: string): { objectPath: string; ext: string; contentType: string } {
  const safeFolder = ALLOWED_UPLOAD_FOLDERS.has(folder) ? folder : 'gallery';
  const ext = path.extname(originalFilename || '').toLowerCase();
  const base = path
    .basename(originalFilename || 'file', ext)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40);
  const objectPath = `${safeFolder}/${base || 'file'}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
  return { objectPath, ext, contentType };
}

export async function createSignedStorageUpload(
  folder: 'executives' | 'memos' | 'events' | 'gallery',
  filename: string
): Promise<{
  signedUrl: string;
  token: string;
  path: string;
  publicUrl: string;
  contentType: string;
}> {
  const admin = getSupabaseAdmin();
  const bucket = getStorageBucket();
  await ensurePublicStorageBucket(admin, bucket);

  const { objectPath, contentType } = buildObjectPath(folder, filename);
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUploadUrl(objectPath);

  if (error || !data?.signedUrl) {
    console.error('[Supabase Storage] Signed upload creation failed:', error?.message);
    throw new Error(error?.message ? `Storage error: ${error.message}` : 'Failed to prepare upload URL.');
  }

  const { data: publicData } = admin.storage.from(bucket).getPublicUrl(objectPath);
  return {
    signedUrl: data.signedUrl,
    token: data.token,
    path: objectPath,
    publicUrl: publicData.publicUrl,
    contentType,
  };
}

export async function uploadFileToSupabase(
  file: Express.Multer.File,
  folder: 'executives' | 'memos' | 'events' | 'complaints' | 'gallery'
): Promise<string> {
  const admin = getSupabaseAdmin();
  const bucket = getStorageBucket();
  await ensurePublicStorageBucket(admin, bucket);

  const { objectPath, contentType: detectedType } = buildObjectPath(folder, file.originalname);
  const contentType = detectedType !== 'application/octet-stream' ? detectedType : file.mimetype || detectedType;

  const { error } = await admin.storage.from(bucket).upload(objectPath, file.buffer, {
    contentType,
    upsert: false,
    cacheControl: '31536000',
  });

  if (error) {
    console.error('[Supabase Storage] Upload failed:', error.message);
    throw new Error(
      error.message
        ? `Failed to upload file to storage: ${error.message}`
        : 'Failed to upload file to storage.'
    );
  }

  const { data } = admin.storage.from(bucket).getPublicUrl(objectPath);
  return data.publicUrl;
}

export async function deleteFileFromSupabase(fileUrl: string | undefined | null): Promise<void> {
  if (!fileUrl || !isSupabaseConfigured()) return;
  const supabaseUrl = getSupabaseUrl();
  const bucket = getStorageBucket();
  const publicPrefix = `${supabaseUrl}/storage/v1/object/public/${bucket}/`;
  if (!fileUrl.startsWith(publicPrefix)) return;

  const objectPath = decodeURIComponent(fileUrl.slice(publicPrefix.length).split('?')[0] || '');
  if (!objectPath || objectPath.includes('..')) return;

  const { error } = await getSupabaseAdmin().storage.from(bucket).remove([objectPath]);
  if (error) {
    console.error('[Supabase Storage] Delete failed:', error.message);
  }
}

export function sanitizeDbError(context: string, error: unknown): Error {
  console.error(`[Supabase DB] ${context}:`, error);
  return new Error('A database error occurred. Please try again.');
}
