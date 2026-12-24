import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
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
import { RunsaCrestSpinner, RunsaLoadingOverlay } from '../components/RunsaLoader';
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

const RUN_FACULTIES = [
  'Faculty of Basic Medical Sciences',
  'Faculty of Built Environment Studies',
  'Faculty of Computing & Digital Technologies',
  'Faculty of Engineering & Technology',
  'Faculty of Humanities',
  'Faculty of Law',
  'Faculty of Management Sciences',
  'Faculty of Natural Sciences',
  'Faculty of Social Sciences',
];

const RUN_LEVELS = [
  '100 Level',
  '200 Level',
  '300 Level',
  '400 Level',
  '500 Level',
  '600 Level',
  'Postgraduate',
];

interface QueuedMemo {
  queueId: string;
  title: string;
  category: string;
  reference_code: string;
  issued_by: string;
  summary: string;
  published_date: string;
  is_pinned: boolean;
  file: File | null;
  previewUrl: string;
  isPdf: boolean;
}

interface QueuedEvent {
  queueId: string;
  title: string;
  category: string;
  event_date: string;
  start_time: string;
  venue: string;
  organizer: string;
  description: string;
  is_featured: boolean;
  banner: File | null;
  previewUrl: string;
}

interface QueuedGalleryItem {
  queueId: string;
  file: File;
  previewUrl: string;
  title: string;
  category: string;
  caption: string;
  photographer: string;
  event_date: string;
  is_featured: boolean;
}

interface QueuedExecutive {
  queueId: string;
  full_name: string;
  position: string;
  tenure_type: 'current' | 'past';
  session_year: string;
  faculty: string;
  department: string;
  level: string;
  bio: string;
  email: string;
  photo: File | null;
  previewUrl: string;
}

interface QueuedLandmark {
  queueId: string;
  name: string;
  category: string;
  latitude: string;
  longitude: string;
  description: string;
  hours: string;
}

