import type {
  AdminAccount,
  AdminStats,
  AssociationInfo,
  CampusLandmark,
  Complaint,
  ComplaintFormConfig,
  EventItem,
  Executive,
  GalleryItem,
  MemoItem,
  Programme,
} from './types';

let inMemoryAuthToken: string | null = null;

export function setStoredToken(token: string | null) {
  inMemoryAuthToken = token;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  if (!headers.has('X-Requested-With')) {
    headers.set('X-Requested-With', 'RUNSA-Portal');
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const method = (options.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 3 : 1;
  let res: Response | null = null;
  let lastFetchError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      res = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });
      if (attempt < maxAttempts && [502, 503, 504].includes(res.status)) {
        await new Promise((r) => setTimeout(r, attempt * 500));
        continue;
      }
      break;
    } catch (err) {
      lastFetchError = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 500));
        continue;
      }
    }
  }

  if (!res) {
    throw new Error('Unable to reach the server. Please wait a moment and refresh the page.', {
      cause: lastFetchError,
    });
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const isJson = contentType.includes('application/json');
  const rawText = await res.text();

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    if (res.status === 413) {
      message = 'The file is too large to upload. Please choose a smaller image (under 10 MB).';
    } else if (res.status === 401 && url !== '/api/auth/login') {
      message = 'Your admin session has expired. Please sign in again.';
    }
    if (isJson || rawText.trim().startsWith('{')) {
      try {
        const data = JSON.parse(rawText);
        if (data?.error) message = String(data.error);
      } catch {
        // ignore json parse error
      }
    }
    throw new Error(message);
  }

  if (!rawText.trim()) {
    return {} as T;
  }

  try {
    return JSON.parse(rawText) as T;
  } catch {
    const looksLikeHtml = rawText.trimStart().toLowerCase().startsWith('<!doctype') || rawText.trimStart().startsWith('<html');
    if (looksLikeHtml) {
      throw new Error(
        `Received an HTML page instead of an API response from ${url}. Please refresh and try again.`
      );
    }
    throw new Error(`Unexpected server response from ${url}.`);
  }
}

export type UploadFolder = 'executives' | 'memos' | 'events' | 'gallery';

export interface SignedUploadResult {
  mode: 'local' | 'supabase';
  signedUrl?: string;
  token?: string;
  path?: string;
  publicUrl?: string;
  contentType?: string;
}

/**
 * Attempts a direct signed upload to Supabase Storage so large images bypass
 * proxy body-size limits. Returns the public URL if direct upload succeeds,
 * or null if the caller should fall back to multipart FormData upload.
 */
export async function tryDirectSupabaseUpload(
  file: File,
  folder: UploadFolder
): Promise<string | null> {
  try {
    const signed = await request<SignedUploadResult>('/api/uploads/sign', {
      method: 'POST',
      body: JSON.stringify({ folder, filename: file.name }),
    });
    if (signed.mode !== 'supabase' || !signed.signedUrl || !signed.publicUrl) {
      return null;
    }

    const putRes = await fetch(signed.signedUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': signed.contentType || file.type || 'application/octet-stream',
        'x-upsert': 'false',
      },
      body: file,
    });

    if (!putRes.ok) {
      let detail = `HTTP ${putRes.status}`;
      try {
        const body = await putRes.text();
        if (body && body.length < 240 && !body.trimStart().startsWith('<')) {
          const parsed = JSON.parse(body);
          detail = parsed?.message || parsed?.error || detail;
        }
      } catch {
        // ignore parse error
      }
      console.warn('Direct Supabase upload failed, falling back to server upload:', detail);
      return null;
    }

    return signed.publicUrl;
  } catch (err) {
    console.warn('Signed upload unavailable, falling back to server upload:', err);
    return null;
  }
}

