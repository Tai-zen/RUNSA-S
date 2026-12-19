import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  FileUp,
  Image as ImageIcon,
  Lock,
  LogOut,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react';
import { api, tryDirectSupabaseUpload } from '../api';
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
  | 'confirmation';

interface AdminPageProps {
  isAdmin: boolean;
  adminEmail?: string;
  activeTab: AdminView;
  onTabChange: (tab: AdminView) => void;
  onAuthChange: (authenticated: boolean, email?: string) => void;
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
  adminEmail,
  activeTab,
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
  const [confirmMessage, setConfirmMessage] = useState({
    title: 'Changes published',
    detail: 'Your update is now live on the student facing RUNSA portal.',
  });

  // Memo / Flyer upload form
  const [memoTitle, setMemoTitle] = useState('');
  const [memoCategory, setMemoCategory] = useState('Official Memo');
  const [memoRef, setMemoRef] = useState('');
  const [memoIssuer, setMemoIssuer] = useState('Office of the General Secretary');
  const [memoSummary, setMemoSummary] = useState('');
  const [memoDate, setMemoDate] = useState(new Date().toISOString().slice(0, 10));
  const [memoPinned, setMemoPinned] = useState(false);
  const [memoFile, setMemoFile] = useState<File | null>(null);
  const [publishingMemo, setPublishingMemo] = useState(false);

