import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  FileUp,
  Lock,
  LogOut,
  Pin,
  Plus,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import type {
  AssociationInfo,
  CampusLandmark,
  Complaint,
  EventItem,
  Executive,
  GalleryItem,
  MemoItem,
  Programme,
} from '../types';

export type AdminView =
  | 'overview'
  | 'upload-memo'
  | 'upload-flyer'
  | 'add-event'
  | 'complaints'
  | 'directory'
  | 'confirmation';

interface AdminPageProps {
  isAdmin: boolean;
  adminEmail?: string;
  activeTab: AdminView;
  onTabChange: (tab: AdminView) => void;
  onAuthChange: (authenticated: boolean, email?: string) => void;
  onAssociationUpdated: (info: AssociationInfo) => void;
}

const inputCls =
  'w-full px-3.5 py-2.5 bg-white/[0.06] focus:bg-white/[0.09] rounded-xl text-[13px] text-white placeholder-white/35 outline-none transition-colors';
const selectCls =
  'w-full px-3.5 py-2.5 bg-[#0c0f18] focus:bg-[#111522] rounded-xl text-[13px] text-white outline-none transition-colors';
const labelCls = 'block text-[10px] uppercase tracking-[0.18em] text-white/65';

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
  onAssociationUpdated,
}: AdminPageProps) {
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Live data
  const [assoc, setAssoc] = useState<AssociationInfo | null>(null);
  const [executives, setExecutives] = useState<Executive[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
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
    session_year: '2025/2026',
    faculty: 'Faculty of Computing & Digital Technologies',
    department: '',
    level: '400 Level',
    bio: '',
    email: '',
  });
  const [execPhoto, setExecPhoto] = useState<File | null>(null);

  const [progForm, setProgForm] = useState({
    name: '',
    faculty: 'Faculty of Computing & Digital Technologies',
    degree_type: 'Undergraduate',
    duration: '4 Years',
    utme_requirements: '',
    description: '',
  });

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
  });
  const [galleryImage, setGalleryImage] = useState<File | null>(null);

  const loadAll = async () => {
    try {
      const [a, ex, pr, me, ev, cp, lm, gl] = await Promise.all([
        api.getAssociation(),
        api.getExecutives(),
        api.getProgrammes(),
        api.getMemos(),
        api.getEvents(),
        api.getComplaints(),
        api.getLandmarks(),
        api.getGallery(),
      ]);
      setAssoc(a);
      setExecutives(ex);
      setProgrammes(pr);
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
    }
  }, [isAdmin]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await api.login(loginEmail, loginPassword);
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
          <div className="w-11 h-11 rounded-xl bg-[#e3b83e]/12 text-[#e3b83e] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#3b82f6]">
              RUNSA Secretariat
            </p>
            <h1 className="font-serif-editorial text-4xl text-white mt-1">Admin workspace</h1>
            <p className="text-[13.5px] text-[#8c8c94] font-light mt-2 leading-relaxed">
              Sign in to upload memos &amp; flyers, publish events, manage directory records, and review complaints.
            </p>
          </div>

          {loginError && (
            <div className="p-3.5 rounded-xl bg-rose-950/45 text-rose-300 text-[13px]">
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
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter admin password"
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.2em] transition-colors cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Open admin workspace →'}
            </button>
          </form>

          <div className="p-4 rounded-xl bg-white/[0.04] text-[12px] text-[#8c8c94] space-y-1.5">
            <div className="text-[10px] uppercase tracking-[0.2em] text-[#e3b83e]">
              Secretariat Demo Credentials
            </div>
            <div>
              Email: <code className="font-mono text-white">admin@runsa.run.edu.ng</code>
            </div>
            <div>
              Password: <code className="font-mono text-white">RUNSAAdmin2026</code>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoginEmail('admin@runsa.run.edu.ng');
                setLoginPassword('RUNSAAdmin2026');
              }}
              className="text-[#3b82f6] hover:text-white text-[11px] uppercase tracking-[0.16em] cursor-pointer pt-1"
            >
              Fill credentials →
            </button>
          </div>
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
    setPublishingMemo(true);
    try {
      const fd = new FormData();
      fd.append('title', memoTitle);
      fd.append('category', memoCategory);
      fd.append('reference_code', memoRef);
      fd.append('issued_by', memoIssuer);
      fd.append('summary', memoSummary);
      fd.append('published_date', memoDate);
      fd.append('is_pinned', memoPinned ? '1' : '0');
      if (memoFile) fd.append('file', memoFile);

      await api.createMemo(fd);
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
    } finally {
      setPublishingMemo(false);
    }
  };

  const handlePublishEvent = async (e: FormEvent) => {
    e.preventDefault();
    setPublishingEvent(true);
    try {
      const fd = new FormData();
      fd.append('title', eventTitle);
      fd.append('category', eventCategory);
      fd.append('event_date', eventDate);
      fd.append('start_time', eventTime);
      fd.append('venue', eventVenue);
      fd.append('organizer', eventOrganizer);
      fd.append('description', eventDescription);
      if (eventBanner) fd.append('banner', eventBanner);

      await api.createEvent(fd);
      setEventTitle('');
      setEventDescription('');
      setEventBanner(null);
      await loadAll();
      setConfirmMessage({
        title: 'Campus event published',
        detail: 'Your event is now live on the student Events calendar.',
      });
      onTabChange('confirmation');
    } finally {
      setPublishingEvent(false);
    }
  };

  const handleSaveDirectory = async () => {
    if (assoc) {
      const updated = await api.updateAssociation(assoc);
      setAssoc(updated);
      onAssociationUpdated(updated);
    }
    if (execForm.full_name.trim() && execForm.position.trim()) {
      const fd = new FormData();
      Object.entries(execForm).forEach(([k, v]) => fd.append(k, v));
      if (execPhoto) fd.append('photo', execPhoto);
      await api.createExecutive(fd);
      setExecForm({ ...execForm, full_name: '', position: '', department: '', bio: '', email: '' });
      setExecPhoto(null);
    }
    if (progForm.name.trim() && progForm.faculty.trim()) {
      await api.createProgramme(progForm);
      setProgForm({ ...progForm, name: '', utme_requirements: '', description: '' });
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
      const fd = new FormData();
      fd.append('title', galleryForm.title);
      fd.append('category', galleryForm.category);
      fd.append('caption', galleryForm.caption);
      fd.append('photographer', galleryForm.photographer);
      fd.append('image', galleryImage);
      await api.createGalleryItem(fd);
      setGalleryForm({ ...galleryForm, title: '', caption: '' });
      setGalleryImage(null);
    }
    await loadAll();
    setConfirmMessage({
      title: 'Directory updates saved',
      detail: 'Association profile, executive records, programmes, gallery, and map pins have been updated.',
    });
    onTabChange('confirmation');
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
              <span className="text-[10px] uppercase tracking-[0.24em] text-[#e3b83e]">
                Admin · RUNSA Workspace
              </span>
              <div className="flex items-center gap-4 text-[12px] text-[#8c8c94]">
                <span>{adminEmail || 'admin@runsa.run.edu.ng'}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-[10px] uppercase tracking-[0.18em] cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign out
                </button>
              </div>
            </div>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-white">
              Manage student content
            </h1>
            <p className="text-[15px] text-[#8c8c94] font-light">
              Publish campus updates and events, manage directory records, and review student complaints.
            </p>
          </div>

          {/* 3 Content Modules */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="obsidian-surface rounded-2xl p-6 flex flex-col items-start gap-4 card-lift">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#3b82f6]">Module 01</span>
              <h2 className="font-serif-editorial text-3xl text-white">Memos &amp; flyers</h2>
              <p className="text-[13.5px] text-[#8c8c94] font-light flex-1">
                Upload a PDF memo or image flyer for the student bulletin ({memos.length} published).
              </p>
              <button
                type="button"
                onClick={() => switchToMemoOrFlyer('memo')}
                className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
              >
                Upload memo or flyer ↗
              </button>
            </div>

            <div className="obsidian-surface rounded-2xl p-6 flex flex-col items-start gap-4 card-lift">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#3b82f6]">Module 02</span>
              <h2 className="font-serif-editorial text-3xl text-white">Events</h2>
              <p className="text-[13.5px] text-[#8c8c94] font-light flex-1">
                Add an event with its date, time, banner, and venue ({events.length} active).
              </p>
              <button
                type="button"
                onClick={() => onTabChange('add-event')}
                className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
              >
                Add event ↗
              </button>
            </div>

            <div className="obsidian-surface rounded-2xl p-6 flex flex-col items-start gap-4 card-lift">
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#e3b83e]">Module 03</span>
              <h2 className="font-serif-editorial text-3xl text-white">Complaints</h2>
              <p className="text-[13.5px] text-[#8c8c94] font-light flex-1">
                Review the incoming student complaint queue ({complaints.filter((c) => c.status === 'Pending').length} pending).
              </p>
              <button
                type="button"
                onClick={() => onTabChange('complaints')}
                className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
              >
                Open complaint queue ↗
              </button>
            </div>
          </div>

          {/* Directory Management Banner */}
          <div className="obsidian-surface rounded-2xl px-6 py-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-serif-editorial text-2xl text-white">
                Association, executives, programmes &amp; campus map
              </h3>
              <p className="text-[13px] text-[#8c8c94] font-light">
                Manage {executives.length} executive records, {programmes.length} programmes, association details, and {landmarks.length} map pins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTabChange('directory')}
              className="rounded-xl bg-white/[0.06] hover:bg-[#3b82f6]/20 text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
            >
              Manage directory ↗
            </button>
          </div>

          {/* Recent Activity */}
          <div className="obsidian-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-serif-editorial text-3xl text-white">Recent activity</h2>
            <div className="space-y-2">
              {recentActivity.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 rounded-xl bg-white/[0.03] flex items-center justify-between gap-4"
                >
                  <span className="text-[14px] text-white flex-1 truncate">{item.title}</span>
                  <span className="text-[12px] text-[#8c8c94] w-24 shrink-0">{item.type}</span>
                  <span
                    className={`text-[10px] uppercase tracking-[0.18em] shrink-0 ${
                      item.isGold ? 'text-[#e3b83e]' : 'text-[#3b82f6]'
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
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#3b82f6]">
              Admin · Campus Bulletin
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-white">
              {activeTab === 'upload-flyer' ? 'Upload a flyer' : 'Upload a memo or flyer'}
            </h1>
            <p className="text-[15px] text-[#8c8c94] font-light">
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
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-white/[0.06] text-[#8c8c94] hover:bg-white/[0.1] hover:text-white'
              }`}
            >
              Memo
            </button>
            <button
              type="button"
              onClick={() => switchToMemoOrFlyer('flyer')}
              className={`px-4 py-2 rounded-xl text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors ${
                activeTab === 'upload-flyer'
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-white/[0.06] text-[#8c8c94] hover:bg-white/[0.1] hover:text-white'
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

              <label className="bg-white/[0.05] hover:bg-white/[0.08] rounded-xl p-5 flex items-center justify-between gap-4 cursor-pointer transition-colors">
                <div className="flex items-center gap-3">
                  <FileUp className="w-5 h-5 text-[#3b82f6]" />
                  <div>
                    <div className="text-[14px] text-white">
                      {memoFile ? `✓ ${memoFile.name}` : 'Select PDF memo or image flyer'}
                    </div>
                    <div className="text-[12px] text-[#8c8c94] font-light">
                      Supports PDF, PNG, JPG, WEBP, SVG (max 10MB)
                    </div>
                  </div>
                </div>
                <span className="rounded-lg bg-[#e3b83e]/12 px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] text-[#e3b83e]">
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
                <label className="inline-flex items-center gap-2 text-[12px] text-[#8c8c94] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memoPinned}
                    onChange={(e) => setMemoPinned(e.target.checked)}
                    className="accent-[#3b82f6]"
                  />
                  Pin to top of bulletin
                </label>

                <button
                  type="submit"
                  disabled={publishingMemo}
                  className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer"
                >
                  {publishingMemo ? 'Publishing...' : 'Publish to bulletin →'}
                </button>
              </div>
            </form>

            <div className="lg:col-span-4 obsidian-surface rounded-2xl p-6 space-y-3">
              <h2 className="font-serif-editorial text-2xl text-white">Upload checklist</h2>
              <p className="text-[13px] text-[#8c8c94] font-light leading-relaxed">
                Use a PDF for a memo, or a PNG or JPG for a flyer. Write a short description that tells students what the notice is about.
              </p>
              <p className="text-[13px] text-[#8c8c94] font-light leading-relaxed">
                Published items appear immediately on the Home hub and in the Memos &amp; Flyers bulletin page.
              </p>
            </div>
          </div>

          {/* Existing Memos Management */}
          <div className="obsidian-surface rounded-2xl p-6 space-y-3">
            <div className="font-serif-editorial text-2xl text-white pb-1">
              Published Bulletin Items ({memos.length})
            </div>
            <div className="space-y-2">
              {memos.map((m) => (
                <div
                  key={m.id}
                  className="px-4 py-3 rounded-xl bg-white/[0.03] flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[14px] text-white">{m.title}</div>
                    <div className="text-[12px] text-[#8c8c94] font-light">
                      {m.category} · {formatDisplayDate(m.published_date)} {m.file_name ? `· ${m.file_name}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => api.updateMemo(m.id, { is_pinned: m.is_pinned ? 0 : 1 }).then(loadAll)}
                      className={`p-2 rounded-lg cursor-pointer transition-colors ${
                        m.is_pinned
                          ? 'bg-[#e3b83e]/15 text-[#e3b83e]'
                          : 'bg-white/[0.05] text-[#8c8c94] hover:bg-white/[0.1] hover:text-white'
                      }`}
                      title="Toggle pin"
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => api.deleteMemo(m.id).then(loadAll)}
                      className="p-2 rounded-lg bg-white/[0.05] text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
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
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#3b82f6]">
              Admin · Campus Events
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-white">
              Add an event
            </h1>
            <p className="text-[15px] text-[#8c8c94] font-light">
              Create a calendar listing students can view from the hub.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handlePublishEvent}
              className="lg:col-span-8 obsidian-surface rounded-2xl p-6 sm:p-8 space-y-5"
            >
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

              <label className="inline-flex items-center gap-2 text-[12px] text-[#e3b83e] cursor-pointer hover:text-white transition-colors">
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
                  className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer"
                >
                  {publishingEvent ? 'Publishing...' : 'Publish event →'}
                </button>
              </div>
            </form>

            <div className="lg:col-span-4 obsidian-surface rounded-2xl p-6 space-y-3">
              <h2 className="font-serif-editorial text-2xl text-white">Before you publish</h2>
              <p className="text-[13px] text-[#8c8c94] font-light leading-relaxed">
                Confirm the date, time and venue. Tell students what to expect and whether they need to register.
              </p>
            </div>
          </div>

          <div className="obsidian-surface rounded-2xl p-6 space-y-3">
            <div className="font-serif-editorial text-2xl text-white pb-1">
              Scheduled Campus Events ({events.length})
            </div>
            <div className="space-y-2">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="px-4 py-3 rounded-xl bg-white/[0.03] flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-[14px] text-white">{ev.title}</div>
                    <div className="text-[12px] text-[#8c8c94] font-light">
                      {formatDisplayDate(ev.event_date)} · {ev.start_time} · {ev.venue} · {ev.rsvp_count} RSVPs
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => api.deleteEvent(ev.id).then(loadAll)}
                    className="p-2 rounded-lg bg-white/[0.05] text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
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

      {/* MANAGE COMPLAINTS */}
      {activeTab === 'complaints' && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#3b82f6]">
              Admin · Student Support
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-white">
              Complaint queue
            </h1>
            <p className="text-[15px] text-[#8c8c94] font-light">
              Review incoming student concerns, update resolution statuses, and post official responses.
            </p>
          </div>

          <div className="obsidian-surface rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-2">
              <h2 className="font-serif-editorial text-3xl text-white">Incoming reports</h2>
              <span className="text-[10px] uppercase tracking-[0.22em] text-[#3b82f6]">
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
                    className="bg-white/[0.04] rounded-2xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-serif-editorial text-2xl text-white">{c.subject}</div>
                        <div className="text-[12px] text-[#8c8c94] font-light">
                          {c.tracking_code} · {c.category} · {c.student_name}
                          {c.location ? ` · ${c.location}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-[10px] uppercase tracking-[0.2em] ${
                            c.status === 'Pending' ? 'text-[#e3b83e]' : 'text-[#3b82f6]'
                          }`}
                        >
                          {c.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => api.deleteComplaint(c.id).then(loadAll)}
                          className="p-2 rounded-lg bg-white/[0.05] text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                          title="Delete complaint"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[13px] text-[#8c8c94] font-light bg-white/[0.03] rounded-xl p-3.5">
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
                        className="md:col-span-3 px-3 py-2.5 rounded-xl bg-[#0c0f18] text-[12.5px] text-white outline-none"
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
                        className="md:col-span-7 px-3.5 py-2.5 rounded-xl bg-white/[0.06] focus:bg-white/[0.09] text-[12.5px] text-white placeholder-white/35 outline-none transition-colors"
                      />

                      <button
                        type="button"
                        onClick={() => handleUpdateComplaint(c.id)}
                        className="md:col-span-2 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] cursor-pointer transition-colors"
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
      {activeTab === 'directory' && assoc && (
        <>
          <div className="space-y-3 pb-4">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#3b82f6]">
              Admin · Student Directory
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-white">
              Manage directory content
            </h1>
            <p className="text-[15px] text-[#8c8c94] font-light">
              Update association information, executive records, academic programmes, and campus map pins.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Association Profile */}
            <div className="obsidian-surface rounded-2xl p-6 space-y-4">
              <h2 className="font-serif-editorial text-2xl text-white">Association profile</h2>
              <div className="space-y-1.5">
                <label className={labelCls}>Association name</label>
                <input
                  value={assoc.name}
                  onChange={(e) => setAssoc({ ...assoc, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelCls}>Announcement banner</label>
                <input
                  value={assoc.announcement_banner}
                  onChange={(e) => setAssoc({ ...assoc, announcement_banner: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelCls}>Summary</label>
                <textarea
                  rows={3}
                  value={assoc.about_summary}
                  onChange={(e) => setAssoc({ ...assoc, about_summary: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            {/* Executive Record */}
            <div className="obsidian-surface rounded-2xl p-6 space-y-4">
              <h2 className="font-serif-editorial text-2xl text-white">Add executive record</h2>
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
                  placeholder="2025/2026"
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
                className="text-[12px] text-[#8c8c94]"
              />
            </div>

            {/* Programme Entry */}
            <div className="obsidian-surface rounded-2xl p-6 space-y-4">
              <h2 className="font-serif-editorial text-2xl text-white">Add programme entry</h2>
              <div className="space-y-1.5">
                <label className={labelCls}>Programme name</label>
                <input
                  placeholder="e.g. B.Sc. Data Science"
                  value={progForm.name}
                  onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelCls}>Faculty</label>
                <input
                  value={progForm.faculty}
                  onChange={(e) => setProgForm({ ...progForm, faculty: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={progForm.degree_type}
                  onChange={(e) => setProgForm({ ...progForm, degree_type: e.target.value })}
                  className={selectCls}
                >
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
                <input
                  placeholder="4 Years"
                  value={progForm.duration}
                  onChange={(e) => setProgForm({ ...progForm, duration: e.target.value })}
                  className={inputCls}
                />
              </div>
              <input
                placeholder="Short description"
                value={progForm.description}
                onChange={(e) => setProgForm({ ...progForm, description: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          {/* Save & Back Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveDirectory}
              className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer"
            >
              Save directory changes →
            </button>
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-[11px] uppercase tracking-[0.18em] px-6 py-3 transition-colors cursor-pointer"
            >
              Back to admin
            </button>
          </div>

          {/* Existing Executives & Map Pins Quick Manager */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
            <div className="obsidian-surface rounded-2xl max-h-[380px] overflow-y-auto editorial-scroll">
              <div className="px-5 py-3.5 font-serif-editorial text-2xl text-white sticky top-0 bg-[#090b12]/95">
                Executives ({executives.length})
              </div>
              <div className="px-4 pb-4 space-y-2">
                {executives.map((ex) => (
                  <div
                    key={ex.id}
                    className="px-4 py-3 rounded-xl bg-white/[0.03] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-[13.5px] text-white">
                        {ex.full_name} · <span className="text-[#3b82f6]">{ex.position}</span>
                      </div>
                      <div className="text-[10.5px] uppercase tracking-[0.14em] text-[#8c8c94]">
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
                        className="px-2.5 py-1.5 rounded-lg bg-[#3b82f6]/12 hover:bg-[#3b82f6]/25 text-[10px] uppercase tracking-[0.14em] text-[#3b82f6] cursor-pointer transition-colors"
                      >
                        Mark {ex.tenure_type === 'current' ? 'Past' : 'Current'}
                      </button>
                      <button
                        type="button"
                        onClick={() => api.deleteExecutive(ex.id).then(loadAll)}
                        className="p-1.5 rounded-lg bg-white/[0.05] text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="obsidian-surface rounded-2xl max-h-[380px] overflow-y-auto editorial-scroll">
              <div className="px-5 py-3.5 font-serif-editorial text-2xl text-white sticky top-0 bg-[#090b12]/95 flex items-center justify-between">
                <span>OpenStreetMap Pins ({landmarks.length})</span>
                <Plus className="w-4 h-4 text-[#3b82f6]" />
              </div>
              <div className="p-4 bg-white/[0.03] grid grid-cols-2 gap-2.5 mx-4 mb-3 rounded-xl">
                <input
                  placeholder="New landmark name"
                  value={landmarkForm.name}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, name: e.target.value })}
                  className="col-span-2 px-3 py-2 rounded-xl bg-white/[0.06] text-[12px] text-white outline-none"
                />
                <input
                  placeholder="Lat (7.6812)"
                  value={landmarkForm.latitude}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, latitude: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-white/[0.06] text-[12px] text-white outline-none"
                />
                <input
                  placeholder="Lng (4.4583)"
                  value={landmarkForm.longitude}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, longitude: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-white/[0.06] text-[12px] text-white outline-none"
                />
                <input
                  placeholder="Short description"
                  value={landmarkForm.description}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, description: e.target.value })}
                  className="col-span-2 px-3 py-2 rounded-xl bg-white/[0.06] text-[12px] text-white outline-none"
                />
              </div>
              <div className="px-4 pb-4 space-y-2">
                {landmarks.map((lm) => (
                  <div
                    key={lm.id}
                    className="px-4 py-3 rounded-xl bg-white/[0.03] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-[13px] text-white">{lm.name}</div>
                      <div className="text-[11px] text-[#8c8c94] font-light">
                        {lm.category} · {lm.latitude}, {lm.longitude}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => api.deleteLandmark(lm.id).then(loadAll)}
                      className="p-1.5 rounded-lg bg-white/[0.05] text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors"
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
              <h2 className="font-serif-editorial text-2xl text-white">
                Campus gallery ({galleryItems.length})
              </h2>
              <Link
                to="/gallery"
                className="text-[11px] uppercase tracking-[0.16em] text-[#3b82f6] hover:text-white transition-colors"
              >
                Open gallery ↗
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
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
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => setGalleryImage(e.target.files?.[0] || null)}
                className="text-[12px] text-[#8c8c94] self-center"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {galleryItems.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-3 rounded-xl bg-white/[0.03] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[13px] text-white truncate">{item.title}</div>
                    <div className="text-[11px] text-[#8c8c94] truncate">{item.category}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => api.deleteGalleryItem(item.id).then(loadAll)}
                    className="p-1.5 rounded-lg bg-white/[0.05] text-rose-400 hover:bg-rose-500/20 cursor-pointer transition-colors shrink-0"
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
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#3b82f6]">
              Admin · Confirmation
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal leading-[0.98] tracking-[-0.015em] text-white">
              Publication complete
            </h1>
            <p className="text-[15px] text-[#8c8c94] font-light">
              Your updates have been saved to the RUNSA portal database.
            </p>
          </div>

          <div className="obsidian-surface rounded-2xl p-7 sm:p-9 space-y-5">
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#e3b83e] block">
              ✓ Published
            </span>

            <h2 className="font-serif-editorial text-3xl sm:text-4xl text-white">
              {confirmMessage.title}
            </h2>

            <p className="text-[15px] text-[#8c8c94] font-light">{confirmMessage.detail}</p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/memos"
                className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors"
              >
                View bulletin ↗
              </Link>
              <Link
                to="/events"
                className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors"
              >
                View events ↗
              </Link>
              <button
                type="button"
                onClick={() => onTabChange('overview')}
                className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-[11px] uppercase tracking-[0.18em] px-5 py-2.5 transition-colors cursor-pointer"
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
