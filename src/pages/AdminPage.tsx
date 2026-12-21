import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  Image as ImageIcon,
  Lock,
  LogOut,
  Pencil,
  Pin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { api, tryDirectSupabaseUpload } from '../api';
import {
  buildGallerySections,
  GalleryTopicField,
  normalizeTopicKey,
} from '../components/GalleryTopicField';
import { AdminAccountsPanel } from '../components/AdminAccountsPanel';
import { ASSOCIATION_PROFILE } from '../data/associationProfile';
import { prepareFileForUpload } from '../utils/imageUpload';
import type {
  CampusLandmark,
  Complaint,
  EventItem,
  Executive,
  GalleryItem,
  MemoItem,
} from '../types';

export type AdminView =
  | 'overview'
  | 'upload-memo'
  | 'upload-flyer'
  | 'add-event'
  | 'gallery'
  | 'complaints'
  | 'directory'
  | 'admins'
  | 'confirmation';

interface AdminPageProps {
  isAdmin: boolean;
  isMainAdmin?: boolean;
  adminEmail?: string;
  activeTab: AdminView;
  focusComplaintCode?: string;
  onClearFocusComplaint?: () => void;
  onTabChange: (tab: AdminView) => void;
  onAuthChange: (authenticated: boolean, email?: string, isMainAdmin?: boolean) => void;
}

const inputCls =
  'w-full px-3.5 py-2.5 bg-[var(--surface-subtle)] focus:bg-[var(--surface-card-strong)] border border-[var(--hairline)] rounded-xl text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors';
const selectCls =
  'w-full px-3.5 py-2.5 bg-[var(--surface-select)] border border-[var(--hairline)] rounded-xl text-[13px] text-[var(--text-primary)] outline-none transition-colors';
const labelCls = 'block text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)]';