  // Event form
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] = useState('RUNSA Week');
  const [eventDate, setEventDate] = useState('2026-12-28');
  const [eventTime, setEventTime] = useState('4:00 PM');
  const [eventVenue, setEventVenue] = useState('University Main Auditorium');
  const [eventOrganizer, setEventOrganizer] = useState('RUNSA Executive Council');
  const [eventDescription, setEventDescription] = useState('');
  const [eventBanner, setEventBanner] = useState<File | null>(null);
  const [publishingEvent, setPublishingEvent] = useState(false);

  // Complaint edits
  const [complaintEdits, setComplaintEdits] = useState<
    Record<number, { status: Complaint['status']; admin_response: string }>
  >({});

  // Directory forms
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

  const [landmarkForm, setLandmarkForm] = useState({
    name: '',
    category: 'Academic',
    latitude: '7.6812',
    longitude: '4.4583',
    description: '',
    hours: 'Mon to Fri: 8:00 AM to 5:00 PM',
  });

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
  const [galleryError, setGalleryError] = useState('');
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [brokenGalleryIds, setBrokenGalleryIds] = useState<Set<number>>(() => new Set());
  const [memoError, setMemoError] = useState('');
  const [eventError, setEventError] = useState('');
  const [directoryError, setDirectoryError] = useState('');

  useEffect(() => {
    if (!galleryImage) {
      setGalleryPreview('');
      return;
    }
    const url = URL.createObjectURL(galleryImage);
    setGalleryPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [galleryImage]);

  const loadAll = async () => {
    try {
      const [ex, me, ev, cp, lm, gl] = await Promise.all([
        api.getExecutives(),
        api.getMemos(),
        api.getEvents(),
        api.getComplaints(),
        api.getLandmarks(),
        api.getGallery(),
      ]);
      setExecutives(ex);
      setMemos(me);
      setEvents(ev);
      setComplaints(cp);
      setLandmarks(lm);
      setGalleryItems(gl);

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

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = needsSetup
        ? await api.setupAdmin(loginEmail, loginPassword)
        : await api.login(loginEmail, loginPassword);
      setNeedsSetup(false);
      onAuthChange(true, res.email);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await api.logout();
    onAuthChange(false, undefined);
  };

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

  const switchToMemoOrFlyer = (type: 'memo' | 'flyer') => {
    setMemoCategory(type === 'flyer' ? 'Event Flyer' : 'Official Memo');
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

      if (directUrl && preparedFile) {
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

      setMemoTitle('');
      setMemoRef('');
      setMemoSummary('');
      setMemoFile(null);
      setMemoPinned(false);
      await loadAll();
      setConfirmMessage({
        title: `${memoCategory} published`,
        detail: 'Students can now read and download this notice from the Campus Bulletin.',
      });
      onTabChange('confirmation');
    } catch (err) {
      setMemoError(err instanceof Error ? err.message : 'Failed to publish notice.');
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

      if (directUrl) {
        await api.createEvent({
          title: eventTitle,
          category: eventCategory,
          event_date: eventDate,
          start_time: eventTime,
          venue: eventVenue,
          organizer: eventOrganizer,
          description: eventDescription,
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
        if (preparedBanner) fd.append('banner', preparedBanner);
        await api.createEvent(fd);
      }

      setEventTitle('');
      setEventDescription('');
      setEventBanner(null);
      await loadAll();
      setConfirmMessage({
        title: 'Campus event published',
        detail: 'Your event is now live on the student Events calendar.',
      });
      onTabChange('confirmation');
    } catch (err) {
      setEventError(err instanceof Error ? err.message : 'Failed to publish event.');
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

        if (directUrl) {
          await api.createExecutive({ ...execForm, photo_url: directUrl });
        } else {
          const fd = new FormData();
          Object.entries(execForm).forEach(([k, v]) => fd.append(k, v));
          if (preparedPhoto) fd.append('photo', preparedPhoto);
          await api.createExecutive(fd);
        }
        setExecForm({ ...execForm, full_name: '', position: '', department: '', bio: '', email: '' });
        setExecPhoto(null);
      }
      if (landmarkForm.name.trim() && landmarkForm.description.trim()) {
        await api.createLandmark({
          ...landmarkForm,
          latitude: Number(landmarkForm.latitude),
          longitude: Number(landmarkForm.longitude),
        });
        setLandmarkForm({ ...landmarkForm, name: '', description: '' });
      }
      if (galleryForm.title.trim() && galleryImage) {
        const preparedImg = await prepareFileForUpload(galleryImage);
        const directUrl = await tryDirectSupabaseUpload(preparedImg, 'gallery');
        if (directUrl) {
          await api.createGalleryItem({
            title: galleryForm.title.trim(),
            category: galleryForm.category,
            caption: galleryForm.caption.trim(),
            photographer: galleryForm.photographer.trim() || 'RUNSA Media',
            event_date: galleryForm.event_date,
            is_featured: galleryForm.is_featured ? '1' : '0',
            image_url: directUrl,
          });
        } else {
          const fd = new FormData();
          fd.append('title', galleryForm.title.trim());
          fd.append('category', galleryForm.category);
          fd.append('caption', galleryForm.caption.trim());
          fd.append('photographer', galleryForm.photographer.trim() || 'RUNSA Media');
          fd.append('event_date', galleryForm.event_date);
          fd.append('is_featured', galleryForm.is_featured ? '1' : '0');
          fd.append('image', preparedImg);
          await api.createGalleryItem(fd);
        }
        setGalleryForm({ ...galleryForm, title: '', caption: '' });
        setGalleryImage(null);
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
    if (!galleryForm.title.trim() || !galleryImage) {
      setGalleryError('Please provide both a photo title and an image file.');
      return;
    }
    setGalleryError('');
    setUploadingGallery(true);
    try {
      const preparedImg = await prepareFileForUpload(galleryImage);
      const directUrl = await tryDirectSupabaseUpload(preparedImg, 'gallery');

      if (directUrl) {
        await api.createGalleryItem({
          title: galleryForm.title.trim(),
          category: galleryForm.category,
          caption: galleryForm.caption.trim(),
          photographer: galleryForm.photographer.trim() || 'RUNSA Media',
          event_date: galleryForm.event_date,
          is_featured: galleryForm.is_featured ? '1' : '0',
          image_url: directUrl,
        });
      } else {
        const fd = new FormData();
        fd.append('title', galleryForm.title.trim());
        fd.append('category', galleryForm.category);
        fd.append('caption', galleryForm.caption.trim());
        fd.append('photographer', galleryForm.photographer.trim() || 'RUNSA Media');
        fd.append('event_date', galleryForm.event_date);
        fd.append('is_featured', galleryForm.is_featured ? '1' : '0');
        fd.append('image', preparedImg);
        await api.createGalleryItem(fd);
      }

      setGalleryForm({
        title: '',
        category: galleryForm.category,
        caption: '',
        photographer: 'RUNSA Media',
        event_date: new Date().toISOString().slice(0, 10),
        is_featured: false,
      });
      setGalleryImage(null);
      await loadAll();
      if (e) {
        setConfirmMessage({
          title: 'Photo added to gallery',
          detail: 'Your uploaded image is now live in the RUNSA Campus Gallery.',
        });
        onTabChange('confirmation');
      }
    } catch (err) {
      setGalleryError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleUpdateComplaint = async (id: number) => {
    const edit = complaintEdits[id];
    if (!edit) return;
    await api.updateComplaint(id, edit);
    await loadAll();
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
              {activeTab === 'upload-flyer' ? 'Upload a flyer' : 'Upload a memo or flyer'}
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              {activeTab === 'upload-flyer'
                ? 'Publish an image flyer directly to the student bulletin.'
                : 'Add a PDF memo or image flyer to the student bulletin.'}
            </p>
          </div>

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

              <label className="bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] rounded-xl p-5 flex items-center justify-between gap-4 cursor-pointer transition-colors">
                <div className="flex items-center gap-3">
                  <FileUp className="w-5 h-5 text-[var(--accent)]" />
                  <div>
                    <div className="text-[14px] text-[var(--text-primary)]">
                      {memoFile ? `✓ ${memoFile.name}` : 'Select PDF memo or image flyer'}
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

                <button
                  type="submit"
                  disabled={publishingMemo}
                  className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                >
                  {publishingMemo ? 'Publishing...' : 'Publish to bulletin →'}
                </button>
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
                  className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[14px] text-[var(--text-primary)]">{m.title}</div>
                    <div className="text-[12px] text-[var(--text-muted)] font-light">
                      {m.category} · {formatDisplayDate(m.published_date)} {m.file_name ? `· ${m.file_name}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => api.updateMemo(m.id, { is_pinned: m.is_pinned ? 0 : 1 }).then(loadAll)}
                      className={`p-2 rounded-lg cursor-pointer transition-colors ${
                        m.is_pinned
                          ? 'bg-[var(--gold-soft)] text-[var(--gold)]'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)]'
                      }`}
                      title="Toggle pin"
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => api.deleteMemo(m.id).then(loadAll)}
                      className="p-2 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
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
              Add an event
            </h1>
            <p className="text-[15px] text-[var(--text-muted)] font-light">
              Create a calendar listing students can view from the hub.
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

              <label className="inline-flex items-center gap-2 text-[12px] text-[var(--gold)] cursor-pointer hover:text-[var(--text-primary)] transition-colors">
                <FileUp className="w-4 h-4" />
                <span>{eventBanner ? eventBanner.name : 'Upload event banner image (optional)'}</span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
                  onChange={(e) => setEventBanner(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <div>
                <button
                  type="submit"
                  disabled={publishingEvent}
                  className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                >
                  {publishingEvent ? 'Publishing...' : 'Publish event →'}
                </button>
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
                  className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[14px] text-[var(--text-primary)]">{ev.title}</div>
                    <div className="text-[12px] text-[var(--text-muted)] font-light">
                      {formatDisplayDate(ev.event_date)} · {ev.start_time} · {ev.venue} · {ev.rsvp_count} RSVPs
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => api.deleteEvent(ev.id).then(loadAll)}
                    className="p-2 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                    title="Delete event"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
              <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
                Upload new photo
              </h2>

              {galleryError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[13px]">
                  {galleryError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className={labelCls}>Photo title *</label>
                  <input
                    required
                    value={galleryForm.title}
                    onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                    placeholder="e.g., Freshers Orientation Convocation"
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Category</label>
                  <select
                    value={galleryForm.category}
                    onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                    className={selectCls}
                  >
                    <option value="Campus Life">Campus Life</option>
                    <option value="RUNSA Week">RUNSA Week</option>
                    <option value="Leadership">Leadership</option>
                    <option value="Sports">Sports</option>
                    <option value="Academics & Research">Academics &amp; Research</option>
                  </select>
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
                <label className={labelCls}>Image file *</label>
                {galleryPreview ? (
                  <div className="rounded-xl overflow-hidden border border-[var(--hairline-strong)] bg-[var(--surface-subtle)]">
                    <div className="aspect-[16/9] max-h-[300px] w-full overflow-hidden bg-black/5">
                      <img
                        src={galleryPreview}
                        alt={galleryForm.title || 'Selected gallery preview'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="px-4 py-3 flex items-center justify-between gap-3 border-t border-[var(--hairline)]">
                      <div className="min-w-0">
                        <div className="text-[13px] text-[var(--text-primary)] truncate">
                          {galleryImage?.name}
                        </div>
                        {galleryImage && (
                          <div className="text-[11px] text-[var(--text-muted)]">
                            {(galleryImage.size / (1024 * 1024)).toFixed(2)} MB
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setGalleryImage(null)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--surface-subtle)] hover:bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer shrink-0"
                      >
                        Remove
                      </button>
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

              <div>
                <button
                  type="submit"
                  disabled={uploadingGallery}
                  className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-60 text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                >
                  {uploadingGallery ? 'Uploading...' : 'Publish photo to gallery →'}
                </button>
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
                  <span className="text-[var(--text-muted)]">Featured</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {galleryItems.filter((item) => item.is_featured === 1).length}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="obsidian-surface rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4 pb-2 border-b border-[var(--hairline)]">
              <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
                Published gallery photos ({galleryItems.length})
              </h2>
            </div>

            {galleryItems.length === 0 ? (
              <div className="py-10 text-center text-[13.5px] text-[var(--text-muted)] font-light">
                No photos have been uploaded yet. Use the form above to add your first image.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {galleryItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl overflow-hidden bg-[var(--surface-subtle)] border border-[var(--hairline)] flex flex-col"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#03163b]/10 dark:bg-[#03163b]">
                      {item.image_url && !brokenGalleryIds.has(item.id) ? (
                        <img
                          src={item.image_url}
                          alt={item.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenGalleryIds((prev) => new Set(prev).add(item.id))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[var(--text-muted)]">
                          <ImageIcon className="w-6 h-6 text-[var(--gold)]" />
                          <span className="text-[10px] uppercase tracking-[0.14em]">Preview unavailable</span>
                        </div>
                      )}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#03163b]/80 text-[#f8fafc] text-[10px] uppercase tracking-[0.14em] backdrop-blur-sm">
                        {item.category}
                      </span>
                      {item.is_featured === 1 && (
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#e3b83e] text-[#03163b] text-[10px] uppercase tracking-[0.14em] font-medium">
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="p-4 flex items-start justify-between gap-3 flex-1">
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
                      <button
                        type="button"
                        onClick={() => api.deleteGalleryItem(item.id).then(loadAll)}
                        className="p-2 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors shrink-0"
                        title="Delete photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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

          <div className="obsidian-surface rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-2 border-b border-[var(--hairline)]">
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Incoming reports</h2>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[var(--accent)]">
                Live Queue ({complaints.length})
              </span>
            </div>

            <div className="space-y-4">
              {complaints.map((c) => {
                const edit = complaintEdits[c.id] || {
                  status: c.status,
                  admin_response: c.admin_response || '',
                };
                return (
                  <div
                    key={c.id}
                    className="bg-[var(--surface-subtle)] border border-[var(--hairline)] rounded-2xl p-5 space-y-3"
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
                        onClick={() => handleUpdateComplaint(c.id)}
                        className="md:col-span-2 py-2.5 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors shadow-sm"
                      >
                        Save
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
              <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Add executive record</h2>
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
              <input
                placeholder="Department"
                value={execForm.department}
                onChange={(e) => setExecForm({ ...execForm, department: e.target.value })}
                className={inputCls}
              />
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
              Save directory changes →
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
            <div className="obsidian-surface rounded-2xl max-h-[380px] overflow-y-auto editorial-scroll">
              <div className="px-5 py-3.5 font-serif-editorial text-2xl text-[var(--text-primary)] sticky top-0 bg-[var(--surface-card-strong)] border-b border-[var(--hairline)]">
                Executives ({executives.length})
              </div>
              <div className="px-4 py-4 space-y-2">
                {executives.map((ex) => (
                  <div
                    key={ex.id}
                    className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-[13.5px] text-[var(--text-primary)]">
                        {ex.full_name} · <span className="text-[var(--accent)]">{ex.position}</span>
                      </div>
                      <div className="text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        {ex.tenure_type} ({ex.session_year})
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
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
                        className="p-1.5 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="obsidian-surface rounded-2xl max-h-[380px] overflow-y-auto editorial-scroll">
              <div className="px-5 py-3.5 font-serif-editorial text-2xl text-[var(--text-primary)] sticky top-0 bg-[var(--surface-card-strong)] border-b border-[var(--hairline)] flex items-center justify-between">
                <span>OpenStreetMap Pins ({landmarks.length})</span>
                <Plus className="w-4 h-4 text-[var(--accent)]" />
              </div>
              <div className="p-4 bg-[var(--surface-subtle)] border border-[var(--hairline)] grid grid-cols-2 gap-2.5 mx-4 my-3 rounded-xl">
                <input
                  placeholder="New landmark name"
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
                    <div>
                      <div className="text-[13px] text-[var(--text-primary)]">{lm.name}</div>
                      <div className="text-[11px] text-[var(--text-muted)] font-light">
                        {lm.category} · {lm.latitude}, {lm.longitude}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => api.deleteLandmark(lm.id).then(loadAll)}
                      className="p-1.5 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
                placeholder="Photo title"
                value={galleryForm.title}
                onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })}
                className={inputCls}
              />
              <select
                value={galleryForm.category}
                onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
                className={selectCls}
              >
                <option value="Campus Life">Campus Life</option>
                <option value="RUNSA Week">RUNSA Week</option>
                <option value="Leadership">Leadership</option>
                <option value="Sports">Sports</option>
                <option value="Academics & Research">Academics &amp; Research</option>
              </select>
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
                  className="px-4 py-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] text-[var(--text-primary)] truncate">{item.title}</div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">{item.category}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => api.deleteGalleryItem(item.id).then(loadAll)}
                    className="p-1.5 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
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
    </div>
  );
}
