import type {
  AdminStats,
  AssociationInfo,
  CampusLandmark,
  Complaint,
  EventItem,
  Executive,
  GalleryItem,
  MemoItem,
  Programme,
} from './types';

function getStoredToken(): string | null {
  return localStorage.getItem('runsa_admin_token');
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem('runsa_admin_token', token);
  } else {
    localStorage.removeItem('runsa_admin_token');
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  // Auth
  me: () => request<{ authenticated: boolean; email?: string }>('/api/auth/me'),
  login: async (email: string, password: string) => {
    const res = await request<{ authenticated: boolean; email: string; token: string }>('/api/auth/login', {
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
  createExecutive: (formData: FormData) =>
    request<Executive>('/api/executives', { method: 'POST', body: formData }),
  updateExecutive: (id: number, formData: FormData) =>
    request<Executive>(`/api/executives/${id}`, { method: 'PUT', body: formData }),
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
  createMemo: (formData: FormData) =>
    request<MemoItem>('/api/memos', { method: 'POST', body: formData }),
  updateMemo: (id: number, data: Partial<MemoItem>) =>
    request<MemoItem>(`/api/memos/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteMemo: (id: number) =>
    request<{ deleted: boolean }>(`/api/memos/${id}`, { method: 'DELETE' }),

  // Events
  getEvents: (category?: string) => {
    const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request<EventItem[]>(`/api/events${qs}`);
  },
  getEvent: (id: number | string) => request<EventItem>(`/api/events/${id}`),
  createEvent: (formData: FormData) =>
    request<EventItem>('/api/events', { method: 'POST', body: formData }),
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
  deleteLandmark: (id: number) =>
    request<{ deleted: boolean }>(`/api/landmarks/${id}`, { method: 'DELETE' }),

  // Gallery
  getGallery: (category?: string) => {
    const qs = category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : '';
    return request<GalleryItem[]>(`/api/gallery${qs}`);
  },
  createGalleryItem: (formData: FormData) =>
    request<GalleryItem>('/api/gallery', { method: 'POST', body: formData }),
  deleteGalleryItem: (id: number) =>
    request<{ deleted: boolean }>(`/api/gallery/${id}`, { method: 'DELETE' }),

  // Admin stats
  getAdminStats: () => request<AdminStats>('/api/admin/stats'),
};