const makeQueueId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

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
  const [contactForm, setContactForm] = useState({
    secretariat_address: ASSOCIATION_PROFILE.secretariat_address,
    contact_email: ASSOCIATION_PROFILE.contact_email,
    contact_phone: ASSOCIATION_PROFILE.contact_phone,
    office_hours: ASSOCIATION_PROFILE.office_hours,
  });
  const [savingContact, setSavingContact] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactMessage, setContactMessage] = useState('');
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
  const [memoQueue, setMemoQueue] = useState<QueuedMemo[]>([]);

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
  const [eventQueue, setEventQueue] = useState<QueuedEvent[]>([]);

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
    faculty: '',
    department: '',
    level: '',
    bio: '',
    email: '',
  });
  const [execPhoto, setExecPhoto] = useState<File | null>(null);
  const [execPhotoPreview, setExecPhotoPreview] = useState('');
  const [execExistingPhoto, setExecExistingPhoto] = useState('');
  const [execQueue, setExecQueue] = useState<QueuedExecutive[]>([]);

  const [editingLandmarkId, setEditingLandmarkId] = useState<number | null>(null);
  const [landmarkForm, setLandmarkForm] = useState({
    name: '',
    category: 'Academic',
    latitude: '7.6812',
    longitude: '4.4583',
    description: '',
    hours: 'Mon to Fri: 8:00 AM to 5:00 PM',
  });
  const [landmarkQueue, setLandmarkQueue] = useState<QueuedLandmark[]>([]);
  const [savingDirectory, setSavingDirectory] = useState(false);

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
  const [galleryQueue, setGalleryQueue] = useState<QueuedGalleryItem[]>([]);
  const [galleryError, setGalleryError] = useState('');
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [brokenGalleryIds, setBrokenGalleryIds] = useState<Set<number>>(() => new Set());
  const [galleryTopicFilter, setGalleryTopicFilter] = useState<string>('All');
  const [memoError, setMemoError] = useState('');
  const [eventError, setEventError] = useState('');
  const [directoryError, setDirectoryError] = useState('');
  const [savingComplaintId, setSavingComplaintId] = useState<number | null>(null);
  const [savedComplaintId, setSavedComplaintId] = useState<number | null>(null);
  const [busyActionKey, setBusyActionKey] = useState<string | null>(null);

  // Ref lock prevents duplicate submissions from rapid double-clicks
  const actionLockRef = useRef(false);
  const [loaderState, setLoaderState] = useState<{
    visible: boolean;
    label: string;
    detail: string;
    progress: { current: number; total: number } | null;
  }>({
    visible: false,
    label: 'Saving to RUNSA Portal...',
    detail: 'Please wait while your changes are uploaded.',
    progress: null,
  });

  const showLoader = (
    label: string,
    detail: string,
    progress: { current: number; total: number } | null = null
  ) => setLoaderState({ visible: true, label, detail, progress });

  const hideLoader = () =>
    setLoaderState((prev) => ({ ...prev, visible: false, progress: null }));

  const isAnyBusy =
    publishingMemo ||
    publishingEvent ||
    uploadingGallery ||
    savingDirectory ||
    savingContact ||
    googleFormSaving ||
    savingComplaintId !== null ||
    busyActionKey !== null;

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
      const [ex, me, ev, cp, lm, gl, formCfg, assocRes] = await Promise.all([
        api.getExecutives(),
        api.getMemos(),
        api.getEvents(),
        api.getComplaints(),
        api.getLandmarks(),
        api.getGallery(),
        api.getComplaintFormUrl().catch(() => null),
        api.getAssociation().catch(() => null),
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
      if (assocRes) {
        setContactForm({
          secretariat_address: assocRes.secretariat_address || ASSOCIATION_PROFILE.secretariat_address,
          contact_email: assocRes.contact_email || ASSOCIATION_PROFILE.contact_email,
          contact_phone: assocRes.contact_phone || ASSOCIATION_PROFILE.contact_phone,
          office_hours: assocRes.office_hours || ASSOCIATION_PROFILE.office_hours,
        });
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
    if (actionLockRef.current || loggingIn) return;
    actionLockRef.current = true;
    setLoginError('');
    setLoggingIn(true);
    showLoader(
      needsSetup ? 'Creating admin account...' : 'Signing in...',
      'Verifying credentials with the RUNSA Portal.'
    );
    try {
      const res = needsSetup
        ? await api.setupAdmin(loginEmail, loginPassword)
        : await api.login(loginEmail, loginPassword);
      setNeedsSetup(false);
      onAuthChange(true, res.email, Boolean(res.isMainAdmin));
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      actionLockRef.current = false;
      setLoggingIn(false);
      hideLoader();
    }
  };

  const handleLogout = async () => {
    if (actionLockRef.current) return;
    actionLockRef.current = true;
    showLoader('Signing out...', 'Closing your RUNSA admin session.');
    try {
      await api.logout();
      onAuthChange(false, undefined, false);
    } finally {
      actionLockRef.current = false;
      hideLoader();
    }
  };

  const handleSaveGoogleFormUrl = async (e: FormEvent) => {
    e.preventDefault();
    if (actionLockRef.current || isAnyBusy) return;
    actionLockRef.current = true;
    setGoogleFormError('');
    setGoogleFormMessage('');
    setGoogleFormSaving(true);
    showLoader('Saving Google Form link...', 'Updating the live Complaints page link.');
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
      actionLockRef.current = false;
      setGoogleFormSaving(false);
      hideLoader();
    }
  };

  const handleSaveContactDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (actionLockRef.current || isAnyBusy) return;
    actionLockRef.current = true;
    setContactError('');
    setContactMessage('');
    setSavingContact(true);
    showLoader('Saving contact details...', 'Updating the About and Complaints pages.');
    try {
      const updated = await api.updateAssociation({
        secretariat_address: contactForm.secretariat_address.trim(),
        contact_email: contactForm.contact_email.trim(),
        contact_phone: contactForm.contact_phone.trim(),
        office_hours: contactForm.office_hours.trim(),
      });
      setContactForm({
        secretariat_address: updated.secretariat_address || '',
        contact_email: updated.contact_email || '',
        contact_phone: updated.contact_phone || '',
        office_hours: updated.office_hours || '',
      });
      setContactMessage('Contact details saved. They are now live on the About and Complaints pages.');
    } catch (err) {
      setContactError(err instanceof Error ? err.message : 'Unable to save contact details.');
    } finally {
      actionLockRef.current = false;
      setSavingContact(false);
      hideLoader();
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
        <RunsaLoadingOverlay
          visible={loaderState.visible}
          label={loaderState.label}
          detail={loaderState.detail}
          progress={loaderState.progress}
        />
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
              aria-busy={loggingIn}
              className="w-full py-3 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.2em] transition-colors cursor-pointer shadow-sm inline-flex items-center justify-center gap-2"
            >
              {loggingIn && <RunsaCrestSpinner size={16} />}
              <span>
                {loggingIn
                  ? needsSetup
                    ? 'Creating admin account...'
                    : 'Signing in...'
                  : needsSetup
                    ? 'Create admin password →'
                    : 'Open admin workspace →'}
              </span>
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
      faculty: '',
      department: '',
      level: '',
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
      faculty: ex.faculty || '',
      department: ex.department || '',
      level: ex.level || '',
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

  const runLockedAction = async (
    key: string,
    label: string,
    detail: string,
    fn: () => Promise<unknown>
  ) => {
    if (actionLockRef.current || isAnyBusy) return;
    actionLockRef.current = true;
    setBusyActionKey(key);
    showLoader(label, detail);
    try {
      await fn();
      await loadAll();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete this action.';
      if (activeTab === 'upload-memo' || activeTab === 'upload-flyer') setMemoError(msg);
      else if (activeTab === 'add-event') setEventError(msg);
      else if (activeTab === 'gallery') setGalleryError(msg);
      else setDirectoryError(msg);
    } finally {
      actionLockRef.current = false;
      setBusyActionKey(null);
      hideLoader();
    }
  };

  // --- Queue helpers (stage multiple items before saving) ---
  const revokePreview = (url: string) => {
    if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
  };

  const handleQueueMemo = () => {
    setMemoError('');
    if (!memoTitle.trim() || !memoSummary.trim()) {
      setMemoError('Please enter a title and short description before adding to the queue.');
      return;
    }
    const isPdf = Boolean(
      memoFile && (memoFile.type === 'application/pdf' || /\.pdf$/i.test(memoFile.name))
    );
    const previewUrl = memoFile && !isPdf ? URL.createObjectURL(memoFile) : '';
    setMemoQueue((prev) => [
      ...prev,
      {
        queueId: makeQueueId('memo'),
        title: memoTitle.trim(),
        category: memoCategory,
        reference_code: memoRef.trim(),
        issued_by: memoIssuer.trim() || 'Office of the General Secretary',
        summary: memoSummary.trim(),
        published_date: memoDate,
        is_pinned: memoPinned,
        file: memoFile,
        previewUrl,
        isPdf,
      },
    ]);
    resetMemoForm();
  };

  const removeQueuedMemo = (queueId: string) => {
    setMemoQueue((prev) => {
      const target = prev.find((m) => m.queueId === queueId);
      if (target) revokePreview(target.previewUrl);
      return prev.filter((m) => m.queueId !== queueId);
    });
  };

  const clearMemoQueue = () => {
    setMemoQueue((prev) => {
      prev.forEach((m) => revokePreview(m.previewUrl));
      return [];
    });
  };

  const handleQueueEvent = () => {
    setEventError('');
    if (!eventTitle.trim() || !eventDescription.trim() || !eventDate || !eventTime.trim() || !eventVenue.trim()) {
      setEventError('Please fill in the event name, date, time, venue, and description before adding to the queue.');
      return;
    }
    const previewUrl = eventBanner ? URL.createObjectURL(eventBanner) : '';
    setEventQueue((prev) => [
      ...prev,
      {
        queueId: makeQueueId('evt'),
        title: eventTitle.trim(),
        category: eventCategory,
        event_date: eventDate,
        start_time: eventTime.trim(),
        venue: eventVenue.trim(),
        organizer: eventOrganizer.trim() || 'RUNSA Executive Council',
        description: eventDescription.trim(),
        is_featured: eventFeatured,
        banner: eventBanner,
        previewUrl,
      },
    ]);
    resetEventForm();
  };

  const removeQueuedEvent = (queueId: string) => {
    setEventQueue((prev) => {
      const target = prev.find((ev) => ev.queueId === queueId);
      if (target) revokePreview(target.previewUrl);
      return prev.filter((ev) => ev.queueId !== queueId);
    });
  };

  const clearEventQueue = () => {
    setEventQueue((prev) => {
      prev.forEach((ev) => revokePreview(ev.previewUrl));
      return [];
    });
  };

  const handleAddGalleryFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setGalleryError('');
    const files = Array.from(fileList);
    if (editingGalleryId !== null) {
      setGalleryImage(files[0]);
      return;
    }
    const cleanCategory = galleryForm.category.trim().replace(/\s+/g, ' ') || 'Campus Life';
    const nextItems: QueuedGalleryItem[] = files.map((file) => ({
      queueId: makeQueueId('gal'),
      file,
      previewUrl: URL.createObjectURL(file),
      title: galleryForm.title.trim(),
      category: cleanCategory,
      caption: galleryForm.caption.trim(),
      photographer: galleryForm.photographer.trim() || 'RUNSA Media',
      event_date: galleryForm.event_date,
      is_featured: galleryForm.is_featured,
    }));
    setGalleryQueue((prev) => [...prev, ...nextItems]);
    setGalleryImage(null);
  };

  const removeQueuedGallery = (queueId: string) => {
    setGalleryQueue((prev) => {
      const target = prev.find((g) => g.queueId === queueId);
      if (target) revokePreview(target.previewUrl);
      return prev.filter((g) => g.queueId !== queueId);
    });
  };

  const clearGalleryQueue = () => {
    setGalleryQueue((prev) => {
      prev.forEach((g) => revokePreview(g.previewUrl));
      return [];
    });
  };

  const handleQueueExec = () => {
    setDirectoryError('');
    if (!execForm.full_name.trim() || !execForm.position.trim()) {
      setDirectoryError('Please enter at least the executive office and full name before adding to the queue.');
      return;
    }
    const previewUrl = execPhoto ? URL.createObjectURL(execPhoto) : '';
    setExecQueue((prev) => [
      ...prev,
      {
        queueId: makeQueueId('exec'),
        ...execForm,
        full_name: execForm.full_name.trim(),
        position: execForm.position.trim(),
        session_year: execForm.session_year.trim(),
        department: execForm.department.trim(),
        level: execForm.level.trim(),
        bio: execForm.bio.trim(),
        email: execForm.email.trim(),
        photo: execPhoto,
        previewUrl,
      },
    ]);
    resetExecForm();
  };

  const removeQueuedExec = (queueId: string) => {
    setExecQueue((prev) => {
      const target = prev.find((ex) => ex.queueId === queueId);
      if (target) revokePreview(target.previewUrl);
      return prev.filter((ex) => ex.queueId !== queueId);
    });
  };

  const clearExecQueue = () => {
    setExecQueue((prev) => {
      prev.forEach((ex) => revokePreview(ex.previewUrl));
      return [];
    });
  };

  const handleQueueLandmark = () => {
    setDirectoryError('');
    if (!landmarkForm.name.trim() || !landmarkForm.description.trim()) {
      setDirectoryError('Please enter the landmark name and short description before adding to the queue.');
      return;
    }
    setLandmarkQueue((prev) => [
      ...prev,
      {
        queueId: makeQueueId('lm'),
        name: landmarkForm.name.trim(),
        category: landmarkForm.category.trim() || 'Academic',
        latitude: landmarkForm.latitude.trim(),
        longitude: landmarkForm.longitude.trim(),
        description: landmarkForm.description.trim(),
        hours: landmarkForm.hours.trim(),
      },
    ]);
    resetLandmarkForm();
  };

  const removeQueuedLandmark = (queueId: string) => {
    setLandmarkQueue((prev) => prev.filter((lm) => lm.queueId !== queueId));
  };

  // --- Upload helpers ---
  const uploadSingleMemo = async (item: QueuedMemo, editId: number | null = null) => {
    let directUrl: string | null = null;
    let preparedFile: File | null = null;
    if (item.file) {
      preparedFile = await prepareFileForUpload(item.file);
      directUrl = await tryDirectSupabaseUpload(preparedFile, 'memos');
    }
    if (editId !== null) {
      if (directUrl && preparedFile) {
        await api.saveMemo(editId, {
          title: item.title,
          category: item.category,
          reference_code: item.reference_code,
          issued_by: item.issued_by,
          summary: item.summary,
          published_date: item.published_date,
          is_pinned: item.is_pinned ? '1' : '0',
          file_url: directUrl,
          file_name: preparedFile.name,
        });
      } else if (preparedFile) {
        const fd = new FormData();
        fd.append('title', item.title);
        fd.append('category', item.category);
        fd.append('reference_code', item.reference_code);
        fd.append('issued_by', item.issued_by);
        fd.append('summary', item.summary);
        fd.append('published_date', item.published_date);
        fd.append('is_pinned', item.is_pinned ? '1' : '0');
        fd.append('file', preparedFile);
        await api.saveMemo(editId, fd);
      } else {
        await api.saveMemo(editId, {
          title: item.title,
          category: item.category,
          reference_code: item.reference_code,
          issued_by: item.issued_by,
          summary: item.summary,
          published_date: item.published_date,
          is_pinned: item.is_pinned ? '1' : '0',
        });
      }
    } else if (directUrl && preparedFile) {
      await api.createMemo({
        title: item.title,
        category: item.category,
        reference_code: item.reference_code,
        issued_by: item.issued_by,
        summary: item.summary,
        published_date: item.published_date,
        is_pinned: item.is_pinned ? '1' : '0',
        file_url: directUrl,
        file_name: preparedFile.name,
      });
    } else {
      const fd = new FormData();
      fd.append('title', item.title);
      fd.append('category', item.category);
      fd.append('reference_code', item.reference_code);
      fd.append('issued_by', item.issued_by);
      fd.append('summary', item.summary);
      fd.append('published_date', item.published_date);
      fd.append('is_pinned', item.is_pinned ? '1' : '0');
      if (preparedFile) fd.append('file', preparedFile);
      await api.createMemo(fd);
    }
  };

  const uploadSingleEvent = async (item: QueuedEvent, editId: number | null = null) => {
    let directUrl: string | null = null;
    let preparedBanner: File | null = null;
    if (item.banner) {
      preparedBanner = await prepareFileForUpload(item.banner);
      directUrl = await tryDirectSupabaseUpload(preparedBanner, 'events');
    }
    if (editId !== null) {
      if (directUrl) {
        await api.updateEvent(editId, {
          title: item.title,
          category: item.category,
          event_date: item.event_date,
          start_time: item.start_time,
          venue: item.venue,
          organizer: item.organizer,
          description: item.description,
          is_featured: item.is_featured ? '1' : '0',
          banner_url: directUrl,
        });
      } else if (preparedBanner) {
        const fd = new FormData();
        fd.append('title', item.title);
        fd.append('category', item.category);
        fd.append('event_date', item.event_date);
        fd.append('start_time', item.start_time);
        fd.append('venue', item.venue);
        fd.append('organizer', item.organizer);
        fd.append('description', item.description);
        fd.append('is_featured', item.is_featured ? '1' : '0');
        fd.append('banner', preparedBanner);
        await api.updateEvent(editId, fd);
      } else {
        await api.updateEvent(editId, {
          title: item.title,
          category: item.category,
          event_date: item.event_date,
          start_time: item.start_time,
          venue: item.venue,
          organizer: item.organizer,
          description: item.description,
          is_featured: item.is_featured ? '1' : '0',
        });
      }
    } else if (directUrl) {
      await api.createEvent({
        title: item.title,
        category: item.category,
        event_date: item.event_date,
        start_time: item.start_time,
        venue: item.venue,
        organizer: item.organizer,
        description: item.description,
        is_featured: item.is_featured ? '1' : '0',
        banner_url: directUrl,
      });
    } else {
      const fd = new FormData();
      fd.append('title', item.title);
      fd.append('category', item.category);
      fd.append('event_date', item.event_date);
      fd.append('start_time', item.start_time);
      fd.append('venue', item.venue);
      fd.append('organizer', item.organizer);
      fd.append('description', item.description);
      fd.append('is_featured', item.is_featured ? '1' : '0');
      if (preparedBanner) fd.append('banner', preparedBanner);
      await api.createEvent(fd);
    }
  };

  const uploadSingleGallery = async (item: QueuedGalleryItem) => {
    const cleanCategory = item.category.trim().replace(/\s+/g, ' ') || 'Campus Life';
    const resolvedTitle = item.title.trim() || cleanCategory;
    const preparedImg = await prepareFileForUpload(item.file);
    const directUrl = await tryDirectSupabaseUpload(preparedImg, 'gallery');
    if (directUrl) {
      await api.createGalleryItem({
        title: resolvedTitle,
        category: cleanCategory,
        caption: item.caption.trim(),
        photographer: item.photographer.trim() || 'RUNSA Media',
        event_date: item.event_date,
        is_featured: item.is_featured ? '1' : '0',
        image_url: directUrl,
      });
    } else {
      const fd = new FormData();
      fd.append('title', resolvedTitle);
      fd.append('category', cleanCategory);
      fd.append('caption', item.caption.trim());
      fd.append('photographer', item.photographer.trim() || 'RUNSA Media');
      fd.append('event_date', item.event_date);
      fd.append('is_featured', item.is_featured ? '1' : '0');
      fd.append('image', preparedImg);
      await api.createGalleryItem(fd);
    }
  };

  const uploadSingleExec = async (item: Omit<QueuedExecutive, 'queueId' | 'previewUrl'>, editId: number | null = null) => {
    let directUrl: string | null = null;
    let preparedPhoto: File | null = null;
    if (item.photo) {
      preparedPhoto = await prepareFileForUpload(item.photo);
      directUrl = await tryDirectSupabaseUpload(preparedPhoto, 'executives');
    }
    const fields = {
      full_name: item.full_name,
      position: item.position,
      tenure_type: item.tenure_type,
      session_year: item.session_year,
      faculty: item.faculty,
      department: item.department,
      level: item.level,
      bio: item.bio,
      email: item.email,
    };
    if (editId !== null) {
      if (directUrl) {
        await api.updateExecutive(editId, { ...fields, photo_url: directUrl });
      } else if (preparedPhoto) {
        const fd = new FormData();
        Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
        fd.append('photo', preparedPhoto);
        await api.updateExecutive(editId, fd);
      } else {
        await api.updateExecutive(editId, fields);
      }
    } else if (directUrl) {
      await api.createExecutive({ ...fields, photo_url: directUrl });
    } else {
      const fd = new FormData();
      Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
      if (preparedPhoto) fd.append('photo', preparedPhoto);
      await api.createExecutive(fd);
    }
  };

  const handlePublishMemo = async (e: FormEvent) => {
    e.preventDefault();
    if (actionLockRef.current || isAnyBusy) return;
    setMemoError('');

    const wasEditing = editingMemoId !== null;
    const hasDraft = Boolean(memoTitle.trim() || memoSummary.trim() || memoFile);
    if (!wasEditing && hasDraft && (!memoTitle.trim() || !memoSummary.trim())) {
      setMemoError('Please enter both a title and short description for the current notice.');
      return;
    }

    const batch: Array<{ item: QueuedMemo; editId: number | null }> = wasEditing
      ? [
          {
            item: {
              queueId: 'edit',
              title: memoTitle.trim(),
              category: memoCategory,
              reference_code: memoRef.trim(),
              issued_by: memoIssuer.trim() || 'Office of the General Secretary',
              summary: memoSummary.trim(),
              published_date: memoDate,
              is_pinned: memoPinned,
              file: memoFile,
              previewUrl: '',
              isPdf: false,
            },
            editId: editingMemoId,
          },
        ]
      : [
          ...memoQueue.map((item) => ({ item, editId: null })),
          ...(hasDraft
            ? [
                {
                  item: {
                    queueId: 'draft',
                    title: memoTitle.trim(),
                    category: memoCategory,
                    reference_code: memoRef.trim(),
                    issued_by: memoIssuer.trim() || 'Office of the General Secretary',
                    summary: memoSummary.trim(),
                    published_date: memoDate,
                    is_pinned: memoPinned,
                    file: memoFile,
                    previewUrl: '',
                    isPdf: false,
                  },
                  editId: null,
                },
              ]
            : []),
        ];

    if (batch.length === 0) {
      setMemoError('Fill in a notice or add items to the queue before publishing.');
      return;
    }

    actionLockRef.current = true;
    setPublishingMemo(true);
    showLoader(
      wasEditing
        ? 'Updating bulletin item...'
        : batch.length === 1
          ? 'Publishing to bulletin...'
          : `Publishing ${batch.length} bulletin items...`,
      'Uploading to the RUNSA Campus Bulletin — please do not click again.',
      batch.length > 1 ? { current: 1, total: batch.length } : null
    );

    const succeededIds = new Set<string>();
    const failures: string[] = [];
    try {
      for (let i = 0; i < batch.length; i++) {
        const entry = batch[i];
        if (batch.length > 1) {
          showLoader(
            `Publishing notice ${i + 1} of ${batch.length}...`,
            entry.item.title,
            { current: i + 1, total: batch.length }
          );
        }
        try {
          await uploadSingleMemo(entry.item, entry.editId);
          succeededIds.add(entry.item.queueId);
        } catch (err) {
          failures.push(`${entry.item.title}: ${err instanceof Error ? err.message : 'Failed'}`);
        }
      }

      if (wasEditing && succeededIds.has('edit')) {
        resetMemoForm();
      } else if (!wasEditing) {
        if (hasDraft && succeededIds.has('draft')) resetMemoForm();
        setMemoQueue((prev) => {
          prev.forEach((m) => {
            if (succeededIds.has(m.queueId)) revokePreview(m.previewUrl);
          });
          return prev.filter((m) => !succeededIds.has(m.queueId));
        });
      }

      if (succeededIds.size > 0) await loadAll();
      if (failures.length > 0) {
        setMemoError(`Failed to save: ${failures.join(' · ')}`);
      } else {
        setConfirmMessage({
          title: wasEditing
            ? `${memoCategory} updated`
            : succeededIds.size === 1
              ? `${batch[0].item.category} published`
              : `${succeededIds.size} bulletin items published`,
          detail: wasEditing
            ? 'Your edited notice is now live on the Campus Bulletin.'
            : 'Students can now read and download these updates from the Campus Bulletin.',
        });
        onTabChange('confirmation');
      }
    } finally {
      actionLockRef.current = false;
      setPublishingMemo(false);
      hideLoader();
    }
  };

  const handlePublishEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (actionLockRef.current || isAnyBusy) return;
    setEventError('');

    const wasEditing = editingEventId !== null;
    const hasDraft = Boolean(eventTitle.trim() || eventDescription.trim() || eventBanner);
    if (!wasEditing && hasDraft && (!eventTitle.trim() || !eventDescription.trim())) {
      setEventError('Please enter both an event name and description for the current event.');
      return;
    }

    const batch: Array<{ item: QueuedEvent; editId: number | null }> = wasEditing
      ? [
          {
            item: {
              queueId: 'edit',
              title: eventTitle.trim(),
              category: eventCategory,
              event_date: eventDate,
              start_time: eventTime.trim(),
              venue: eventVenue.trim(),
              organizer: eventOrganizer.trim() || 'RUNSA Executive Council',
              description: eventDescription.trim(),
              is_featured: eventFeatured,
              banner: eventBanner,
              previewUrl: '',
            },
            editId: editingEventId,
          },
        ]
      : [
          ...eventQueue.map((item) => ({ item, editId: null })),
          ...(hasDraft
            ? [
                {
                  item: {
                    queueId: 'draft',
                    title: eventTitle.trim(),
                    category: eventCategory,
                    event_date: eventDate,
                    start_time: eventTime.trim(),
                    venue: eventVenue.trim(),
                    organizer: eventOrganizer.trim() || 'RUNSA Executive Council',
                    description: eventDescription.trim(),
                    is_featured: eventFeatured,
                    banner: eventBanner,
                    previewUrl: '',
                  },
                  editId: null,
                },
              ]
            : []),
        ];

    if (batch.length === 0) {
      setEventError('Fill in an event or add events to the queue before publishing.');
      return;
    }

    actionLockRef.current = true;
    setPublishingEvent(true);
    showLoader(
      wasEditing
        ? 'Updating campus event...'
        : batch.length === 1
          ? 'Publishing campus event...'
          : `Publishing ${batch.length} campus events...`,
      'Updating the RUNSA Events calendar — please do not click again.',
      batch.length > 1 ? { current: 1, total: batch.length } : null
    );

    const succeededIds = new Set<string>();
    const failures: string[] = [];
    try {
      for (let i = 0; i < batch.length; i++) {
        const entry = batch[i];
        if (batch.length > 1) {
          showLoader(
            `Publishing event ${i + 1} of ${batch.length}...`,
            entry.item.title,
            { current: i + 1, total: batch.length }
          );
        }
        try {
          await uploadSingleEvent(entry.item, entry.editId);
          succeededIds.add(entry.item.queueId);
        } catch (err) {
          failures.push(`${entry.item.title}: ${err instanceof Error ? err.message : 'Failed'}`);
        }
      }

      if (wasEditing && succeededIds.has('edit')) {
        resetEventForm();
      } else if (!wasEditing) {
        if (hasDraft && succeededIds.has('draft')) resetEventForm();
        setEventQueue((prev) => {
          prev.forEach((ev) => {
            if (succeededIds.has(ev.queueId)) revokePreview(ev.previewUrl);
          });
          return prev.filter((ev) => !succeededIds.has(ev.queueId));
        });
      }

      if (succeededIds.size > 0) await loadAll();
      if (failures.length > 0) {
        setEventError(`Failed to save: ${failures.join(' · ')}`);
      } else {
        setConfirmMessage({
          title: wasEditing
            ? 'Campus event updated'
            : succeededIds.size === 1
              ? 'Campus event published'
              : `${succeededIds.size} campus events published`,
          detail: wasEditing
            ? 'Your changes are now live on the student Events calendar.'
            : 'Your events are now live on the student Events calendar.',
        });
        onTabChange('confirmation');
      }
    } finally {
      actionLockRef.current = false;
      setPublishingEvent(false);
      hideLoader();
    }
  };

  const handleSaveDirectory = async () => {
    if (actionLockRef.current || isAnyBusy) return;
    setDirectoryError('');

    const hasExecDraft = Boolean(execForm.full_name.trim() && execForm.position.trim());
    const hasLandmarkDraft = Boolean(landmarkForm.name.trim() && landmarkForm.description.trim());
    const hasGalleryDraft = Boolean(galleryImage);

    const execBatch = editingExecId !== null
      ? [{ ...execForm, queueId: 'exec-edit', photo: execPhoto, previewUrl: '', editId: editingExecId }]
      : [
          ...execQueue.map((item) => ({ ...item, editId: null })),
          ...(hasExecDraft
            ? [{ ...execForm, queueId: 'exec-draft', photo: execPhoto, previewUrl: '', editId: null }]
            : []),
        ];

    const landmarkBatch = editingLandmarkId !== null
      ? [{ ...landmarkForm, queueId: 'lm-edit', editId: editingLandmarkId }]
      : [
          ...landmarkQueue.map((item) => ({ ...item, editId: null })),
          ...(hasLandmarkDraft
            ? [{ ...landmarkForm, queueId: 'lm-draft', editId: null }]
            : []),
        ];

    const galleryBatch: QueuedGalleryItem[] = [
      ...galleryQueue,
      ...(hasGalleryDraft && galleryImage
        ? [
            {
              queueId: 'gal-draft',
              file: galleryImage,
              previewUrl: '',
              title: galleryForm.title.trim(),
              category: galleryForm.category.trim().replace(/\s+/g, ' ') || 'Campus Life',
              caption: galleryForm.caption.trim(),
              photographer: galleryForm.photographer.trim() || 'RUNSA Media',
              event_date: galleryForm.event_date,
              is_featured: galleryForm.is_featured,
            },
          ]
        : []),
    ];

    const totalOps = execBatch.length + landmarkBatch.length + galleryBatch.length;
    if (totalOps === 0) {
      setDirectoryError('Add at least one executive, map pin, or gallery photo before saving.');
      return;
    }

    actionLockRef.current = true;
    setSavingDirectory(true);
    let completed = 0;
    const failures: string[] = [];
    const okExec = new Set<string>();
    const okLm = new Set<string>();
    const okGal = new Set<string>();

    showLoader(
      totalOps === 1 ? 'Saving directory update...' : `Saving ${totalOps} directory updates...`,
      'Updating RUNSA records — please do not click again.',
      totalOps > 1 ? { current: 1, total: totalOps } : null
    );

    try {
      for (const ex of execBatch) {
        completed += 1;
        showLoader(
          totalOps === 1 ? 'Saving executive record...' : `Saving item ${completed} of ${totalOps}...`,
          `Executive: ${ex.full_name}`,
          totalOps > 1 ? { current: completed, total: totalOps } : null
        );
        try {
          await uploadSingleExec(ex, ex.editId);
          okExec.add(ex.queueId);
        } catch (err) {
          failures.push(`Executive ${ex.full_name}: ${err instanceof Error ? err.message : 'Failed'}`);
        }
      }

      for (const lm of landmarkBatch) {
        completed += 1;
        showLoader(
          totalOps === 1 ? 'Saving map pin...' : `Saving item ${completed} of ${totalOps}...`,
          `Map pin: ${lm.name}`,
          totalOps > 1 ? { current: completed, total: totalOps } : null
        );
        try {
          const payload = {
            name: lm.name,
            category: lm.category,
            latitude: Number(lm.latitude),
            longitude: Number(lm.longitude),
            description: lm.description,
            hours: lm.hours,
          };
          if (lm.editId !== null) await api.updateLandmark(lm.editId, payload);
          else await api.createLandmark(payload);
          okLm.add(lm.queueId);
        } catch (err) {
          failures.push(`Pin ${lm.name}: ${err instanceof Error ? err.message : 'Failed'}`);
        }
      }

      for (const gal of galleryBatch) {
        completed += 1;
        showLoader(
          totalOps === 1 ? 'Uploading gallery photo...' : `Saving item ${completed} of ${totalOps}...`,
          `Gallery: ${gal.file.name}`,
          totalOps > 1 ? { current: completed, total: totalOps } : null
        );
        try {
          await uploadSingleGallery(gal);
          okGal.add(gal.queueId);
        } catch (err) {
          failures.push(`Photo ${gal.file.name}: ${err instanceof Error ? err.message : 'Failed'}`);
        }
      }

      if (okExec.has('exec-edit') || okExec.has('exec-draft')) resetExecForm();
      setExecQueue((prev) => {
        prev.forEach((ex) => {
          if (okExec.has(ex.queueId)) revokePreview(ex.previewUrl);
        });
        return prev.filter((ex) => !okExec.has(ex.queueId));
      });

      if (okLm.has('lm-edit') || okLm.has('lm-draft')) resetLandmarkForm();
      setLandmarkQueue((prev) => prev.filter((lm) => !okLm.has(lm.queueId)));

      if (okGal.has('gal-draft')) resetGalleryForm();
      setGalleryQueue((prev) => {
        prev.forEach((g) => {
          if (okGal.has(g.queueId)) revokePreview(g.previewUrl);
        });
        return prev.filter((g) => !okGal.has(g.queueId));
      });

      const savedCount = okExec.size + okLm.size + okGal.size;
      if (savedCount > 0) await loadAll();
      if (failures.length > 0) {
        setDirectoryError(`Some items could not be saved: ${failures.join(' · ')}`);
      } else {
        setConfirmMessage({
          title: savedCount === 1 ? 'Directory update saved' : `${savedCount} directory updates saved`,
          detail: 'Executive records, gallery, and campus map pins have been updated.',
        });
        onTabChange('confirmation');
      }
    } finally {
      actionLockRef.current = false;
      setSavingDirectory(false);
      hideLoader();
    }
  };

  const handlePublishGallery = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (actionLockRef.current || isAnyBusy) return;

    const wasEditing = editingGalleryId !== null;
    if (wasEditing) {
      const cleanCategory = galleryForm.category.trim().replace(/\s+/g, ' ');
      if (!cleanCategory) {
        setGalleryError('Please choose or enter a topic or event for this photo.');
        return;
      }
      const resolvedTitle = galleryForm.title.trim() || cleanCategory;
      actionLockRef.current = true;
      setGalleryError('');
      setUploadingGallery(true);
      showLoader('Updating gallery photo...', resolvedTitle);
      try {
        let preparedImg: File | null = null;
        let directUrl: string | null = null;
        if (galleryImage) {
          preparedImg = await prepareFileForUpload(galleryImage);
          directUrl = await tryDirectSupabaseUpload(preparedImg, 'gallery');
        }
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
        setBrokenGalleryIds((prev) => {
          const next = new Set(prev);
          next.delete(editingGalleryId);
          return next;
        });
        resetGalleryForm();
        await loadAll();
        if (e) {
          setConfirmMessage({
            title: 'Gallery photo updated',
            detail: 'Your updated photo details are now live in the RUNSA Campus Gallery.',
          });
          onTabChange('confirmation');
        }
      } catch (err) {
        setGalleryError(err instanceof Error ? err.message : 'Failed to save image.');
      } finally {
        actionLockRef.current = false;
        setUploadingGallery(false);
        hideLoader();
      }
      return;
    }

    const batch: QueuedGalleryItem[] = [
      ...galleryQueue,
      ...(galleryImage
        ? [
            {
              queueId: 'draft',
              file: galleryImage,
              previewUrl: '',
              title: galleryForm.title.trim(),
              category: galleryForm.category.trim().replace(/\s+/g, ' '),
              caption: galleryForm.caption.trim(),
              photographer: galleryForm.photographer.trim() || 'RUNSA Media',
              event_date: galleryForm.event_date,
              is_featured: galleryForm.is_featured,
            },
          ]
        : []),
    ];

    if (batch.length === 0) {
      setGalleryError('Please select one or more images to upload.');
      return;
    }
    if (batch.some((item) => !item.category.trim())) {
      setGalleryError('Please choose or enter a topic or event for each photo.');
      return;
    }

    actionLockRef.current = true;
    setGalleryError('');
    setUploadingGallery(true);
    showLoader(
      batch.length === 1 ? 'Uploading photo to gallery...' : `Uploading ${batch.length} gallery photos...`,
      'Please wait — do not click again until uploading completes.',
      batch.length > 1 ? { current: 1, total: batch.length } : null
    );

    const succeededIds = new Set<string>();
    const failures: string[] = [];
    try {
      for (let i = 0; i < batch.length; i++) {
        const item = batch[i];
        if (batch.length > 1) {
          showLoader(
            `Uploading photo ${i + 1} of ${batch.length}...`,
            `${item.file.name} → ${item.category}`,
            { current: i + 1, total: batch.length }
          );
        }
        try {
          await uploadSingleGallery(item);
          succeededIds.add(item.queueId);
        } catch (err) {
          failures.push(`${item.file.name}: ${err instanceof Error ? err.message : 'Upload failed'}`);
        }
      }

      if (succeededIds.has('draft')) setGalleryImage(null);
      setGalleryQueue((prev) => {
        prev.forEach((g) => {
          if (succeededIds.has(g.queueId)) revokePreview(g.previewUrl);
        });
        return prev.filter((g) => !succeededIds.has(g.queueId));
      });

      if (succeededIds.size > 0) await loadAll();
      if (failures.length > 0) {
        setGalleryError(`Failed to upload: ${failures.join(' · ')}`);
      } else {
        resetGalleryForm();
        if (e) {
          setConfirmMessage({
            title: succeededIds.size === 1 ? 'Photo added to gallery' : `${succeededIds.size} photos added to gallery`,
            detail: 'Your uploaded images are now live in the RUNSA Campus Gallery.',
          });
          onTabChange('confirmation');
        }
      }
    } finally {
      actionLockRef.current = false;
      setUploadingGallery(false);
      hideLoader();
    }
  };

  const handleUpdateComplaint = async (id: number) => {
    if (actionLockRef.current || isAnyBusy) return;
    const edit = complaintEdits[id];
    if (!edit) return;
    actionLockRef.current = true;
    setSavingComplaintId(id);
    showLoader('Saving complaint response...', 'Updating student archive record.');
    try {
      await api.updateComplaint(id, edit);
      await loadAll();
      setSavedComplaintId(id);
      window.setTimeout(() => setSavedComplaintId((cur) => (cur === id ? null : cur)), 2000);
    } finally {
      actionLockRef.current = false;
      setSavingComplaintId(null);
      hideLoader();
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

  const renderBackToOverview = () => (
    <button
      type="button"
      disabled={isAnyBusy}
      onClick={() => onTabChange('overview')}
      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-3.5 py-2 text-[10.5px] uppercase tracking-[0.18em] text-[var(--text-primary)] transition-colors cursor-pointer disabled:opacity-50"
    >
      <ArrowLeft className="w-3.5 h-3.5" /> Back to overview
    </button>
  );

  const totalMemoPending = memoQueue.length + (memoTitle.trim() || memoSummary.trim() || memoFile ? 1 : 0);
  const totalEventPending = eventQueue.length + (eventTitle.trim() || eventDescription.trim() || eventBanner ? 1 : 0);
  const totalExecPending = execQueue.length + (execForm.full_name.trim() && execForm.position.trim() ? 1 : 0);
  const totalLandmarkPending = landmarkQueue.length + (landmarkForm.name.trim() && landmarkForm.description.trim() ? 1 : 0);
  const totalGalleryPending = galleryQueue.length + (galleryImage ? 1 : 0);
  const totalDirectoryPending = totalExecPending + totalLandmarkPending + totalGalleryPending;

  return (
    <div className="relative z-30 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pt-28 pb-16 space-y-8 animate-page-enter">
      <RunsaLoadingOverlay
        visible={loaderState.visible}
        label={loaderState.label}
        detail={loaderState.detail}
        progress={loaderState.progress}
      />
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
            {renderBackToOverview()}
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
                    required={memoQueue.length === 0 || editingMemoId !== null}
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
                  required={memoQueue.length === 0 || editingMemoId !== null}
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

              {editingMemoId === null && memoQueue.length > 0 && (
                <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline-strong)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    <span>Queued notices ({memoQueue.length})</span>
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={clearMemoQueue}
                      className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Clear queue
                    </button>
                  </div>
                  <div className="space-y-2">
                    {memoQueue.map((item) => (
                      <div
                        key={item.queueId}
                        className="px-3 py-2.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {item.previewUrl ? (
                            <img
                              src={item.previewUrl}
                              alt={item.title}
                              className="w-11 h-11 rounded-md object-cover border border-[var(--hairline)] shrink-0"
                            />
                          ) : item.isPdf ? (
                            <div className="w-11 h-11 rounded-md bg-[var(--gold-soft)] text-[var(--gold)] flex flex-col items-center justify-center shrink-0">
                              <FileText className="w-4 h-4" />
                              <span className="text-[8px] font-semibold">PDF</span>
                            </div>
                          ) : null}
                          <div className="min-w-0">
                            <div className="text-[13px] text-[var(--text-primary)] font-medium truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] truncate">
                              {item.category} · {formatDisplayDate(item.published_date)}
                              {item.file ? ` · ${item.file.name}` : ''}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() => removeQueuedMemo(item.queueId)}
                          title="Remove from queue"
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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
                  {editingMemoId !== null ? (
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={resetMemoForm}
                      className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={handleQueueMemo}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline-strong)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-4 py-3 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to queue
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isAnyBusy}
                    aria-busy={publishingMemo}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                  >
                    {publishingMemo && <RunsaCrestSpinner size={16} />}
                    <span>
                      {publishingMemo
                        ? 'Saving...'
                        : editingMemoId !== null
                          ? 'Save changes →'
                          : memoQueue.length > 0
                            ? `Publish all (${totalMemoPending}) →`
                            : 'Publish to bulletin →'}
                    </span>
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
                      disabled={isAnyBusy}
                      onClick={() =>
                        runLockedAction(
                          `memo-pin-${m.id}`,
                          m.is_pinned ? 'Unpinning notice...' : 'Pinning notice...',
                          m.title,
                          () => api.updateMemo(m.id, { is_pinned: m.is_pinned ? 0 : 1 })
                        )
                      }
                      className={`p-2 rounded-lg cursor-pointer transition-colors disabled:opacity-50 ${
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
                      disabled={isAnyBusy}
                      onClick={() =>
                        runLockedAction(
                          `memo-del-${m.id}`,
                          'Deleting bulletin item...',
                          m.title,
                          () => api.deleteMemo(m.id)
                        )
                      }
                      className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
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
            {renderBackToOverview()}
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
                    required={eventQueue.length === 0 || editingEventId !== null}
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
                    required={eventQueue.length === 0 || editingEventId !== null}
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Start time *</label>
                  <input
                    required={eventQueue.length === 0 || editingEventId !== null}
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
                    required={eventQueue.length === 0 || editingEventId !== null}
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
                  required={eventQueue.length === 0 || editingEventId !== null}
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

              {editingEventId === null && eventQueue.length > 0 && (
                <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline-strong)] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    <span>Queued events ({eventQueue.length})</span>
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={clearEventQueue}
                      className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Clear queue
                    </button>
                  </div>
                  <div className="space-y-2">
                    {eventQueue.map((item) => (
                      <div
                        key={item.queueId}
                        className="px-3 py-2.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {item.previewUrl && (
                            <img
                              src={item.previewUrl}
                              alt={item.title}
                              className="w-14 h-10 rounded-md object-cover border border-[var(--hairline)] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-[13px] text-[var(--text-primary)] font-medium truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] truncate">
                              {formatDisplayDate(item.event_date)} · {item.start_time} · {item.venue}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() => removeQueuedEvent(item.queueId)}
                          title="Remove from queue"
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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
                  {editingEventId !== null ? (
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={resetEventForm}
                      className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={handleQueueEvent}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline-strong)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-4 py-3 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add to queue
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isAnyBusy}
                    aria-busy={publishingEvent}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                  >
                    {publishingEvent && <RunsaCrestSpinner size={16} />}
                    <span>
                      {publishingEvent
                        ? 'Saving...'
                        : editingEventId !== null
                          ? 'Save changes →'
                          : eventQueue.length > 0
                            ? `Publish all (${totalEventPending}) →`
                            : 'Publish event →'}
                    </span>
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
                      disabled={isAnyBusy}
                      onClick={() =>
                        runLockedAction(
                          `event-del-${ev.id}`,
                          'Deleting event...',
                          ev.title,
                          () => api.deleteEvent(ev.id)
                        )
                      }
                      className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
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
            {renderBackToOverview()}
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

              <div className="space-y-3">
                <label className={labelCls}>
                  {editingGalleryId !== null
                    ? 'Image file (optional replacement)'
                    : 'Image files (select one or multiple) *'}
                </label>
                {editingGalleryId !== null && (galleryPreview || galleryExistingImage) ? (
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
                              onChange={(e) => {
                                handleAddGalleryFiles(e.target.files);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--hairline-strong)] hover:border-[var(--accent)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] px-6 py-9 text-center cursor-pointer transition-colors">
                    <ImageIcon className="w-7 h-7 text-[var(--accent)]" />
                    <div className="text-[13.5px] text-[var(--text-primary)]">
                      {galleryQueue.length > 0
                        ? 'Click to add more photos to this queue'
                        : 'Click to choose one or multiple photos'}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-muted)] font-light">
                      PNG, JPG, WebP, GIF, or SVG · You can change the topic between selections
                    </div>
                    <input
                      type="file"
                      multiple={editingGalleryId === null}
                      accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
                      onChange={(e) => {
                        handleAddGalleryFiles(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                )}

                {editingGalleryId === null && galleryQueue.length > 0 && (
                  <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline-strong)] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                      <span>Queued photos ({galleryQueue.length})</span>
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={clearGalleryQueue}
                        className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        Clear queue
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {galleryQueue.map((item) => (
                        <div
                          key={item.queueId}
                          className="rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] p-2 flex items-center gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setMediaPreview({
                                url: item.previewUrl,
                                title: item.title || item.file.name,
                                subtitle: `${item.category} · ${(item.file.size / (1024 * 1024)).toFixed(2)} MB`,
                              })
                            }
                            className="w-16 h-12 rounded-md overflow-hidden border border-[var(--hairline)] shrink-0 cursor-pointer"
                          >
                            <img
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                          <div className="min-w-0 flex-1">
                            <div className="text-[12px] text-[var(--text-primary)] font-medium truncate">
                              {item.title || item.file.name}
                            </div>
                            <div className="text-[10.5px] text-[var(--accent)] truncate">
                              {item.category} · {(item.file.size / (1024 * 1024)).toFixed(2)} MB
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={isAnyBusy}
                            onClick={() => removeQueuedGallery(item.queueId)}
                            title="Remove photo from queue"
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <label className="inline-flex items-center gap-2.5 text-[13px] text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={galleryForm.is_featured}
                  onChange={(e) => setGalleryForm({ ...galleryForm, is_featured: e.target.checked })}
                  className="w-4 h-4 rounded accent-[var(--accent-deep)] cursor-pointer"
                />
                <span>Feature newly added photos at the top of the gallery</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  disabled={isAnyBusy}
                  aria-busy={uploadingGallery}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
                >
                  {uploadingGallery && <RunsaCrestSpinner size={16} />}
                  <span>
                    {uploadingGallery
                      ? 'Uploading...'
                      : editingGalleryId !== null
                        ? 'Save photo changes →'
                        : galleryQueue.length > 0
                          ? `Publish all (${totalGalleryPending}) →`
                          : 'Publish photos to gallery →'}
                  </span>
                </button>
                {editingGalleryId !== null && (
                  <button
                    type="button"
                    disabled={isAnyBusy}
                    onClick={resetGalleryForm}
                    className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition-colors cursor-pointer disabled:opacity-50"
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
                          disabled={isAnyBusy}
                          onClick={() =>
                            runLockedAction(
                              `gal-del-${item.id}`,
                              'Deleting gallery photo...',
                              item.title,
                              () => api.deleteGalleryItem(item.id)
                            )
                          }
                          className="p-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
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
            {renderBackToOverview()}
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
                disabled={isAnyBusy}
                aria-busy={googleFormSaving}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.16em] px-5 py-2.5 transition-colors cursor-pointer shrink-0 shadow-sm"
              >
                {googleFormSaving && <RunsaCrestSpinner size={15} />}
                <span>{googleFormSaving ? 'Saving...' : 'Save link'}</span>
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
                          disabled={isAnyBusy}
                          onClick={() =>
                            runLockedAction(
                              `cp-del-${c.id}`,
                              'Deleting complaint record...',
                              c.subject,
                              () => api.deleteComplaint(c.id)
                            )
                          }
                          className="p-2 rounded-lg bg-[var(--surface-subtle)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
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
                        disabled={isAnyBusy}
                        aria-busy={savingComplaintId === c.id}
                        onClick={() => handleUpdateComplaint(c.id)}
                        className="md:col-span-2 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors shadow-sm"
                      >
                        {savingComplaintId === c.id && <RunsaCrestSpinner size={14} />}
                        <span>
                          {savingComplaintId === c.id
                            ? 'Saving...'
                            : savedComplaintId === c.id
                              ? 'Saved ✓'
                              : 'Save'}
                        </span>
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
            {renderBackToOverview()}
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
            {/* Association Profile & Editable Contact Details */}
            <form onSubmit={handleSaveContactDetails} className="obsidian-surface rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Association profile</h2>
                <span className="text-[10px] uppercase tracking-[0.16em] text-[var(--gold)]">Editable contact</span>
              </div>
              <p className="text-[12.5px] text-[var(--text-muted)] font-light leading-relaxed">
                Core identity details load instantly, while the contact details below are saved live and displayed on the About and Complaints pages.
              </p>
              <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Name</div>
                  <div className="text-[var(--text-primary)]">{assoc.name}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">Motto &amp; Session</div>
                  <div className="text-[var(--text-primary)]">{assoc.motto} · {assoc.current_session}</div>
                </div>
              </div>

              {contactError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[12.5px]">
                  {contactError}
                </div>
              )}

              {contactMessage && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/45 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 text-[12.5px]">
                  {contactMessage}
                </div>
              )}

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className={labelCls}>Secretariat address</label>
                  <textarea
                    rows={2}
                    value={contactForm.secretariat_address}
                    onChange={(e) =>
                      setContactForm((prev) => ({ ...prev, secretariat_address: e.target.value }))
                    }
                    placeholder="RUNSA Secretariat, Student Affairs Complex..."
                    className={`${inputCls} resize-y`}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className={labelCls}>Contact email</label>
                    <input
                      type="email"
                      value={contactForm.contact_email}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, contact_email: e.target.value }))
                      }
                      placeholder="runsa@run.edu.ng"
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className={labelCls}>Contact phone</label>
                    <input
                      type="text"
                      value={contactForm.contact_phone}
                      onChange={(e) =>
                        setContactForm((prev) => ({ ...prev, contact_phone: e.target.value }))
                      }
                      placeholder="+234 (0) 803 456 7890"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className={labelCls}>Office hours</label>
                  <input
                    type="text"
                    value={contactForm.office_hours}
                    onChange={(e) =>
                      setContactForm((prev) => ({ ...prev, office_hours: e.target.value }))
                    }
                    placeholder="Monday to Friday: 8:30 AM to 4:30 PM"
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Link
                  to="/about"
                  className="inline-block text-[11px] uppercase tracking-[0.16em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
                >
                  View About page ↗
                </Link>
                <button
                  type="submit"
                  disabled={isAnyBusy}
                  aria-busy={savingContact}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.16em] px-5 py-2.5 transition-colors cursor-pointer shrink-0 shadow-sm"
                >
                  {savingContact && <RunsaCrestSpinner size={15} />}
                  <span>{savingContact ? 'Saving...' : 'Save contact details'}</span>
                </button>
              </div>
            </form>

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
                <select
                  value={execForm.level}
                  onChange={(e) => setExecForm({ ...execForm, level: e.target.value })}
                  className={selectCls}
                  aria-label="Level"
                >
                  <option value="">Select level</option>
                  {RUN_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                  {execForm.level && !RUN_LEVELS.includes(execForm.level) && (
                    <option value={execForm.level}>{execForm.level}</option>
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={execForm.faculty}
                  onChange={(e) => setExecForm({ ...execForm, faculty: e.target.value })}
                  className={selectCls}
                  aria-label="Faculty"
                >
                  <option value="">Select faculty</option>
                  {RUN_FACULTIES.map((fac) => (
                    <option key={fac} value={fac}>
                      {fac}
                    </option>
                  ))}
                  {execForm.faculty && !RUN_FACULTIES.includes(execForm.faculty) && (
                    <option value={execForm.faculty}>{execForm.faculty}</option>
                  )}
                </select>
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
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  onChange={(e) => setExecPhoto(e.target.files?.[0] || null)}
                  className="text-[12px] text-[var(--text-muted)]"
                />
                {editingExecId === null && (
                  <button
                    type="button"
                    disabled={isAnyBusy}
                    onClick={handleQueueExec}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline-strong)] text-[var(--text-primary)] text-[10.5px] uppercase tracking-[0.16em] px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add to queue
                  </button>
                )}
              </div>

              {editingExecId === null && execQueue.length > 0 && (
                <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline-strong)] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    <span>Queued executives ({execQueue.length})</span>
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={clearExecQueue}
                      className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {execQueue.map((item) => (
                      <div
                        key={item.queueId}
                        className="px-3 py-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.previewUrl && (
                            <img
                              src={item.previewUrl}
                              alt={item.full_name}
                              className="w-9 h-10 rounded object-cover object-top border border-[var(--hairline)] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="text-[12.5px] text-[var(--text-primary)] font-medium truncate">
                              {item.full_name} · <span className="text-[var(--accent)]">{item.position}</span>
                            </div>
                            <div className="text-[10.5px] text-[var(--text-muted)] truncate">
                              {item.faculty || 'No faculty selected'} · {item.tenure_type} ({item.session_year})
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isAnyBusy}
                          onClick={() => removeQueuedExec(item.queueId)}
                          className="p-1 rounded text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Save & Back Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isAnyBusy}
              aria-busy={savingDirectory}
              onClick={handleSaveDirectory}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer shadow-sm"
            >
              {savingDirectory && <RunsaCrestSpinner size={16} />}
              <span>
                {savingDirectory
                  ? 'Saving...'
                  : editingExecId !== null || editingLandmarkId !== null
                    ? 'Save edited record →'
                    : totalDirectoryPending > 0
                      ? `Save all directory changes (${totalDirectoryPending}) →`
                      : 'Save directory changes →'}
              </span>
            </button>
            {renderBackToOverview()}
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
                        disabled={isAnyBusy}
                        onClick={() =>
                          runLockedAction(
                            `exec-toggle-${ex.id}`,
                            'Updating executive status...',
                            ex.full_name,
                            () => {
                              const fd = new FormData();
                              fd.append('tenure_type', ex.tenure_type === 'current' ? 'past' : 'current');
                              return api.updateExecutive(ex.id, fd);
                            }
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--accent-soft)] hover:opacity-90 text-[10px] uppercase tracking-[0.14em] text-[var(--accent)] font-medium cursor-pointer transition-colors disabled:opacity-50"
                      >
                        Mark {ex.tenure_type === 'current' ? 'Past' : 'Current'}
                      </button>
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() =>
                          runLockedAction(
                            `exec-del-${ex.id}`,
                            'Deleting executive record...',
                            ex.full_name,
                            () => api.deleteExecutive(ex.id)
                          )
                        }
                        className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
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
                {editingLandmarkId === null && (
                  <button
                    type="button"
                    disabled={isAnyBusy}
                    onClick={handleQueueLandmark}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--surface-card-strong)] hover:bg-[var(--accent-soft)] border border-[var(--hairline-strong)] text-[var(--text-primary)] text-[10.5px] uppercase tracking-[0.16em] px-4 py-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add pin to queue
                  </button>
                )}
              </div>
              {editingLandmarkId === null && landmarkQueue.length > 0 && (
                <div className="mx-4 mb-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline-strong)] p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    <span>Queued pins ({landmarkQueue.length})</span>
                    <button
                      type="button"
                      disabled={isAnyBusy}
                      onClick={() => setLandmarkQueue([])}
                      className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Clear
                    </button>
                  </div>
                  {landmarkQueue.map((lm) => (
                    <div
                      key={lm.queueId}
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] flex items-center justify-between gap-2 text-[12px]"
                    >
                      <div className="min-w-0">
                        <div className="text-[var(--text-primary)] truncate font-medium">{lm.name}</div>
                        <div className="text-[10.5px] text-[var(--text-muted)] truncate">
                          {lm.category} · {lm.latitude}, {lm.longitude}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() => removeQueuedLandmark(lm.queueId)}
                        className="p-1 rounded text-[var(--text-muted)] hover:text-rose-600 cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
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
                        disabled={isAnyBusy}
                        onClick={() => startEditLandmark(lm)}
                        className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] cursor-pointer transition-colors disabled:opacity-50"
                        title="Edit landmark"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() =>
                          runLockedAction(
                            `lm-del-${lm.id}`,
                            'Deleting map pin...',
                            lm.name,
                            () => api.deleteLandmark(lm.id)
                          )
                        }
                        className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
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
                multiple
                accept=".png,.jpg,.jpeg,.webp,.gif,.svg"
                onChange={(e) => {
                  handleAddGalleryFiles(e.target.files);
                  e.target.value = '';
                }}
                className="text-[12px] text-[var(--text-muted)]"
              />
              <button
                type="button"
                disabled={isAnyBusy}
                aria-busy={uploadingGallery}
                onClick={() => handlePublishGallery()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] disabled:opacity-65 disabled:cursor-not-allowed text-white text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition-colors cursor-pointer"
              >
                {uploadingGallery && <RunsaCrestSpinner size={15} />}
                <span>
                  {uploadingGallery
                    ? 'Uploading...'
                    : galleryQueue.length > 0
                      ? `Upload all (${galleryQueue.length})`
                      : 'Upload photos'}
                </span>
              </button>
            </div>
            {galleryQueue.length > 0 && (
              <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline-strong)] p-3 space-y-2">
                <div className="flex items-center justify-between text-[10.5px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  <span>Queued photos ({galleryQueue.length})</span>
                  <button
                    type="button"
                    disabled={isAnyBusy}
                    onClick={clearGalleryQueue}
                    className="text-rose-600 dark:text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Clear queue
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {galleryQueue.map((item) => (
                    <div
                      key={item.queueId}
                      className="flex items-center gap-2 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] p-1.5 pr-2 text-[11.5px]"
                    >
                      <img
                        src={item.previewUrl}
                        alt={item.file.name}
                        className="w-10 h-8 rounded object-cover shrink-0"
                      />
                      <span className="max-w-[120px] truncate text-[var(--text-primary)]">{item.category}</span>
                      <button
                        type="button"
                        disabled={isAnyBusy}
                        onClick={() => removeQueuedGallery(item.queueId)}
                        className="text-[var(--text-muted)] hover:text-rose-600 cursor-pointer disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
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
                      disabled={isAnyBusy}
                      onClick={() =>
                        runLockedAction(
                          `gal-del-${item.id}`,
                          'Deleting gallery photo...',
                          item.title,
                          () => api.deleteGalleryItem(item.id)
                        )
                      }
                      className="p-1.5 rounded-lg bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors disabled:opacity-50"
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
          <AdminAccountsPanel onBack={() => onTabChange('overview')} />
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
            {renderBackToOverview()}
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