function formatDisplayDate(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr.replace(/-/g, ' ');
  return dt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function AdminPage({
  isAdmin,
  isMainAdmin = false,
  adminEmail,
  activeTab,
  focusComplaintCode,
  onClearFocusComplaint,
  onTabChange,
  onAuthChange,
}: AdminPageProps) {
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);

  // Live data
  const assoc = ASSOCIATION_PROFILE;
  const [executives, setExecutives] = useState<Executive[]>([]);
  const [memos, setMemos] = useState<MemoItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [landmarks, setLandmarks] = useState<CampusLandmark[]>([]);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [googleFormUrl, setGoogleFormUrl] = useState('');
  const [googleFormSavedUrl, setGoogleFormSavedUrl] = useState('');
  const [googleFormSaving, setGoogleFormSaving] = useState(false);
  const [googleFormError, setGoogleFormError] = useState('');
  const [googleFormMessage, setGoogleFormMessage] = useState('');
  const [confirmMessage, setConfirmMessage] = useState({
    title: 'Changes published',
    detail: 'Your update is now live on the student facing RUNSA portal.',
  });

  // Memo / Flyer upload & edit form
  const [editingMemoId, setEditingMemoId] = useState<number | null>(null);
  const [memoTitle, setMemoTitle] = useState('');
  const [memoCategory, setMemoCategory] = useState('Official Memo');
  const [memoRef, setMemoRef] = useState('');
  const [memoIssuer, setMemoIssuer] = useState('Office of the General Secretary');
  const [memoSummary, setMemoSummary] = useState('');
  const [memoDate, setMemoDate] = useState(new Date().toISOString().slice(0, 10));
  const [memoPinned, setMemoPinned] = useState(false);
  const [memoFile, setMemoFile] = useState<File | null>(null);
  const [memoFilePreview, setMemoFilePreview] = useState('');
  const [memoExistingFile, setMemoExistingFile] = useState<{
    url: string;
    name: string;
    type: 'pdf' | 'image' | 'none';
  } | null>(null);
  const [publishingMemo, setPublishingMemo] = useState(false);

  // Event upload & edit form
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState('RUNSA Week');
  const [eventDate, setEventDate] = useState('2026-12-28');
  const [eventTime, setEventTime] = useState('4:00 PM');
  const [eventVenue, setEventVenue] = useState('University Main Auditorium');
  const [eventOrganizer, setEventOrganizer] = useState('RUNSA Executive Council');
  const [eventDescription, setEventDescription] = useState('');
  const [eventFeatured, setEventFeatured] = useState(false);
  const [eventBanner, setEventBanner] = useState<File | null>(null);
  const [eventBannerPreview, setEventBannerPreview] = useState('');
  const [eventExistingBanner, setEventExistingBanner] = useState('');
  const [publishingEvent, setPublishingEvent] = useState(false);

  // Complaint edits
  const [complaintEdits, setComplaintEdits] = useState<
    Record<number, { status: Complaint['status']; admin_response: string }>
  >({});

  // Directory forms & edit state
  const [editingExecId, setEditingExecId] = useState<number | null>(null);
  const [execForm, setExecForm] = useState({
    full_name: '',
    position: '',
    tenure_type: 'current' as 'current' | 'past',
    session_year: '2026/2027',
    faculty: 'Faculty of Computing & Digital Technologies',
    department: '',
    level: '400 Level',
    bio: '',
    email: '',
  });
  const [execPhoto, setExecPhoto] = useState<File | null>(null);
  const [execPhotoPreview, setExecPhotoPreview] = useState('');
  const [execExistingPhoto, setExecExistingPhoto] = useState('');

  const [editingLandmarkId, setEditingLandmarkId] = useState<number | null>(null);
  const [landmarkForm, setLandmarkForm] = useState({
    name: '',
    category: 'Academic',
    latitude: '7.6812',
    longitude: '4.4583',
    description: '',
    hours: 'Mon to Fri: 8:00 AM to 5:00 PM',
  });

  const [editingGalleryId, setEditingGalleryId] = useState<number | null>(null);
  const [galleryForm, setGalleryForm] = useState({
    title: '',
    category: 'Campus Life',
    caption: '',
    photographer: 'RUNSA Media',
    event_date: new Date().toISOString().slice(0, 10),
    is_featured: false,
  });
  const [galleryImage, setGalleryImage] = useState<File | null>(null);
  const [galleryPreview, setGalleryPreview] = useState<string>('');
  const [galleryExistingImage, setGalleryExistingImage] = useState('');
  const [galleryError, setGalleryError] = useState('');
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [brokenGalleryIds, setBrokenGalleryIds] = useState<Set<number>>(() => new Set());
  const [galleryTopicFilter, setGalleryTopicFilter] = useState<string>('All');
  const [memoError, setMemoError] = useState('');
  const [eventError, setEventError] = useState('');
  const [directoryError, setDirectoryError] = useState('');
  const [savingComplaintId, setSavingComplaintId] = useState<number | null>(null);
  const [savedComplaintId, setSavedComplaintId] = useState<number | null>(null);

  // Full-size uploaded media preview modal
  const [mediaPreview, setMediaPreview] = useState<{
    url: string;
    title: string;
    subtitle?: string;
    isPdf?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!galleryImage) {
      setGalleryPreview('');
      return;
    }
    const url = URL.createObjectURL(galleryImage);
    setGalleryPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [galleryImage]);

  useEffect(() => {
    if (!eventBanner) {
      setEventBannerPreview('');
      return;
    }
    const url = URL.createObjectURL(eventBanner);
    setEventBannerPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [eventBanner]);

  useEffect(() => {
    if (!execPhoto) {
      setExecPhotoPreview('');
      return;
    }
    const url = URL.createObjectURL(execPhoto);
    setExecPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [execPhoto]);

  useEffect(() => {
    if (!memoFile || memoFile.type === 'application/pdf' || /\.pdf$/i.test(memoFile.name)) {
      setMemoFilePreview('');
      return;
    }
    const url = URL.createObjectURL(memoFile);
    setMemoFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [memoFile]);

  useEffect(() => {
    if (!mediaPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMediaPreview(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mediaPreview]);

  const loadAll = async () => {
    try {
      const [ex, me, ev, cp, lm, gl, formCfg] = await Promise.all([
        api.getExecutives(),
        api.getMemos(),
        api.getEvents(),
        api.getComplaints(),
        api.getLandmarks(),
        api.getGallery(),
        api.getComplaintFormUrl().catch(() => null),
      ]);
      setExecutives(ex);
      setMemos(me);
      setEvents(ev);
      setComplaints(cp);
      setLandmarks(lm);
      setGalleryItems(gl);
      if (formCfg) {
        setGoogleFormUrl(formCfg.url || '');
        setGoogleFormSavedUrl(formCfg.url || '');
      }

      const edits: Record<number, { status: Complaint['status']; admin_response: string }> = {};
      cp.forEach((c) => {
        edits[c.id] = { status: c.status, admin_response: c.admin_response || '' };
      });
      setComplaintEdits(edits);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAll();
    } else {
      api
        .me()
        .then((res) => {
          setNeedsSetup(Boolean(res.needsSetup));
        })
        .catch(() => {});
    }
  }, [isAdmin]);

  const gallerySections = useMemo(() => buildGallerySections(galleryItems), [galleryItems]);

  const filteredGalleryItems = useMemo(() => {
    if (galleryTopicFilter === 'All') return galleryItems;
    const key = normalizeTopicKey(galleryTopicFilter);
    return galleryItems.filter(
      (item) => normalizeTopicKey(item.category || 'Campus Life') === key
    );
  }, [galleryItems, galleryTopicFilter]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = needsSetup
        ? await api.setupAdmin(loginEmail, loginPassword)
        : await api.login(loginEmail, loginPassword);
      setNeedsSetup(false);
      onAuthChange(true, res.email, Boolean(res.isMainAdmin));
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    onAuthChange(false, undefined, false);
  };

  const handleSaveGoogleFormUrl = async (e: FormEvent) => {
    e.preventDefault();
    setGoogleFormError('');
    setGoogleFormMessage('');
    setGoogleFormSaving(true);
    try {
      const saved = await api.updateComplaintFormUrl(googleFormUrl.trim());
      setGoogleFormUrl(saved.url);
      setGoogleFormSavedUrl(saved.url);
      setGoogleFormMessage(
        saved.url
          ? saved.embedUrl
            ? 'Google Form link saved. It is now embedded live on the Complaints page.'
            : 'Google Form link saved. Students can open it directly from the Complaints page.'
          : 'Google Form link cleared.'
      );
    } catch (err) {
      setGoogleFormError(err instanceof Error ? err.message : 'Unable to save Google Form link.');
    } finally {
      setGoogleFormSaving(false);
    }
  };

  // Scroll highlighted complaint into view when arriving from an email redirect link
  useEffect(() => {
    if (!isAdmin || activeTab !== 'complaints' || !focusComplaintCode || complaints.length === 0) {
      return;
    }
    const target = document.getElementById(`complaint-card-${focusComplaintCode}`);
    if (target) {
      window.setTimeout(() => {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    }
  }, [isAdmin, activeTab, focusComplaintCode, complaints.length]);

  if (!isAdmin) {
    return (
      <div className="relative z-30 max-w-md mx-auto px-6 pt-32 pb-16 animate-page-enter">
        <div className="obsidian-surface rounded-2xl p-8 space-y-6">
          <div className="w-11 h-11 rounded-xl bg-[var(--gold-soft)] text-[var(--gold)] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              RUNSA Secretariat
            </p>
            <h1 className="font-serif-editorial text-4xl text-[var(--text-primary)] mt-1">
              {needsSetup ? 'Set up admin access' : 'Admin workspace'}
            </h1>
            <p className="text-[13.5px] text-[var(--text-muted)] font-light mt-2 leading-relaxed">
              {needsSetup
                ? 'Create the initial local admin account (minimum 8 characters) to unlock the workspace before connecting your Supabase credentials.'
                : 'Sign in with your administrator email and password to upload memos & flyers, publish events, manage directory records, and review complaints.'}
            </p>
          </div>

          {loginError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[13px]">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className={labelCls}>Admin email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@runsa.run.edu.ng"
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelCls}>Password</label>
              <input
                type="password"
                required
                minLength={needsSetup ? 8 : undefined}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={needsSetup ? 'Choose a password (8+ characters)' : 'Enter admin password'}
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.2em] transition-colors cursor-pointer shadow-sm"
            >
              {loggingIn
                ? needsSetup
                  ? 'Creating admin account...'
                  : 'Signing in...'
                : needsSetup
                  ? 'Create admin password →'
                  : 'Open admin workspace →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const resetMemoForm = () => {
    setEditingMemoId(null);
    setMemoTitle('');
    setMemoRef('');
    setMemoIssuer('Office of the General Secretary');
    setMemoSummary('');
    setMemoDate(new Date().toISOString().slice(0, 10));
    setMemoPinned(false);
    setMemoFile(null);
    setMemoExistingFile(null);
    setMemoError('');
  };

  const startEditMemo = (m: MemoItem) => {
    setEditingMemoId(m.id);
    setMemoTitle(m.title);
    setMemoCategory(m.category);
    setMemoRef(m.reference_code || '');
    setMemoIssuer(m.issued_by || 'Office of the General Secretary');
    setMemoSummary(m.summary || '');
    setMemoDate(m.published_date || new Date().toISOString().slice(0, 10));
    setMemoPinned(Boolean(m.is_pinned));
    setMemoFile(null);
    setMemoExistingFile(
      m.file_url
        ? { url: m.file_url, name: m.file_name || 'Attached file', type: m.file_type }
        : null
    );
    setMemoError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetEventForm = () => {
    setEditingEventId(null);
    setEventTitle('');
    setEventCategory('RUNSA Week');
    setEventDate('2026-12-28');
    setEventTime('4:00 PM');
    setEventVenue('University Main Auditorium');
    setEventOrganizer('RUNSA Executive Council');
    setEventDescription('');
    setEventFeatured(false);
    setEventBanner(null);
    setEventExistingBanner('');
    setEventError('');
  };

  const startEditEvent = (ev: EventItem) => {
    setEditingEventId(ev.id);
    setEventTitle(ev.title);
    setEventCategory(ev.category);
    setEventDate(ev.event_date);
    setEventTime(ev.start_time);
    setEventVenue(ev.venue);
    setEventOrganizer(ev.organizer || 'RUNSA Executive Council');
    setEventDescription(ev.description || '');
    setEventFeatured(Boolean(ev.is_featured));
    setEventBanner(null);
    setEventExistingBanner(ev.banner_url || '');
    setEventError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetGalleryForm = () => {
    setEditingGalleryId(null);
    setGalleryForm({
      title: '',
      category: 'Campus Life',
      caption: '',
      photographer: 'RUNSA Media',
      event_date: new Date().toISOString().slice(0, 10),
      is_featured: false,
    });
    setGalleryImage(null);
    setGalleryExistingImage('');
    setGalleryError('');
  };

  const startEditGallery = (item: GalleryItem) => {
    setEditingGalleryId(item.id);
    setGalleryForm({
      title: item.title,
      category: item.category,
      caption: item.caption || '',
      photographer: item.photographer || 'RUNSA Media',
      event_date: item.event_date || new Date().toISOString().slice(0, 10),
      is_featured: item.is_featured === 1,
    });
    setGalleryImage(null);
    setGalleryExistingImage(item.image_url || '');
    setGalleryError('');
    onTabChange('gallery');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetExecForm = () => {
    setEditingExecId(null);
    setExecForm({
      full_name: '',
      position: '',
      tenure_type: 'current',
      session_year: '2026/2027',
      faculty: 'Faculty of Computing & Digital Technologies',
      department: '',
      level: '400 Level',
      bio: '',
      email: '',
    });
    setExecPhoto(null);
    setExecExistingPhoto('');
  };

  const startEditExec = (ex: Executive) => {
    setEditingExecId(ex.id);
    setExecForm({
      full_name: ex.full_name,
      position: ex.position,
      tenure_type: ex.tenure_type,
      session_year: ex.session_year,
      faculty: ex.faculty || 'Faculty of Computing & Digital Technologies',
      department: ex.department || '',
      level: ex.level || '400 Level',
      bio: ex.bio || '',
      email: ex.email || '',
    });
    setExecPhoto(null);
    setExecExistingPhoto(ex.photo_url || '');
    setDirectoryError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetLandmarkForm = () => {
    setEditingLandmarkId(null);
    setLandmarkForm({
      name: '',
      category: 'Academic',
      latitude: '7.6812',
      longitude: '4.4583',
      description: '',
      hours: 'Mon to Fri: 8:00 AM to 5:00 PM',
    });
  };

  const startEditLandmark = (lm: CampusLandmark) => {
    setEditingLandmarkId(lm.id);
    setLandmarkForm({
      name: lm.name,
      category: lm.category || 'Academic',
      latitude: String(lm.latitude),
      longitude: String(lm.longitude),
      description: lm.description || '',
      hours: lm.hours || '',
    });
    setDirectoryError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isPdfUrl = (url: string, fileType?: string) =>
    fileType === 'pdf' || /\.pdf(\?|$)/i.test(url);

  const switchToMemoOrFlyer = (type: 'memo' | 'flyer') => {
    if (!editingMemoId) {
      setMemoCategory(type === 'flyer' ? 'Event Flyer' : 'Official Memo');
    }
    onTabChange(type === 'flyer' ? 'upload-flyer' : 'upload-memo');
  };

  const handlePublishMemo = async (e: FormEvent) => {
    e.preventDefault();
    setMemoError('');
    setPublishingMemo(true);
    try {
      let directUrl: string | null = null;
      let preparedFile: File | null = null;
      if (memoFile) {
        preparedFile = await prepareFileForUpload(memoFile);
        directUrl = await tryDirectSupabaseUpload(preparedFile, 'memos');
      }

      const wasEditing = editingMemoId !== null;
      if (wasEditing) {
        if (directUrl && preparedFile) {
          await api.saveMemo(editingMemoId, {
            title: memoTitle,
            category: memoCategory,
            reference_code: memoRef,
            issued_by: memoIssuer,
            summary: memoSummary,
            published_date: memoDate,
            is_pinned: memoPinned ? '1' : '0',
            file_url: directUrl,
            file_name: preparedFile.name,
          });
        } else if (preparedFile) {
          const fd = new FormData();
          fd.append('title', memoTitle);
          fd.append('category', memoCategory);
          fd.append('reference_code', memoRef);
          fd.append('issued_by', memoIssuer);
          fd.append('summary', memoSummary);
          fd.append('published_date', memoDate);
          fd.append('is_pinned', memoPinned ? '1' : '0');
          fd.append('file', preparedFile);
          await api.saveMemo(editingMemoId, fd);
        } else {
          await api.saveMemo(editingMemoId, {
            title: memoTitle,
            category: memoCategory,
            reference_code: memoRef,
            issued_by: memoIssuer,
            summary: memoSummary,
            published_date: memoDate,
            is_pinned: memoPinned ? '1' : '0',
          });
        }
      } else if (directUrl && preparedFile) {
        await api.createMemo({
          title: memoTitle,
          category: memoCategory,
          reference_code: memoRef,
          issued_by: memoIssuer,
          summary: memoSummary,
          published_date: memoDate,
          is_pinned: memoPinned ? '1' : '0',
          file_url: directUrl,
          file_name: preparedFile.name,
        });
      } else {
        const fd = new FormData();
        fd.append('title', memoTitle);
        fd.append('category', memoCategory);
        fd.append('reference_code', memoRef);
        fd.append('issued_by', memoIssuer);
        fd.append('summary', memoSummary);
        fd.append('published_date', memoDate);
        fd.append('is_pinned', memoPinned ? '1' : '0');
        if (preparedFile) fd.append('file', preparedFile);
        await api.createMemo(fd);
      }

      const publishedLabel = memoCategory;
      resetMemoForm();
      await loadAll();
      setConfirmMessage({
        title: wasEditing ? `${publishedLabel} updated` : `${publishedLabel} published`,
        detail: wasEditing
          ? 'Your edited notice is now live on the Campus Bulletin.'
          : 'Students can now read and download this notice from the Campus Bulletin.',
      });
      onTabChange('confirmation');
    } catch (err) {
      setMemoError(err instanceof Error ? err.message : 'Failed to save notice.');
    } finally {
      setPublishingMemo(false);
    }
  };

  const handlePublishEvent = async (e: FormEvent) => {
    e.preventDefault();
    setEventError('');
    setPublishingEvent(true);
    try {
      let directUrl: string | null = null;
      let preparedBanner: File | null = null;
      if (eventBanner) {
        preparedBanner = await prepareFileForUpload(eventBanner);
        directUrl = await tryDirectSupabaseUpload(preparedBanner, 'events');
      }

      const wasEditing = editingEventId !== null;
      if (wasEditing) {
        if (directUrl) {
          await api.updateEvent(editingEventId, {
            title: eventTitle,
            category: eventCategory,
            event_date: eventDate,
            start_time: eventTime,
            venue: eventVenue,
            organizer: eventOrganizer,
            description: eventDescription,
            is_featured: eventFeatured ? '1' : '0',
            banner_url: directUrl,
          });
        } else if (preparedBanner) {
          const fd = new FormData();
          fd.append('title', eventTitle);
          fd.append('category', eventCategory);
          fd.append('event_date', eventDate);
          fd.append('start_time', eventTime);
          fd.append('venue', eventVenue);
          fd.append('organizer', eventOrganizer);
          fd.append('description', eventDescription);
          fd.append('is_featured', eventFeatured ? '1' : '0');
          fd.append('banner', preparedBanner);
          await api.updateEvent(editingEventId, fd);
        } else {
          await api.updateEvent(editingEventId, {
            title: eventTitle,
            category: eventCategory,
            event_date: eventDate,
            start_time: eventTime,
            venue: eventVenue,
            organizer: eventOrganizer,
            description: eventDescription,
            is_featured: eventFeatured ? '1' : '0',
          });
        }
      } else if (directUrl) {
        await api.createEvent({
          title: eventTitle,
          category: eventCategory,
          event_date: eventDate,
          start_time: eventTime,
          venue: eventVenue,
          organizer: eventOrganizer,
          description: eventDescription,
          is_featured: eventFeatured ? '1' : '0',
          banner_url: directUrl,
        });
      } else {
        const fd = new FormData();
        fd.append('title', eventTitle);
        fd.append('category', eventCategory);
        fd.append('event_date', eventDate);
        fd.append('start_time', eventTime);
        fd.append('venue', eventVenue);
        fd.append('organizer', eventOrganizer);
        fd.append('description', eventDescription);
        fd.append('is_featured', eventFeatured ? '1' : '0');
        if (preparedBanner) fd.append('banner', preparedBanner);
        await api.createEvent(fd);
      }

      resetEventForm();
      await loadAll();
      setConfirmMessage({
        title: wasEditing ? 'Campus event updated' : 'Campus event published',
        detail: wasEditing
          ? 'Your changes are now live on the student Events calendar.'
          : 'Your event is now live on the student Events calendar.',
      });
      onTabChange('confirmation');
    } catch (err) {
      setEventError(err instanceof Error ? err.message : 'Failed to save event.');
    } finally {
      setPublishingEvent(false);
    }
  };

  const handleSaveDirectory = async () => {
    setDirectoryError('');
    try {
      if (execForm.full_name.trim() && execForm.position.trim()) {
        let directUrl: string | null = null;
        let preparedPhoto: File | null = null;
        if (execPhoto) {
          preparedPhoto = await prepareFileForUpload(execPhoto);
          directUrl = await tryDirectSupabaseUpload(preparedPhoto, 'executives');
        }

        if (editingExecId !== null) {
          if (directUrl) {
            await api.updateExecutive(editingExecId, { ...execForm, photo_url: directUrl });
          } else if (preparedPhoto) {
            const fd = new FormData();
            Object.entries(execForm).forEach(([k, v]) => fd.append(k, v));
            fd.append('photo', preparedPhoto);
            await api.updateExecutive(editingExecId, fd);
          } else {
            await api.updateExecutive(editingExecId, { ...execForm });
          }
        } else if (directUrl) {
          await api.createExecutive({ ...execForm, photo_url: directUrl });
        } else {
          const fd = new FormData();
          Object.entries(execForm).forEach(([k, v]) => fd.append(k, v));
          if (preparedPhoto) fd.append('photo', preparedPhoto);
          await api.createExecutive(fd);
        }
        resetExecForm();
      }
      if (landmarkForm.name.trim() && landmarkForm.description.trim()) {
        const landmarkPayload = {
          ...landmarkForm,
          latitude: Number(landmarkForm.latitude),
          longitude: Number(landmarkForm.longitude),
        };
        if (editingLandmarkId !== null) {
          await api.updateLandmark(editingLandmarkId, landmarkPayload);
        } else {
          await api.createLandmark(landmarkPayload);
        }
        resetLandmarkForm();
      }
      if (galleryImage) {
        const cleanCategory = galleryForm.category.trim().replace(/\s+/g, ' ') || 'Campus Life';
        const resolvedTitle = galleryForm.title.trim() || cleanCategory;
        const preparedImg = await prepareFileForUpload(galleryImage);
        const directUrl = await tryDirectSupabaseUpload(preparedImg, 'gallery');
        if (directUrl) {
          await api.createGalleryItem({
            title: resolvedTitle,
            category: cleanCategory,
            caption: galleryForm.caption.trim(),
            photographer: galleryForm.photographer.trim() || 'RUNSA Media',
            event_date: galleryForm.event_date,
            is_featured: galleryForm.is_featured ? '1' : '0',
            image_url: directUrl,
          });
        } else {
          const fd = new FormData();
          fd.append('title', resolvedTitle);
          fd.append('category', cleanCategory);
          fd.append('caption', galleryForm.caption.trim());
          fd.append('photographer', galleryForm.photographer.trim() || 'RUNSA Media');
          fd.append('event_date', galleryForm.event_date);
          fd.append('is_featured', galleryForm.is_featured ? '1' : '0');
          fd.append('image', preparedImg);
          await api.createGalleryItem(fd);
        }
        resetGalleryForm();
      }
      await loadAll();
      setConfirmMessage({
        title: 'Directory updates saved',
        detail: 'Executive records, gallery, and campus map pins have been updated.',
      });
      onTabChange('confirmation');
    } catch (err) {
      setDirectoryError(err instanceof Error ? err.message : 'Failed to save directory updates.');
    }
  };

  const handlePublishGallery = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    const wasEditing = editingGalleryId !== null;
    if (!wasEditing && !galleryImage) {
      setGalleryError('Please select an image file to upload.');
      return;
    }
    const cleanCategory = galleryForm.category.trim().replace(/\s+/g, ' ');
    if (!cleanCategory) {
      setGalleryError('Please choose or enter a topic or event for this photo.');
      return;
    }
    const resolvedTitle = galleryForm.title.trim() || cleanCategory;
    setGalleryError('');
    setUploadingGallery(true);
    try {
      let preparedImg: File | null = null;
      let directUrl: string | null = null;
      if (galleryImage) {
        preparedImg = await prepareFileForUpload(galleryImage);
        directUrl = await tryDirectSupabaseUpload(preparedImg, 'gallery');
      }

      if (wasEditing) {
        if (directUrl) {
          await api.updateGalleryItem(editingGalleryId, {
            title: resolvedTitle,
            category: cleanCategory,
            caption: galleryForm.caption.trim(),
            photographer: galleryForm.photographer.trim() || 'RUNSA Media',
            event_date: galleryForm.event_date,
            is_featured: galleryForm.is_featured ? '1' : '0',
            image_url: directUrl,
          });
        } else if (preparedImg) {
          const fd = new FormData();
          fd.append('title', resolvedTitle);
          fd.append('category', cleanCategory);
          fd.append('caption', galleryForm.caption.trim());
          fd.append('photographer', galleryForm.photographer.trim() || 'RUNSA Media');
          fd.append('event_date', galleryForm.event_date);
          fd.append('is_featured', galleryForm.is_featured ? '1' : '0');
          fd.append('image', preparedImg);
          await api.updateGalleryItem(editingGalleryId, fd);
        } else {
          await api.updateGalleryItem(editingGalleryId, {
            title: resolvedTitle,
            category: cleanCategory,
            caption: galleryForm.caption.trim(),
            photographer: galleryForm.photographer.trim() || 'RUNSA Media',
            event_date: galleryForm.event_date,
            is_featured: galleryForm.is_featured ? '1' : '0',
          });
        }
      } else if (directUrl) {
        await api.createGalleryItem({
          title: resolvedTitle,
          category: cleanCategory,
          caption: galleryForm.caption.trim(),
          photographer: galleryForm.photographer.trim() || 'RUNSA Media',
          event_date: galleryForm.event_date,
          is_featured: galleryForm.is_featured ? '1' : '0',
          image_url: directUrl,
        });
      } else {
        const fd = new FormData();
        fd.append('title', resolvedTitle);
        fd.append('category', cleanCategory);
        fd.append('caption', galleryForm.caption.trim());
        fd.append('photographer', galleryForm.photographer.trim() || 'RUNSA Media');
        fd.append('event_date', galleryForm.event_date);
        fd.append('is_featured', galleryForm.is_featured ? '1' : '0');
        if (preparedImg) fd.append('image', preparedImg);
        await api.createGalleryItem(fd);
      }

      setBrokenGalleryIds((prev) => {
        if (!wasEditing || editingGalleryId === null) return prev;
        const next = new Set(prev);
        next.delete(editingGalleryId);
        return next;
      });
      resetGalleryForm();
      await loadAll();
      if (e) {
        setConfirmMessage({
          title: wasEditing ? 'Gallery photo updated' : 'Photo added to gallery',
          detail: wasEditing
            ? 'Your updated photo details are now live in the RUNSA Campus Gallery.'
            : 'Your uploaded image is now live in the RUNSA Campus Gallery.',
        });
        onTabChange('confirmation');
      }
    } catch (err) {
      setGalleryError(err instanceof Error ? err.message : 'Failed to save image.');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleUpdateComplaint = async (id: number) => {
    const edit = complaintEdits[id];
    if (!edit) return;
    setSavingComplaintId(id);
    try {
      await api.updateComplaint(id, edit);
      await loadAll();
      setSavedComplaintId(id);
      window.setTimeout(() => setSavedComplaintId((cur) => (cur === id ? null : cur)), 2000);
    } finally {
      setSavingComplaintId(null);
    }
  };

  const recentActivity = [
    ...memos.slice(0, 2).map((m) => ({
      id: `m-${m.id}`,
      title: m.title,
      type: m.category.includes('Flyer') ? 'Flyer' : 'Memo',
      badge: 'Published',
      isGold: false,
    })),
    ...events.slice(0, 2).map((ev) => ({
      id: `e-${ev.id}`,
      title: ev.title,
      type: 'Event',
      badge: 'Published',
      isGold: false,
    })),
    ...complaints.slice(0, 2).map((c) => ({
      id: `c-${c.id}`,
      title: c.subject,
      type: 'Complaint',
      badge: c.status,
      isGold: c.status === 'Pending',
    })),
  ];

  return (
    <div className="relative z-30 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pt-28 pb-16 space-y-8 animate-page-enter">
      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <>
          <div className="obsidian-surface rounded-2xl p-7 sm:p-9 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-[10px] uppercase tracking-[0.24em] text-[var(--gold)]">
                Admin · RUNSA Workspace
              </span>
              <div className="flex items-center gap-4 text-[12px] text-[var(--text-muted)]">
                <span>{adminEmail || 'admin@runsa.run.edu.ng'}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[10px] uppercase tracking-[0.18em] cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign out
                </button>
              </div>
            </div>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
              Manage student content
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              Publish campus updates and events, manage directory records, and review student complaints.
            </p>
          </div>

          {/* 4 Content Modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="obsidian-surface rounded-2xl p-6 flex flex-col items-start gap-4 card-lift">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">Module 01</span>
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Memos &amp; flyers</h2>
              <p className="text-[13.5px] text-[var(--text-muted)] font-light flex-1">
                Upload a PDF memo or image flyer for the student bulletin ({memos.length} published).
              </p>
              <button
                type="button"
                onClick={() => switchToMemoOrFlyer('memo')}
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer shadow-sm"
              >
                Upload memo or flyer ↗
              </button>
            </div>

            <div className="obsidian-surface rounded-2xl p-6 flex flex-col items-start gap-4 card-lift">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">Module 02</span>
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Events</h2>
              <p className="text-[13.5px] text-[var(--text-muted)] font-light flex-1">
                Add an event with its date, time, banner, and venue ({events.length} active).
              </p>
              <button
                type="button"
                onClick={() => onTabChange('add-event')}
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer shadow-sm"
              >
                Add event ↗
              </button>
            </div>

            <div className="obsidian-surface rounded-2xl p-6 flex flex-col items-start gap-4 card-lift">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--gold)]">Module 03</span>
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Gallery</h2>
              <p className="text-[13.5px] text-[var(--text-muted)] font-light flex-1">
                Upload campus photos, event highlights, and featured album shots ({galleryItems.length} live).
              </p>
              <button
                type="button"
                onClick={() => onTabChange('gallery')}
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer shadow-sm"
              >
                Upload gallery photo ↗
              </button>
            </div>

            <div className="obsidian-surface rounded-2xl p-6 flex flex-col items-start gap-4 card-lift">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--gold)]">Module 04</span>
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Complaints</h2>
              <p className="text-[13.5px] text-[var(--text-muted)] font-light flex-1">
                Review the incoming student complaint queue ({complaints.filter((c) => c.status === 'Pending').length} pending).
              </p>
              <button
                type="button"
                onClick={() => onTabChange('complaints')}
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer shadow-sm"
              >
                Open complaint queue ↗
              </button>
            </div>
          </div>

          {/* Directory Management Banner */}
          <div className="obsidian-surface rounded-2xl px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif-editorial text-2xl text-[var(--text-primary)]">
                Association, executives, gallery &amp; campus map
              </h3>
              <p className="text-[13px] text-[var(--text-muted)] font-light">
                Manage {executives.length} executive records, {galleryItems.length} gallery photos, and {landmarks.length} map pins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTabChange('directory')}
              className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--accent-soft)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
            >
              Manage directory ↗
            </button>
          </div>

          {isMainAdmin && (
            <div className="obsidian-surface rounded-2xl px-6 py-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-serif-editorial text-2xl text-[var(--text-primary)]">
                  Administrator accounts
                </h3>
                <p className="text-[13px] text-[var(--text-muted)] font-light">
                  Add or remove admins, manage main admin privileges, and reset passwords.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onTabChange('admins')}
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer shadow-sm"
              >
                Manage admins ↗
              </button>
            </div>
          )}

          {/* Recent Activity */}
          <div className="obsidian-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Recent activity</h2>
            <div className="space-y-2">
              {recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex items-center justify-between gap-4"
                >
                  <span className="text-[14px] text-[var(--text-primary)] flex-1 truncate">{item.title}</span>
                  <span className="text-[12px] text-[var(--text-muted)] w-24 shrink-0">{item.type}</span>
                  <span
                    className={`text-[10px] uppercase tracking-[0.18em] shrink-0 font-medium ${
                      item.isGold ? 'text-[var(--gold)]' : 'text-[var(--accent)]'
                    }`}
                  >
                    {item.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* UPLOAD MEMO OR FLYER */}
      {(activeTab === 'upload-memo' || activeTab === 'upload-flyer') && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              Admin · Campus Bulletin
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
              {editingMemoId !== null
                ? 'Edit bulletin item'
                : activeTab === 'upload-flyer'
                  ? 'Upload a flyer'
                  : 'Upload a memo or flyer'}
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              {editingMemoId !== null
                ? 'Update any details below or attach a replacement PDF or image file.'
                : activeTab === 'upload-flyer'
                  ? 'Publish an image flyer directly to the student bulletin.'
                  : 'Add a PDF memo or image flyer to the student bulletin.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => switchToMemoOrFlyer('memo')}
                className={`px-4 py-2 rounded-xl text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors ${
                  activeTab === 'upload-memo'
                    ? 'bg-[var(--accent-deep)] text-white shadow-sm'
                    : 'bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                Memo
              </button>
              <button
                type="button"
                onClick={() => switchToMemoOrFlyer('flyer')}
                className={`px-4 py-2 rounded-xl text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors ${
                  activeTab === 'upload-flyer'
                    ? 'bg-[var(--accent-deep)] text-white shadow-sm'
                    : 'bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)]'
                }`}
              >
                Flyer
              </button>
            </div>
            {editingMemoId !== null && (
              <button
                type="button"
                onClick={resetMemoForm}
                className="px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[11px] uppercase tracking-[0.16em] text-[var(--text-primary)] cursor-pointer transition-colors"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handlePublishMemo}
              className="lg:col-span-8 obsidian-surface rounded-2xl p-6 sm:p-8 space-y-5"
            >
              {memoError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[13px]">
                  {memoError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Title *</label>
                  <input
                    required
                    value={memoTitle}
                    onChange={(e) => setMemoTitle(e.target.value)}
                    placeholder={
                      activeTab === 'upload-flyer'
                        ? 'e.g. Campus wellbeing campaign'
                        : 'e.g. Student town hall notice'
                    }
                    className={inputCls}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={labelCls}>Content type *</label>
                  <select
                    value={memoCategory}
                    onChange={(e) => setMemoCategory(e.target.value)}
                    className={selectCls}
                  >
                    <option value="Official Memo">Official Memo</option>
                    <option value="Event Flyer">Event Flyer</option>
                    <option value="Academic Circular">Academic Circular</option>
                    <option value="Welfare Notice">Welfare Notice</option>
                    <option value="SRC Bulletin">SRC Bulletin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Reference code</label>
                  <input
                    value={memoRef}
                    onChange={(e) => setMemoRef(e.target.value)}
                    placeholder="RUNSA/GEN/2026/051"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Issued by</label>
                  <input
                    value={memoIssuer}
                    onChange={(e) => setMemoIssuer(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Date</label>
                  <input
                    type="date"
                    value={memoDate}
                    onChange={(e) => setMemoDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Short description *</label>
                <textarea
                  required
                  rows={3}
                  value={memoSummary}
                  onChange={(e) => setMemoSummary(e.target.value)}
                  placeholder="Write a concise summary for students..."
                  className={inputCls}
                />
              </div>

              {(memoFilePreview || (memoExistingFile?.url && memoExistingFile.type === 'image')) && (
                <div className="rounded-xl overflow-hidden border border-[var(--hairline-strong)] bg-[var(--surface-subtle)]">
                  <div className="aspect-[16/9] max-h-[240px] w-full overflow-hidden bg-black/5">
                    <img
                      src={memoFilePreview || memoExistingFile?.url || ''}
                      alt={memoTitle || 'Attached flyer preview'}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-t border-[var(--hairline)] text-[12px]">
                    <span className="text-[var(--text-secondary)] truncate">
                      {memoFile ? `New file: ${memoFile.name}` : `Current: ${memoExistingFile?.name}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMediaPreview({
                          url: memoFilePreview || memoExistingFile?.url || '',
                          title: memoTitle || 'Attached flyer',
                          subtitle: memoFile ? memoFile.name : memoExistingFile?.name,
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </div>
                </div>
              )}

              {!memoFilePreview && memoExistingFile?.url && memoExistingFile.type === 'pdf' && !memoFile && (
                <div className="px-4 py-3 rounded-xl border border-[var(--hairline)] bg-[var(--surface-subtle)] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-4 h-4 text-[var(--gold)] shrink-0" />
                    <span className="text-[12.5px] text-[var(--text-primary)] truncate">
                      Current PDF: {memoExistingFile.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMediaPreview({
                        url: memoExistingFile.url,
                        title: memoTitle || memoExistingFile.name,
                        subtitle: 'Attached PDF document',
                        isPdf: true,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[10.5px] uppercase tracking-[0.14em] font-medium cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" /> View PDF
                  </button>
                </div>
              )}

              <label className="bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] rounded-xl p-5 flex items-center justify-between gap-4 cursor-pointer transition-colors">
                <div className="flex items-center gap-3">
                  <FileUp className="w-5 h-5 text-[var(--accent)]" />
                  <div>
                    <div className="text-[14px] text-[var(--text-primary)]">
                      {memoFile
                        ? `✓ ${memoFile.name}`
                        : editingMemoId !== null
                          ? 'Replace PDF memo or image flyer (optional)'
                          : 'Select PDF memo or image flyer'}
                    </div>
                    <div className="text-[12px] text-[var(--text-muted)] font-light">
                      Supports PDF, PNG, JPG, WEBP, SVG (max 10MB)
                    </div>
                  </div>
                </div>
                <span className="rounded-lg bg-[var(--gold-soft)] px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[var(--gold)] font-medium">
                  {memoFile ? 'Attached' : 'Browse'}
                </span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.svg,.pdf"
                  onChange={(e) => setMemoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-[12px] text-[var(--text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memoPinned}
                    onChange={(e) => setMemoPinned(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Pin to top of bulletin
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  {editingMemoId !== null && (
                    <button
                      type="button"
                      onClick={resetMemoForm}
                      className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={publishingMemo}
                    className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                  >
                    {publishingMemo
                      ? 'Saving...'
                      : editingMemoId !== null
                        ? 'Save changes →'
                        : 'Publish to bulletin →'}
                  </button>
                </div>
              </div>
            </form>

            <div className="lg:col-span-4 obsidian-surface rounded-2xl p-6 space-y-3">
              <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Upload checklist</h2>
              <p className="text-[13px] text-[var(--text-muted)] font-light leading-relaxed">
                Use a PDF for a memo, or a PNG or JPG for a flyer. Write a short description that tells students what the notice is about.
              </p>
              <p className="text-[13px] text-[var(--text-muted)] font-light leading-relaxed">
                Published items appear immediately on the Home hub and in the Memos &amp; Flyers bulletin page.
              </p>
            </div>
          </div>

          {/* Existing Memos Management */}
          <div className="obsidian-surface rounded-2xl p-6 space-y-3">
            <div className="font-serif-editorial text-2xl text-[var(--text-primary)] pb-1">
              Published Bulletin Items ({memos.length})
            </div>
            <div className="space-y-2">
              {memos.map((m) => (
                <div
                  key={m.id}
                  className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {m.file_url && m.file_type === 'image' ? (
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPreview({
                            url: m.file_url,
                            title: m.title,
                            subtitle: `${m.category} · ${formatDisplayDate(m.published_date)}`,
                          })
                        }
                        className="w-14 h-14 rounded-lg overflow-hidden border border-[var(--hairline-strong)] bg-[#03163b]/10 shrink-0 cursor-pointer hover:opacity-90 transition"
                        title="View uploaded image"
                      >
                        <img
                          src={m.file_url}
                          alt={m.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ) : m.file_url && m.file_type === 'pdf' ? (
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPreview({
                            url: m.file_url,
                            title: m.title,
                            subtitle: m.file_name || 'Attached PDF',
                            isPdf: true,
                          })
                        }
                        className="w-14 h-14 rounded-lg border border-[var(--hairline-strong)] bg-[var(--gold-soft)] text-[var(--gold)] flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer hover:opacity-90 transition"
                        title="View uploaded PDF"
                      >
                        <FileText className="w-4 h-4" />
                        <span className="text-[9px] font-semibold uppercase tracking-wider">PDF</span>
                      </button>
                    ) : null}
                    <div className="min-w-0">
                      <div className="text-[14px] text-[var(--text-primary)] truncate">{m.title}</div>
                      <div className="text-[12px] text-[var(--text-muted)] font-light truncate">
                        {m.category} · {formatDisplayDate(m.published_date)} {m.file_name ? `· ${m.file_name}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {m.file_url && (
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPreview({
                            url: m.file_url,
                            title: m.title,
                            subtitle: m.file_name || m.category,
                            isPdf: isPdfUrl(m.file_url, m.file_type),
                          })
                        }
                        className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
                        title="View attachment"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEditMemo(m)}
                      className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                      title="Edit bulletin item"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => api.updateMemo(m.id, { is_pinned: m.is_pinned ? 0 : 1 }).then(loadAll)}
                      className={`p-2 rounded-lg cursor-pointer transition-colors ${
                        m.is_pinned
                          ? 'bg-[var(--gold-soft)] text-[var(--gold)]'
                          : 'bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)]'
                      }`}
                      title="Toggle pin"
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => api.deleteMemo(m.id).then(loadAll)}
                      className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ADD EVENT */}
      {activeTab === 'add-event' && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              Admin · Campus Events
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
              {editingEventId !== null ? 'Edit event' : 'Add an event'}
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              {editingEventId !== null
                ? 'Update event details, toggle featured status, or replace the banner image.'
                : 'Create a calendar listing students can view from the hub.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handlePublishEvent}
              className="lg:col-span-8 obsidian-surface rounded-2xl p-6 sm:p-8 space-y-5"
            >
              {eventError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[13px]">
                  {eventError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Event name *</label>
                  <input
                    required
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="e.g. Student town hall"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Category</label>
                  <select
                    value={eventCategory}
                    onChange={(e) => setEventCategory(e.target.value)}
                    className={selectCls}
                  >
                    <option value="RUNSA Week">RUNSA Week</option>
                    <option value="Career & Tech">Career &amp; Tech</option>
                    <option value="Cultural">Cultural</option>
                    <option value="Sports">Sports</option>
                    <option value="Town Hall">Town Hall</option>
                    <option value="Academic">Academic</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Date *</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Start time *</label>
                  <input
                    required
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    placeholder="4:00 PM"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Venue *</label>
                  <input
                    required
                    value={eventVenue}
                    onChange={(e) => setEventVenue(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Organizer</label>
                  <input
                    value={eventOrganizer}
                    onChange={(e) => setEventOrganizer(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Description *</label>
                <textarea
                  required
                  rows={3}
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  placeholder="Describe the event, speakers, or agenda..."
                  className={inputCls}
                />
              </div>

              {(eventBannerPreview || eventExistingBanner) && (
                <div className="rounded-xl overflow-hidden border border-[var(--hairline-strong)] bg-[var(--surface-subtle)]">
                  <div className="aspect-[16/9] max-h-[220px] w-full overflow-hidden bg-black/5">
                    <img
                      src={eventBannerPreview || eventExistingBanner}
                      alt={eventTitle || 'Event banner preview'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-t border-[var(--hairline)] text-[12px]">
                    <span className="text-[var(--text-secondary)] truncate">
                      {eventBanner ? `New banner: ${eventBanner.name}` : 'Current uploaded banner'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMediaPreview({
                          url: eventBannerPreview || eventExistingBanner,
                          title: eventTitle || 'Event banner',
                        })
                      }
                      className="inline-flex items-center gap-1.5 text-[10.5px] uppercase tracking-[0.14em] text-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </div>
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-[12px] text-[var(--gold)] cursor-pointer hover:text-[var(--text-primary)] transition-colors">
                <FileUp className="w-4 h-4" />
                <span>
                  {eventBanner
                    ? eventBanner.name
                    : editingEventId !== null
                      ? 'Replace event banner image (optional)'
                      : 'Upload event banner image (optional)'}
                </span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
                  onChange={(e) => setEventBanner(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-[12px] text-[var(--text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={eventFeatured}
                    onChange={(e) => setEventFeatured(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Feature this event on the calendar
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  {editingEventId !== null && (
                    <button
                      type="button"
                      onClick={resetEventForm}
                      className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={publishingEvent}
                    className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                  >
                    {publishingEvent
                      ? 'Saving...'
                      : editingEventId !== null
                        ? 'Save changes →'
                        : 'Publish event →'}
                  </button>
                </div>
              </div>
            </form>

            <div className="lg:col-span-4 obsidian-surface rounded-2xl p-6 space-y-3">
              <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Before you publish</h2>
              <p className="text-[13px] text-[var(--text-muted)] font-light leading-relaxed">
                Confirm the date, time and venue. Tell students what to expect and whether they need to register.
              </p>
            </div>
          </div>

          <div className="obsidian-surface rounded-2xl p-6 space-y-3">
            <div className="font-serif-editorial text-2xl text-[var(--text-primary)] pb-1">
              Scheduled Campus Events ({events.length})
            </div>
            <div className="space-y-2">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {ev.banner_url && (
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPreview({
                            url: ev.banner_url,
                            title: ev.title,
                            subtitle: `${formatDisplayDate(ev.event_date)} · ${ev.venue}`,
                          })
                        }
                        className="w-20 h-14 rounded-lg overflow-hidden border border-[var(--hairline-strong)] bg-[#03163b]/10 shrink-0 cursor-pointer hover:opacity-90 transition"
                        title="View event banner"
                      >
                        <img
                          src={ev.banner_url}
                          alt={ev.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}
                    <div className="min-w-0">
                      <div className="text-[14px] text-[var(--text-primary)] truncate">{ev.title}</div>
                      <div className="text-[12px] text-[var(--text-muted)] font-light truncate">
                        {formatDisplayDate(ev.event_date)} · {ev.start_time} · {ev.venue} · {ev.rsvp_count} RSVPs
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {ev.banner_url && (
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPreview({
                            url: ev.banner_url,
                            title: ev.title,
                            subtitle: `${formatDisplayDate(ev.event_date)} · ${ev.venue}`,
                          })
                        }
                        className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
                        title="View banner"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEditEvent(ev)}
                      className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                      title="Edit event"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => api.deleteEvent(ev.id).then(loadAll)}
                      className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                      title="Delete event"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* MANAGE GALLERY */}
      {activeTab === 'gallery' && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              Admin · Campus Media
            </p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
                Campus gallery
              </h1>
              <Link
                to="/gallery"
                className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors pb-1"
              >
                View public gallery ↗
              </Link>
            </div>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              Upload high-resolution photos from campus life, RUNSA Week, leadership moments, sports, and academics.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={handlePublishGallery}
              className="lg:col-span-8 obsidian-surface rounded-2xl p-6 sm:p-8 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
                  {editingGalleryId !== null ? 'Edit gallery photo' : 'Upload new photo'}
                </h2>
                {editingGalleryId !== null && (
                  <button
                    type="button"
                    onClick={resetGalleryForm}
                    className="px-3.5 py-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    Cancel edit
                  </button>
                )}
              </div>

              {galleryError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[13px]">
                  {galleryError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Photo note (optional)</label>
                  <input
                    value={galleryForm.title}
                    onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                    placeholder="Optional note (hidden on public grid)"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Topic or event *</label>
                  <GalleryTopicField
                    value={galleryForm.category}
                    onChange={(val) => setGalleryForm({ ...galleryForm, category: val })}
                    galleryItems={galleryItems}
                    events={events}
                    selectClassName={selectCls}
                    inputClassName={inputCls}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Event date</label>
                  <input
                    type="date"
                    value={galleryForm.event_date}
                    onChange={(e) => setGalleryForm({ ...galleryForm, event_date: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Photographer / credit</label>
                  <input
                    value={galleryForm.photographer}
                    onChange={(e) => setGalleryForm({ ...galleryForm, photographer: e.target.value })}
                    placeholder="RUNSA Media"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Caption</label>
                <textarea
                  rows={3}
                  value={galleryForm.caption}
                  onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })}
                  placeholder="Describe the moment, venue, or people featured..."
                  className={inputCls}
                />
              </div>

              <div className="space-y-2">
                <label className={labelCls}>
                  {editingGalleryId !== null ? 'Image file (optional replacement)' : 'Image file *'}
                </label>
                {galleryPreview || galleryExistingImage ? (
                  <div className="rounded-xl overflow-hidden border border-[var(--hairline-strong)] bg-[var(--surface-subtle)]">
                    <div className="aspect-[16/9] max-h-[300px] w-full overflow-hidden bg-black/5">
                      <img
                        src={galleryPreview || galleryExistingImage}
                        alt={galleryForm.title || 'Selected gallery preview'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)]">
                      <div className="min-w-0">
                        <div className="text-[13px] text-[var(--text-primary)] truncate">
                          {galleryImage ? galleryImage.name : 'Current published image'}
                        </div>
                        {galleryImage && (
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {(galleryImage.size / (1024 * 1024)).toFixed(2)} MB
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setMediaPreview({
                              url: galleryPreview || galleryExistingImage,
                              title: galleryForm.title || 'Gallery preview',
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                        {galleryImage ? (
                          <button
                            type="button"
                            onClick={() => setGalleryImage(null)}
                            className="px-3 py-1.5 rounded-lg bg-[var(--surface-subtle)] hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
                          >
                            Remove
                          </button>
                        ) : (
                          <label className="px-3 py-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] hover:border-[var(--accent)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer">
                            Replace
                            <input
                              type="file"
                              accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
                              onChange={(e) => setGalleryImage(e.target.files?.[0] || null)}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--hairline-strong)] hover:border-[var(--accent)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] px-6 py-10 text-center cursor-pointer transition-colors">
                    <ImageIcon className="w-7 h-7 text-[var(--accent)]" />
                    <div className="text-[13.5px] text-[var(--text-primary)]">
                      Click to choose a photo to upload
                    </div>
                    <div className="text-[11.5px] text-[var(--text-muted)] font-light">
                      PNG, JPG, WebP, GIF, or SVG
                    </div>
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
                      onChange={(e) => setGalleryImage(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <label className="inline-flex items-center gap-2.5 text-[13px] text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={galleryForm.is_featured}
                  onChange={(e) => setGalleryForm({ ...galleryForm, is_featured: e.target.checked })}
                  className="w-4 h-4 rounded accent-[var(--accent-deep)] cursor-pointer"
                />
                <span>Feature this photo at the top of the gallery</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={uploadingGallery}
                  className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                >
                  {uploadingGallery
                    ? 'Saving...'
                    : editingGalleryId !== null
                      ? 'Save photo changes →'
                      : 'Publish photo to gallery →'}
                </button>
                {editingGalleryId !== null && (
                  <button
                    type="button"
                    onClick={resetGalleryForm}
                    className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-4 obsidian-surface rounded-2xl p-6 space-y-3">
              <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Before you upload</h2>
              <p className="text-[13px] text-[var(--text-muted)] font-light leading-relaxed">
                Use clear, well-lit landscape photos where possible so they crop cleanly across the public gallery grid. Include accurate event dates and credit the photographer.
              </p>
              <div className="pt-2 border-t border-[var(--hairline)] space-y-1.5 text-[12px] text-[var(--text-secondary)]">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Published photos</span>
                  <span className="font-medium text-[var(--text-primary)]">{galleryItems.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Topics / sections</span>
                  <span className="font-medium text-[var(--text-primary)]">{gallerySections.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Featured</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {galleryItems.filter((item) => item.is_featured === 1).length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="obsidian-surface rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
              <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
                Published gallery photos ({filteredGalleryItems.length})
              </h2>
              {galleryTopicFilter !== 'All' && (
                <Link
                  to={`/gallery/${encodeURIComponent(galleryTopicFilter)}`}
                  className="text-[11px] uppercase tracking-[0.16em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Open public section ↗
                </Link>
              )}
            </div>

            {gallerySections.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGalleryTopicFilter('All')}
                  className={`px-3 py-1.5 rounded-lg text-[10.5px] uppercase tracking-[0.14em] transition cursor-pointer ${
                    galleryTopicFilter === 'All'
                      ? 'bg-[var(--accent-deep)] text-white shadow-sm'
                      : 'bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  All ({galleryItems.length})
                </button>
                {gallerySections.map((sec) => {
                  const active = normalizeTopicKey(galleryTopicFilter) === sec.key;
                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => setGalleryTopicFilter(sec.name)}
                      className={`px-3 py-1.5 rounded-lg text-[10.5px] uppercase tracking-[0.14em] transition cursor-pointer ${
                        active
                          ? 'bg-[var(--accent-deep)] text-white shadow-sm'
                          : 'bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {sec.name} ({sec.items.length})
                    </button>
                  );
                })}
              </div>
            )}

            {filteredGalleryItems.length === 0 ? (
              <div className="py-10 text-center text-[13.5px] text-[var(--text-muted)] font-light">
                {galleryItems.length === 0
                  ? 'No photos have been uploaded yet. Use the form above to add your first image.'
                  : 'No photos found in this topic yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredGalleryItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl overflow-hidden bg-[var(--surface-subtle)] border border-[var(--hairline)] flex flex-col"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#03163b]/10 dark:bg-[#03163b]">
                      {item.image_url && !brokenGalleryIds.has(item.id) ? (
                        <button
                          type="button"
                          onClick={() =>
                            setMediaPreview({
                              url: item.image_url,
                              title: item.title,
                              subtitle: `${item.category} · ${item.photographer || 'RUNSA Media'} · ${formatDisplayDate(item.event_date)}`,
                            })
                          }
                          className="w-full h-full block cursor-pointer group"
                          title="Click to view full image"
                        >
                          <img
                            src={item.image_url}
                            alt={item.title}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenGalleryIds((prev) => new Set(prev).add(item.id))
                            }
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </button>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[var(--text-muted)]">
                          <ImageIcon className="w-6 h-6 text-[var(--gold)]" />
                          <span className="text-[10px] uppercase tracking-[0.14em]">Preview unavailable</span>
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#03163b]/80 text-[#f8fafc] text-[10px] uppercase tracking-[0.14em] backdrop-blur-sm pointer-events-none">
                        {item.category}
                      </span>
                      {item.is_featured === 1 && (
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#e3b83e] text-[#03163b] text-[10px] uppercase tracking-[0.14em] font-medium pointer-events-none">
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex items-start justify-between gap-2 flex-1">
                      <div className="min-w-0 space-y-1">
                        <div className="text-[14px] text-[var(--text-primary)] font-medium truncate">
                          {item.title}
                        </div>
                        <div className="text-[11.5px] text-[var(--text-muted)] font-light truncate">
                          {item.photographer || 'RUNSA Media'} · {formatDisplayDate(item.event_date)}
                        </div>
                        {item.caption && (
                          <p className="text-[12px] text-[var(--text-secondary)] font-light line-clamp-2 pt-0.5">
                            {item.caption}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {item.image_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setMediaPreview({
                                url: item.image_url,
                                title: item.title,
                                subtitle: `${item.category} · ${item.photographer || 'RUNSA Media'} · ${formatDisplayDate(item.event_date)}`,
                              })
                            }
                            className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--accent)] hover:bg-[var(--accent-soft)] cursor-pointer transition-colors"
                            title="View full image"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditGallery(item)}
                          className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                          title="Edit photo"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => api.deleteGalleryItem(item.id).then(loadAll)}
                          className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                          title="Delete photo"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* MANAGE COMPLAINTS */}
      {activeTab === 'complaints' && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              Admin · Student Support
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
              Complaint queue
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              Review incoming student concerns, update resolution statuses, and post official responses.
            </p>
          </div>

          {/* Google Form Configuration Card */}
          <form
            onSubmit={handleSaveGoogleFormUrl}
            className="obsidian-surface rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[var(--hairline)]">
              <div>
                <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
                  Google Form link
                </h2>
                <p className="text-[12.5px] text-[var(--text-muted)] font-light mt-0.5">
                  Paste your official Google Form URL (<code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-[11.5px]">docs.google.com/forms/...</code> embeds directly; <code className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] text-[11.5px]">forms.gle/...</code> opens in a new tab).
                </p>
              </div>
              <Link
                to="/complaints"
                className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
              >
                View complaints page ↗
              </Link>
            </div>

            {googleFormError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[12.5px]">
                {googleFormError}
              </div>
            )}

            {googleFormMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-[12.5px]">
                {googleFormMessage}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="url"
                value={googleFormUrl}
                onChange={(e) => setGoogleFormUrl(e.target.value)}
                placeholder="https://docs.google.com/forms/d/e/.../viewform"
                className={`${inputCls} flex-1`}
              />
              <button
                type="submit"
                disabled={googleFormSaving}
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.16em] px-5 py-2.5 transition-colors cursor-pointer shrink-0 shadow-sm"
              >
                {googleFormSaving ? 'Saving...' : 'Save link'}
              </button>
              {googleFormSavedUrl && (
                <a
                  href={googleFormSavedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.14em] px-4 py-2.5 transition-colors shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open
                </a>
              )}
            </div>
          </form>

          <div className="obsidian-surface rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
                Past portal reports
              </h2>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
                Archive ({complaints.length})
              </span>
            </div>

            {focusComplaintCode && (
              <div className="px-4 py-2.5 rounded-xl bg-[var(--gold-soft)] border border-[var(--gold)]/40 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[var(--text-primary)]">
                <span>
                  Opened from notification link: <strong>{focusComplaintCode}</strong>
                </span>
                {onClearFocusComplaint && (
                  <button
                    type="button"
                    onClick={onClearFocusComplaint}
                    className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            )}

            <div className="space-y-4">
              {complaints.map((c) => {
                const edit = complaintEdits[c.id] || {
                  status: c.status,
                  admin_response: c.admin_response || '',
                };
                const isHighlighted =
                  Boolean(focusComplaintCode) &&
                  c.tracking_code.toUpperCase() === focusComplaintCode;
                return (
                  <div
                    key={c.id}
                    id={`complaint-card-${c.tracking_code.toUpperCase()}`}
                    className={`bg-[var(--surface-subtle)] rounded-2xl p-5 space-y-3 border transition-colors ${
                      isHighlighted
                        ? 'border-[var(--gold)] ring-2 ring-[var(--gold)]/35'
                        : 'border-[var(--hairline)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-serif-editorial text-2xl text-[var(--text-primary)]">{c.subject}</div>
                        <div className="text-[12px] text-[var(--text-muted)] font-light">
                          {c.tracking_code} · {c.category} · {c.student_name}
                          {c.location ? ` · ${c.location}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-[10px] uppercase tracking-[0.2em] font-medium ${
                            c.status === 'Pending' ? 'text-[var(--gold)]' : 'text-[var(--accent)]'
                          }`}
                        >
                          {c.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => api.deleteComplaint(c.id).then(loadAll)}
                          className="p-2 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                          title="Delete complaint"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[13px] text-[var(--text-secondary)] font-light bg-[var(--surface-card-strong)] border border-[var(--hairline)] rounded-xl p-3.5">
                      {c.description}
                    </p>

                    {c.attachment_url && (
                      <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)]">
                        {isPdfUrl(c.attachment_url) ? (
                          <div className="w-12 h-12 rounded-lg bg-[var(--gold-soft)] text-[var(--gold)] flex flex-col items-center justify-center shrink-0">
                            <FileText className="w-4 h-4" />
                            <span className="text-[9px] font-semibold">PDF</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setMediaPreview({
                                url: c.attachment_url,
                                title: c.subject,
                                subtitle: `Attachment · ${c.tracking_code}`,
                              })
                            }
                            className="w-14 h-12 rounded-lg overflow-hidden border border-[var(--hairline)] shrink-0 cursor-pointer"
                          >
                            <img
                              src={c.attachment_url}
                              alt={`Attachment for ${c.subject}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </button>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] text-[var(--text-primary)] font-medium">
                            Submitted attachment
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] truncate">
                            {isPdfUrl(c.attachment_url) ? 'PDF document' : 'Uploaded image'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaPreview({
                              url: c.attachment_url,
                              title: c.subject,
                              subtitle: `Attachment · ${c.tracking_code}`,
                              isPdf: isPdfUrl(c.attachment_url),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[10.5px] uppercase tracking-[0.14em] font-medium cursor-pointer shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                      <select
                        value={edit.status}
                        onChange={(e) =>
                          setComplaintEdits((prev) => ({
                            ...prev,
                            [c.id]: { ...edit, status: e.target.value as Complaint['status'] },
                          }))
                        }
                        className="md:col-span-3 px-3 py-2.5 rounded-xl bg-[var(--surface-select)] border border-[var(--hairline)] text-[12.5px] text-[var(--text-primary)] outline-none"
                      >
                        <option value="Pending">Pending</option>
                        <option value="In Review">In Review</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>

                      <input
                        value={edit.admin_response}
                        onChange={(e) =>
                          setComplaintEdits((prev) => ({
                            ...prev,
                            [c.id]: { ...edit, admin_response: e.target.value },
                          }))
                        }
                        placeholder="Write official RUNSA response..."
                        className="md:col-span-7 px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] focus:bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors"
                      />

                      <button
                        type="button"
                        disabled={savingComplaintId === c.id}
                        onClick={() => handleUpdateComplaint(c.id)}
                        className="md:col-span-2 py-2.5 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors shadow-sm"
                      >
                        {savingComplaintId === c.id
                          ? 'Saving...'
                          : savedComplaintId === c.id
                            ? 'Saved ✓'
                            : 'Save'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* MANAGE STUDENT DIRECTORY */}
      {activeTab === 'directory' && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              Admin · Student Directory
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
              Manage directory content
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              Manage executive records, campus gallery, and map pins.
            </p>
          </div>

          {directoryError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[13px]">
              {directoryError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Association Profile (built into the app) */}
            <div className="obsidian-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Association profile</h2>
                <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--gold)]">Built-in</span>
              </div>
              <p className="text-[12.5px] text-[var(--text-muted)] font-light leading-relaxed">
                This profile is hardcoded directly into the app so it loads instantaneously without fetching from the backend.
              </p>
              <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] p-4 space-y-2.5 text-[12.5px]">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Name</div>
                  <div className="text-[var(--text-primary)]">{assoc.name}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Motto &amp; Session</div>
                  <div className="text-[var(--text-primary)]">{assoc.motto} · {assoc.current_session}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Contact</div>
                  <div className="text-[var(--text-secondary)]">{assoc.contact_email}</div>
                </div>
              </div>
              <Link
                to="/about"
                className="inline-block text-[11px] uppercase tracking-[0.16em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
              >
                View About page ↗
              </Link>
            </div>

            {/* Executive Record */}
            <div className="obsidian-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">
                  {editingExecId !== null ? 'Edit executive record' : 'Add executive record'}
                </h2>
                {editingExecId !== null && (
                  <button
                    type="button"
                    onClick={resetExecForm}
                    className="px-3 py-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel edit
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                <label className={labelCls}>Office</label>
                <input
                  placeholder="e.g. Treasurer"
                  value={execForm.position}
                  onChange={(e) => setExecForm({ ...execForm, position: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelCls}>Full name</label>
                <input
                  placeholder="Executive full name"
                  value={execForm.full_name}
                  onChange={(e) => setExecForm({ ...execForm, full_name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={execForm.tenure_type}
                  onChange={(e) =>
                    setExecForm({ ...execForm, tenure_type: e.target.value as 'current' | 'past' })
                  }
                  className={selectCls}
                >
                  <option value="current">Current</option>
                  <option value="past">Past</option>
                </select>
                <input
                  placeholder="2026/2027"
                  value={execForm.session_year}
                  onChange={(e) => setExecForm({ ...execForm, session_year: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  placeholder="Department"
                  value={execForm.department}
                  onChange={(e) => setExecForm({ ...execForm, department: e.target.value })}
                  className={inputCls}
                />
                <input
                  placeholder="Level (e.g. 400 Level)"
                  value={execForm.level}
                  onChange={(e) => setExecForm({ ...execForm, level: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  placeholder="Faculty"
                  value={execForm.faculty}
                  onChange={(e) => setExecForm({ ...execForm, faculty: e.target.value })}
                  className={inputCls}
                />
                <input
                  placeholder="Email (optional)"
                  value={execForm.email}
                  onChange={(e) => setExecForm({ ...execForm, email: e.target.value })}
                  className={inputCls}
                />
              </div>
              <textarea
                rows={2}
                placeholder="Short bio (optional)"
                value={execForm.bio}
                onChange={(e) => setExecForm({ ...execForm, bio: e.target.value })}
                className={inputCls}
              />
              {(execPhotoPreview || execExistingPhoto) && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)]">
                  <button
                    type="button"
                    onClick={() =>
                      setMediaPreview({
                        url: execPhotoPreview || execExistingPhoto,
                        title: execForm.full_name || 'Executive photo',
                        subtitle: execForm.position,
                      })
                    }
                    className="w-12 h-14 rounded-lg overflow-hidden border border-[var(--hairline-strong)] shrink-0 cursor-pointer"
                  >
                    <img
                      src={execPhotoPreview || execExistingPhoto}
                      alt={execForm.full_name || 'Executive preview'}
                      className="w-full h-full object-cover object-top"
                    />
                  </button>
                  <div className="min-w-0 flex-1 text-[12px] text-[var(--text-secondary)] truncate">
                    {execPhoto ? `New photo: ${execPhoto.name}` : 'Current uploaded photo'}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setMediaPreview({
                        url: execPhotoPreview || execExistingPhoto,
                        title: execForm.full_name || 'Executive photo',
                        subtitle: execForm.position,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] uppercase tracking-[0.14em] cursor-pointer shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </button>
                </div>
              )}
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => setExecPhoto(e.target.files?.[0] || null)}
                className="text-[12px] text-[var(--text-muted)]"
              />
            </div>
          </div>

          {/* Save & Back Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveDirectory}
              className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
            >
              {editingExecId !== null || editingLandmarkId !== null
                ? 'Save edited record →'
                : 'Save directory changes →'}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer"
            >
              Back to admin
            </button>
          </div>

          {/* Existing Executives & Map Pins Quick Manager */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
            <div className="obsidian-surface rounded-2xl max-h-[420px] overflow-y-auto editorial-scroll">
              <div className="px-5 py-3.5 font-serif-editorial text-2xl text-[var(--text-primary)] sticky top-0 bg-[var(--surface-card-strong)] border-b border-[var(--hairline)] z-10">
                Executives ({executives.length})
              </div>
              <div className="px-4 py-4 space-y-2">
                {executives.map((ex) => (
                  <div
                    key={ex.id}
                    className="px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {ex.photo_url ? (
                        <button
                          type="button"
                          onClick={() =>
                            setMediaPreview({
                              url: ex.photo_url,
                              title: ex.full_name,
                              subtitle: `${ex.position} · ${ex.session_year}`,
                            })
                          }
                          className="w-11 h-12 rounded-lg overflow-hidden border border-[var(--hairline-strong)] shrink-0 cursor-pointer hover:opacity-90 transition"
                          title="View executive photo"
                        >
                          <img
                            src={ex.photo_url}
                            alt={ex.full_name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-top"
                          />
                        </button>
                      ) : null}
                      <div className="min-w-0">
                        <div className="text-[13.5px] text-[var(--text-primary)] truncate">
                          {ex.full_name} · <span className="text-[var(--accent)]">{ex.position}</span>
                        </div>
                        <div className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                          {ex.tenure_type} ({ex.session_year})
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditExec(ex)}
                        className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                        title="Edit executive"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const fd = new FormData();
                          fd.append('tenure_type', ex.tenure_type === 'current' ? 'past' : 'current');
                          api.updateExecutive(ex.id, fd).then(loadAll);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] hover:opacity-90 text-[10px] uppercase tracking-[0.14em] text-[var(--accent)] font-medium cursor-pointer transition-colors"
                      >
                        Mark {ex.tenure_type === 'current' ? 'Past' : 'Current'}
                      </button>
                      <button
                        type="button"
                        onClick={() => api.deleteExecutive(ex.id).then(loadAll)}
                        className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                        title="Delete executive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="obsidian-surface rounded-2xl max-h-[420px] overflow-y-auto editorial-scroll">
              <div className="px-5 py-3.5 font-serif-editorial text-2xl text-[var(--text-primary)] sticky top-0 bg-[var(--surface-card-strong)] border-b border-[var(--hairline)] flex items-center justify-between z-10">
                <span>
                  {editingLandmarkId !== null
                    ? 'Edit Map Pin'
                    : `OpenStreetMap Pins (${landmarks.length})`}
                </span>
                {editingLandmarkId !== null ? (
                  <button
                    type="button"
                    onClick={resetLandmarkForm}
                    className="font-sans-ui text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                ) : (
                  <Plus className="w-4 h-4 text-[var(--accent)]" />
                )}
              </div>
              <div className="p-4 bg-[var(--surface-subtle)] border border-[var(--hairline)] grid grid-cols-2 gap-2.5 mx-4 my-3 rounded-xl">
                <input
                  placeholder="Landmark name"
                  value={landmarkForm.name}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, name: e.target.value })}
                  className="col-span-2 px-3 py-2 rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
                <input
                  placeholder="Lat (7.6812)"
                  value={landmarkForm.latitude}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, latitude: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
                <input
                  placeholder="Lng (4.4583)"
                  value={landmarkForm.longitude}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, longitude: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
                <input
                  placeholder="Category (e.g. Academic)"
                  value={landmarkForm.category}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, category: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
                <input
                  placeholder="Opening hours"
                  value={landmarkForm.hours}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, hours: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
                <input
                  placeholder="Short description"
                  value={landmarkForm.description}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, description: e.target.value })}
                  className="col-span-2 px-3 py-2 rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
              </div>
              <div className="px-4 pb-4 space-y-2">
                {landmarks.map((lm) => (
                  <div
                    key={lm.id}
                    className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] text-[var(--text-primary)] truncate">{lm.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)] font-light truncate">
                        {lm.category} · {lm.latitude}, {lm.longitude}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditLandmark(lm)}
                        className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                        title="Edit landmark"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => api.deleteLandmark(lm.id).then(loadAll)}
                        className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                        title="Delete landmark"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Campus Gallery Quick Manager */}
          <div className="obsidian-surface rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">
                Campus gallery ({galleryItems.length})
              </h2>
              <Link
                to="/gallery"
                className="text-[11px] uppercase tracking-[0.16em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
              >
                Open gallery ↗
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 items-center">
              <input
                placeholder="Photo note (optional)"
                value={galleryForm.title}
                onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                className={inputCls}
              />
              <GalleryTopicField
                value={galleryForm.category}
                onChange={(val) => setGalleryForm({ ...galleryForm, category: val })}
                galleryItems={galleryItems}
                events={events}
                selectClassName={selectCls}
                inputClassName={inputCls}
              />
              <input
                placeholder="Short caption"
                value={galleryForm.caption}
                onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })}
                className={inputCls}
              />
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
                onChange={(e) => setGalleryImage(e.target.files?.[0] || null)}
                className="text-[12px] text-[var(--text-muted)]"
              />
              <button
                type="button"
                disabled={uploadingGallery}
                onClick={() => handlePublishGallery()}
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition-colors cursor-pointer"
              >
                {uploadingGallery ? 'Uploading...' : 'Upload photo'}
              </button>
            </div>
            {galleryError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[12.5px]">
                {galleryError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {galleryItems.map((item) => (
                <div
                  key={item.id}
                  className="px-3 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {item.image_url && (
                      <button
                        type="button"
                        onClick={() =>
                          setMediaPreview({
                            url: item.image_url,
                            title: item.title,
                            subtitle: `${item.category} · ${item.photographer || 'RUNSA Media'}`,
                          })
                        }
                        className="w-12 h-10 rounded-lg overflow-hidden border border-[var(--hairline-strong)] shrink-0 cursor-pointer"
                        title="View photo"
                      >
                        <img
                          src={item.image_url}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    )}
                    <div className="min-w-0">
                      <div className="text-[13px] text-[var(--text-primary)] truncate">{item.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">{item.category}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditGallery(item)}
                      className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors"
                      title="Edit photo"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => api.deleteGalleryItem(item.id).then(loadAll)}
                      className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                      title="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* MANAGE ADMINS (Main Admin Only) */}
      {activeTab === 'admins' && (
        isMainAdmin ? (
          <AdminAccountsPanel />
        ) : (
          <div className="obsidian-surface rounded-2xl p-8 space-y-3 text-center">
            <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
              Main admin access required
            </h2>
            <p className="text-[14px] text-[var(--text-muted)] font-light">
              Only the main administrator can add, update, or remove admin accounts.
            </p>
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
            >
              Back to overview
            </button>
          </div>
        )
      )}

      {/* PUBLICATION CONFIRMATION */}
      {activeTab === 'confirmation' && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]">
              Admin · Confirmation
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-[var(--text-primary)]">
              Publication complete
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              Your updates have been saved to the RUNSA portal database.
            </p>
          </div>

          <div className="obsidian-surface rounded-2xl p-7 sm:p-9 space-y-5">
            <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--gold)] block font-medium">
              ✓ Published
            </span>

            <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[var(--text-primary)]">
              {confirmMessage.title}
            </h2>

            <p className="text-[15px] text-[var(--text-muted)] font-light">{confirmMessage.detail}</p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/memos"
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors shadow-sm"
              >
                View bulletin ↗
              </Link>
              <Link
                to="/events"
                className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors"
              >
                View events ↗
              </Link>
              <button
                type="button"
                onClick={() => onTabChange('overview')}
                className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
              >
                Back to admin
              </button>
            </div>
          </div>
        </>
      )}

      {/* Full-Size Uploaded Image / PDF Viewer Modal */}
      {mediaPreview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={mediaPreview.title}
          onClick={() => setMediaPreview(null)}
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[var(--surface-card-strong)] border border-[var(--hairline-strong)] overflow-hidden flex flex-col shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-serif-editorial text-xl text-[var(--text-primary)] truncate">
                  {mediaPreview.title}
                </div>
                {mediaPreview.subtitle && (
                  <div className="text-[11.5px] text-[var(--text-muted)] truncate">
                    {mediaPreview.subtitle}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={mediaPreview.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-primary)] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open
                </a>
                <button
                  type="button"
                  onClick={() => setMediaPreview(null)}
                  aria-label="Close preview"
                  className="p-2 rounded-lg bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 bg-[#03163b]/5 dark:bg-black/40 flex-1 overflow-auto flex items-center justify-center min-h-[260px]">
              {mediaPreview.isPdf ? (
                <iframe
                  src={mediaPreview.url}
                  title={mediaPreview.title}
                  className="w-full h-[68vh] rounded-xl bg-white border border-[var(--hairline)]"
                />
              ) : (
                <img
                  src={mediaPreview.url}
                  alt={mediaPreview.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[72vh] rounded-xl object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
