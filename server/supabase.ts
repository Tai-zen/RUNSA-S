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

export type AdminRole = 'super_admin' | 'admin';

export interface AdminDirectoryEntry {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
  notify_complaints: boolean;
  created_at: string;
  last_sign_in_at: string;
  is_primary: boolean;
  is_current: boolean;
}

function getOrderedAdminEmails(): string[] {
  const raw = [process.env.SUPABASE_ADMIN_EMAILS || '', process.env.ADMIN_EMAIL || ''].join(',');
  const seen = new Set<string>();
  const list: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    list.push(clean);
  }
  return list;
}

function getAdminEmailAllowlist(): Set<string> {
  return new Set(getOrderedAdminEmails());
}

export function getPrimaryConfiguredAdminEmail(): string | null {
  const ordered = getOrderedAdminEmails();
  return ordered[0] || null;
}

export function isAllowedSupabaseAdmin(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  const role = user.app_metadata?.role;
  if (role === 'revoked') return false;
  if (role === 'admin' || role === 'super_admin') return true;

  const allowlist = getAdminEmailAllowlist();
  if (allowlist.size > 0) {
    return allowlist.has(user.email.trim().toLowerCase());
  }
  return true;
}

async function resolveSupabaseUserRole(
  user: User,
  allUsers?: User[]
): Promise<{ role: AdminRole; isPrimary: boolean }> {
  const emailLower = (user.email || '').trim().toLowerCase();
  const primaryConfigured = getPrimaryConfiguredAdminEmail();

  if (primaryConfigured && emailLower === primaryConfigured) {
    return { role: 'super_admin', isPrimary: true };
  }

  const metaRole = user.app_metadata?.role;
  if (metaRole === 'super_admin') {
    return { role: 'super_admin', isPrimary: !primaryConfigured };
  }

  if (metaRole === 'admin') {
    return { role: 'admin', isPrimary: false };
  }

  // When neither allowlist nor explicit super_admin role is set yet,
  // treat the earliest created allowed user as the main admin.
  if (!primaryConfigured && allUsers && allUsers.length > 0) {
    const eligible = allUsers
      .filter((u) => isAllowedSupabaseAdmin(u))
      .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
    const hasExplicitSuper = eligible.some((u) => u.app_metadata?.role === 'super_admin');
    if (!hasExplicitSuper && eligible[0]?.id === user.id) {
      return { role: 'super_admin', isPrimary: true };
    }
  }

  return { role: 'admin', isPrimary: false };
}

async function fetchAllSupabaseUsers(): Promise<User[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) {
    console.error('[Supabase Auth] listUsers failed:', error.message);
    return [];
  }
  return data?.users ?? [];
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<
  | { user: User; accessToken: string; role: AdminRole; isMainAdmin: boolean }
  | { error: string; status: number }
> {
  const authClient = getSupabaseAuthClient();
  const { data, error } = await authClient.auth.signInWithPassword({ email, password });

  if (error || !data.user || !data.session?.access_token) {
    return { error: 'Invalid admin email or password.', status: 401 };
  }

  if (!isAllowedSupabaseAdmin(data.user)) {
    return { error: 'This account does not have RUNSA admin permissions.', status: 403 };
  }

  const allUsers = getPrimaryConfiguredAdminEmail() ? undefined : await fetchAllSupabaseUsers();
  const { role } = await resolveSupabaseUserRole(data.user, allUsers);

  return {
    user: data.user,
    accessToken: data.session.access_token,
    role,
    isMainAdmin: role === 'super_admin',
  };
}

export async function verifySupabaseAdminToken(
  token: string | undefined
): Promise<{ email: string; id: string; role: AdminRole; isMainAdmin: boolean } | null> {
  if (!token || !isSupabaseConfigured()) return null;
  try {
    const admin = getSupabaseAdmin();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user || !data.user.email) return null;
    if (!isAllowedSupabaseAdmin(data.user)) return null;

    const allUsers = getPrimaryConfiguredAdminEmail() ? undefined : await fetchAllSupabaseUsers();
    const { role } = await resolveSupabaseUserRole(data.user, allUsers);
    return {
      email: data.user.email,
      id: data.user.id,
      role,
      isMainAdmin: role === 'super_admin',
    };
  } catch {
    return null;
  }
}

export async function listSupabaseAdmins(currentEmail: string): Promise<AdminDirectoryEntry[]> {
  const allUsers = await fetchAllSupabaseUsers();
  const allowed = allUsers.filter((u) => isAllowedSupabaseAdmin(u));
  const currentLower = currentEmail.trim().toLowerCase();

  const entries = await Promise.all(
    allowed.map(async (u) => {
      const { role, isPrimary } = await resolveSupabaseUserRole(u, allowed);
      const notify = u.app_metadata?.notify_complaints !== false;
      const fullName = String(
        u.app_metadata?.full_name || u.user_metadata?.full_name || ''
      ).trim();
      return {
        id: u.id,
        email: u.email || '',
        full_name: fullName,
        role,
        notify_complaints: notify,
        created_at: u.created_at || '',
        last_sign_in_at: u.last_sign_in_at || '',
        is_primary: isPrimary,
        is_current: (u.email || '').trim().toLowerCase() === currentLower,
      };
    })
  );

  return entries.sort((a, b) => {
    if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
    if (a.role !== b.role) return a.role === 'super_admin' ? -1 : 1;
    return (a.created_at || '').localeCompare(b.created_at || '');
  });
}