export const api = {
  // Auth
  me: () =>
    request<{
      authenticated: boolean;
      email?: string;
      role?: 'super_admin' | 'admin';
      isMainAdmin?: boolean;
      authProvider?: 'supabase' | 'local';
      needsSetup?: boolean;
    }>('/api/auth/me'),
  setupAdmin: async (email: string, password: string) => {
    const res = await request<{
      authenticated: boolean;
      email: string;
      role?: 'super_admin' | 'admin';
      isMainAdmin?: boolean;
      token: string;
    }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    return res;
  },
  login: async (email: string, password: string) => {
    const res = await request<{
      authenticated: boolean;
      email: string;
      role?: 'super_admin' | 'admin';
      isMainAdmin?: boolean;
      token: string;
      authProvider?: 'supabase' | 'local';
    }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.token);
    return res;
  },
  logout: async () => {
    setStoredToken(null);
    return request<{ authenticated: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  // Association
  getAssociation: () => request<AssociationInfo>('/api/association'),
  updateAssociation: (data: Partial<AssociationInfo>) =>
    request<AssociationInfo>('/api/association', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Executives
  getExecutives: (tenure?: 'current' | 'past', session?: string) => {
    const params = new URLSearchParams();
    if (tenure) params.set('tenure', tenure);
    if (session) params.set('session', session);
    const qs = params.toString();
    return request<Executive[]>(`/api/executives${qs ? `?${qs}` : ''}`);
  },
  createExecutive: (payload: FormData | Record<string, unknown>) =>
    request<Executive>('/api/executives', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  updateExecutive: (id: number, payload: FormData | Record<string, unknown>) =>
    request<Executive>(`/api/executives/${id}`, {
      method: 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  deleteExecutive: (id: number) =>
    request<{ deleted: boolean }>(`/api/executives/${id}`, { method: 'DELETE' }),

  // Programmes
  getProgrammes: (filters?: { faculty?: string; degree?: string; q?: string }) => {
    const params = new URLSearchParams();
    if (filters?.faculty && filters.faculty !== 'All') params.set('faculty', filters.faculty);
    if (filters?.degree && filters.degree !== 'All') params.set('degree', filters.degree);
    if (filters?.q) params.set('q', filters.q);
    const qs = params.toString();
    return request<Programme[]>(`/api/programmes${qs ? `?${qs}` : ''}`);
  },
  createProgramme: (data: Partial<Programme>) =>
    request<Programme>('/api/programmes', { method: 'POST', body: JSON.stringify(data) }),
  updateProgramme: (id: number, data: Partial<Programme>) =>
    request<Programme>(`/api/programmes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteProgramme: (id: number) =>
    request<{ deleted: boolean }>(`/api/programmes/${id}`, { method: 'DELETE' }),

  // Memos & Flyers
  getMemos: (category?: string) => {
    const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request<MemoItem[]>(`/api/memos${qs}`);
  },
  getMemo: (id: number | string) => request<MemoItem>(`/api/memos/${id}`),
  createMemo: (payload: FormData | Record<string, unknown>) =>
    request<MemoItem>('/api/memos', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  updateMemo: (id: number, data: Partial<MemoItem>) =>
    request<MemoItem>(`/api/memos/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  saveMemo: (id: number, payload: FormData | Record<string, unknown>) =>
    request<MemoItem>(`/api/memos/${id}`, {
      method: 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  deleteMemo: (id: number) =>
    request<{ deleted: boolean }>(`/api/memos/${id}`, { method: 'DELETE' }),

  // Events
  getEvents: (category?: string) => {
    const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request<EventItem[]>(`/api/events${qs}`);
  },
  getEvent: (id: number | string) => request<EventItem>(`/api/events/${id}`),
  createEvent: (payload: FormData | Record<string, unknown>) =>
    request<EventItem>('/api/events', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  updateEvent: (id: number, payload: FormData | Record<string, unknown>) =>
    request<EventItem>(`/api/events/${id}`, {
      method: 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  rsvpEvent: (id: number) => request<EventItem>(`/api/events/${id}/rsvp`, { method: 'POST' }),
  deleteEvent: (id: number) =>
    request<{ deleted: boolean }>(`/api/events/${id}`, { method: 'DELETE' }),

  // Complaints
  submitComplaint: (formData: FormData) =>
    request<Complaint>('/api/complaints', { method: 'POST', body: formData }),
  trackComplaint: (code: string) =>
    request<Partial<Complaint>>(`/api/complaints/track/${encodeURIComponent(code)}`),
  getComplaints: (status?: string) => {
    const qs = status && status !== 'All' ? `?status=${encodeURIComponent(status)}` : '';
    return request<Complaint[]>(`/api/complaints${qs}`);
  },
  updateComplaint: (id: number, data: { status?: string; admin_response?: string }) =>
    request<Complaint>(`/api/complaints/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteComplaint: (id: number) =>
    request<{ deleted: boolean }>(`/api/complaints/${id}`, { method: 'DELETE' }),

  // Landmarks
  getLandmarks: () => request<CampusLandmark[]>('/api/landmarks'),
  createLandmark: (data: Partial<CampusLandmark>) =>
    request<CampusLandmark>('/api/landmarks', { method: 'POST', body: JSON.stringify(data) }),
  updateLandmark: (id: number, data: Partial<CampusLandmark>) =>
    request<CampusLandmark>(`/api/landmarks/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteLandmark: (id: number) =>
    request<{ deleted: boolean }>(`/api/landmarks/${id}`, { method: 'DELETE' }),

  // Gallery
  getGallery: (category?: string) => {
    const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request<GalleryItem[]>(`/api/gallery${qs}`);
  },
  createGalleryItem: (payload: FormData | Record<string, unknown>) =>
    request<GalleryItem>('/api/gallery', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  updateGalleryItem: (id: number, payload: FormData | Record<string, unknown>) =>
    request<GalleryItem>(`/api/gallery/${id}`, {
      method: 'PUT',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),
  deleteGalleryItem: (id: number) =>
    request<{ deleted: boolean }>(`/api/gallery/${id}`, { method: 'DELETE' }),

  // Admin stats & complaint Google Form URL
  getAdminStats: () => request<AdminStats>('/api/admin/stats'),
  getComplaintFormUrl: () => request<ComplaintFormConfig>('/api/complaints/form-url'),
  updateComplaintFormUrl: (url: string) =>
    request<ComplaintFormConfig>('/api/complaints/form-url', {
      method: 'PUT',
      body: JSON.stringify({ url }),
    }),

  // Admin accounts management (Main Admin only)
  getAdmins: () => request<{ admins: AdminAccount[] }>('/api/admins'),
  createAdmin: (data: {
    email: string;
    full_name: string;
    password?: string;
    role: 'super_admin' | 'admin';
    notify_complaints?: boolean;
  }) =>
    request<{ admin: AdminAccount; invited: boolean }>('/api/admins', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAdmin: (
    id: string,
    data: {
      full_name?: string;
      role?: 'super_admin' | 'admin';
      notify_complaints?: boolean;
      password?: string;
    }
  ) =>
    request<AdminAccount>(`/api/admins/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
  deleteAdmin: (id: string) =>
    request<{ deleted: boolean }>(`/api/admins/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