export async function createSupabaseAdminUser(input: {
  email: string;
  full_name: string;
  password?: string;
  role: AdminRole;
  notify_complaints: boolean;
  invitedBy: string;
}): Promise<{ admin: AdminDirectoryEntry; invited: boolean }> {
  const admin = getSupabaseAdmin();
  const cleanEmail = input.email.trim().toLowerCase();
  const appMeta = {
    role: input.role,
    full_name: input.full_name.trim(),
    notify_complaints: input.notify_complaints,
    invited_by: input.invitedBy,
  };

  if (input.password) {
    const { data, error } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: input.password,
      email_confirm: true,
      app_metadata: appMeta,
      user_metadata: { full_name: input.full_name.trim() },
    });
    if (error || !data.user) {
      throw new Error(error?.message || 'Unable to create admin account.');
    }
    return {
      invited: false,
      admin: {
        id: data.user.id,
        email: data.user.email || cleanEmail,
        full_name: input.full_name.trim(),
        role: input.role,
        notify_complaints: input.notify_complaints,
        created_at: data.user.created_at || new Date().toISOString(),
        last_sign_in_at: '',
        is_primary: false,
        is_current: false,
      },
    };
  }

  const { data, error } = await admin.auth.admin.inviteUserByEmail(cleanEmail, {
    data: { full_name: input.full_name.trim() },
  });
  if (error || !data.user) {
    throw new Error(error?.message || 'Unable to send admin invite email.');
  }
  await admin.auth.admin.updateUserById(data.user.id, { app_metadata: appMeta });
  return {
    invited: true,
    admin: {
      id: data.user.id,
      email: data.user.email || cleanEmail,
      full_name: input.full_name.trim(),
      role: input.role,
      notify_complaints: input.notify_complaints,
      created_at: data.user.created_at || new Date().toISOString(),
      last_sign_in_at: '',
      is_primary: false,
      is_current: false,
    },
  };
}

export async function updateSupabaseAdminUser(
  id: string,
  currentEmail: string,
  updates: {
    full_name?: string;
    role?: AdminRole;
    notify_complaints?: boolean;
    password?: string;
  }
): Promise<AdminDirectoryEntry> {
  const admin = getSupabaseAdmin();
  const { data: existingData, error: readErr } = await admin.auth.admin.getUserById(id);
  if (readErr || !existingData?.user) {
    throw new Error('Admin account not found.');
  }

  const user = existingData.user;
  const primaryEmail = getPrimaryConfiguredAdminEmail();
  const targetEmail = (user.email || '').trim().toLowerCase();
  const isPrimary = Boolean(primaryEmail && targetEmail === primaryEmail);
  const isCurrent = targetEmail === currentEmail.trim().toLowerCase();

  if (updates.role === 'admin' && (isPrimary || isCurrent)) {
    throw new Error('You cannot demote the primary or currently signed-in main admin.');
  }

  const nextAppMeta = {
    ...(user.app_metadata || {}),
    ...(updates.full_name !== undefined ? { full_name: updates.full_name.trim() } : {}),
    ...(updates.role !== undefined ? { role: updates.role } : {}),
    ...(updates.notify_complaints !== undefined
      ? { notify_complaints: updates.notify_complaints }
      : {}),
  };

  const payload: {
    app_metadata: Record<string, unknown>;
    user_metadata?: Record<string, unknown>;
    password?: string;
  } = { app_metadata: nextAppMeta };

  if (updates.full_name !== undefined) {
    payload.user_metadata = { ...(user.user_metadata || {}), full_name: updates.full_name.trim() };
  }
  if (updates.password) {
    payload.password = updates.password;
  }

  const { data, error } = await admin.auth.admin.updateUserById(id, payload);
  if (error || !data.user) {
    throw new Error(error?.message || 'Unable to update admin account.');
  }

  const role: AdminRole =
    data.user.app_metadata?.role === 'super_admin' || isPrimary ? 'super_admin' : 'admin';

  return {
    id: data.user.id,
    email: data.user.email || '',
    full_name: String(data.user.app_metadata?.full_name || '').trim(),
    role,
    notify_complaints: data.user.app_metadata?.notify_complaints !== false,
    created_at: data.user.created_at || '',
    last_sign_in_at: data.user.last_sign_in_at || '',
    is_primary: isPrimary,
    is_current: isCurrent,
  };
}

export async function deleteSupabaseAdminUser(id: string, currentEmail: string): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data: existingData, error: readErr } = await admin.auth.admin.getUserById(id);
  if (readErr || !existingData?.user) {
    throw new Error('Admin account not found.');
  }
  const targetEmail = (existingData.user.email || '').trim().toLowerCase();
  const primaryEmail = getPrimaryConfiguredAdminEmail();

  if (primaryEmail && targetEmail === primaryEmail) {
    throw new Error('The primary main admin account cannot be removed.');
  }
  if (targetEmail === currentEmail.trim().toLowerCase()) {
    throw new Error('You cannot remove your own currently signed-in admin account.');
  }

  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    throw new Error(error.message || 'Unable to remove admin account.');
  }
}

export async function getSupabaseAdminNotificationEmails(): Promise<string[]> {
  const users = await fetchAllSupabaseUsers();
  const recipients = new Set<string>();
  const explicitlyOptedOut = new Set<string>();

  for (const user of users) {
    if (!user.email) continue;
    if (!isAllowedSupabaseAdmin(user)) continue;
    const emailLower = user.email.trim().toLowerCase();
    if (user.app_metadata?.notify_complaints === false) {
      explicitlyOptedOut.add(emailLower);
      continue;
    }
    recipients.add(emailLower);
  }

  for (const envEmail of getOrderedAdminEmails()) {
    if (!explicitlyOptedOut.has(envEmail)) {
      recipients.add(envEmail);
    }
  }

  return Array.from(recipients);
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
