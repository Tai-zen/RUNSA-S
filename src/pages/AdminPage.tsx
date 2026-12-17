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
  const [confirmMessage, setConfirmMessage] = useState({
    title: 'Changes published',
    detail: 'Your update is now live on the student-facing RUNSA portal.',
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
    hours: 'Mon – Fri: 8:00 AM – 5:00 PM',
  });

  const loadAll = async () => {
    try {
      const [a, ex, pr, me, ev, cp, lm] = await Promise.all([
        api.getAssociation(),
        api.getExecutives(),
        api.getProgrammes(),
        api.getMemos(),
        api.getEvents(),
        api.getComplaints(),
        api.getLandmarks(),
      ]);
      setAssoc(a);
      setExecutives(ex);
      setProgrammes(pr);
      setMemos(me);
      setEvents(ev);
      setComplaints(cp);
      setLandmarks(lm);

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
      <div className="max-w-md mx-auto px-5 py-16 animate-page-enter">
        <div className="bg-white rounded-[16px] border border-[#DCE4F0] shadow-xs p-8 space-y-5">
          <div className="w-11 h-11 rounded-[10px] bg-[#0B2D6B] text-[#E8C44C] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B2D6B]">
              RUNSA SECRETARIAT
            </p>
            <h1 className="text-[26px] font-bold text-[#0B1B3A] mt-1">Admin workspace</h1>
            <p className="text-[14px] text-[#475B7A] mt-1">
              Sign in to upload memos &amp; flyers, publish events, manage directory records, and review complaints.
            </p>
          </div>

          {loginError && (
            <div className="p-3 rounded-[9px] bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-[13px] font-semibold text-[#0B1B3A]">Admin email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@runsa.run.edu.ng"
                className="w-full px-3.5 py-2.5 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[13px] font-semibold text-[#0B1B3A]">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
              />
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-2.5 rounded-[9px] bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] transition cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Open admin workspace →'}
            </button>
          </form>

          <div className="p-4 rounded-[12px] bg-[#E8EFFA] border border-[#D4E0F2] text-[12px] text-[#475B7A] space-y-1.5">
            <div className="font-bold text-[#0B1B3A]">Secretariat Demo Credentials</div>
            <div>
              Email: <code className="font-mono text-[#0B2D6B]">admin@runsa.run.edu.ng</code>
            </div>
            <div>
              Password: <code className="font-mono text-[#0B2D6B]">RUNSA-Admin-2026</code>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoginEmail('admin@runsa.run.edu.ng');
                setLoginPassword('RUNSA-Admin-2026');
              }}
              className="text-[#0B2D6B] font-bold underline cursor-pointer pt-1"
            >
              Fill credentials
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
        detail: 'Your event is now live on the student Events calendar and Home page.',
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
    await loadAll();
    setConfirmMessage({
      title: 'Directory updates saved',
      detail: 'Association profile, executive records, programmes, and map pins have been updated.',
    });
    onTabChange('confirmation');
  };

  const handleUpdateComplaint = async (id: number) => {
    const edit = complaintEdits[id];
    if (!edit) return;
    await api.updateComplaint(id, edit);
    await loadAll();
  };

  // Recent activity items combining memos, events, complaints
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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[40px] space-y-[22px] animate-page-enter">
      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <>
          <div className="bg-[#0B2D6B] rounded-[16px] p-[28px] space-y-[9px] relative overflow-hidden border border-[#163F87]">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="bg-[#E8C44C] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#071F4A]">
                ADMIN  /  RUNSA WORKSPACE
              </span>
              <div className="flex items-center gap-3 text-[12px] text-[#C8D7F0]">
                <span>{adminEmail || 'admin@runsa.run.edu.ng'}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] bg-[#163F87] hover:bg-[#1e4ea3] text-white font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign out
                </button>
              </div>
            </div>
            <h1 className="font-bold text-[36px] sm:text-[49px] leading-[1.1] tracking-[-1.47px] text-white">
              Manage student content
            </h1>
            <p className="text-[16px] leading-[23px] text-[#D7E3F7]">
              Publish campus updates and events, manage directory records, and review student complaints.
            </p>
          </div>

          {/* 3 Content Modules */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px]">
            <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] flex flex-col items-start gap-[15px] card-lift">
              <span className="bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
                01
              </span>
              <h2 className="font-bold text-[22px] text-[#0B1B3A]">Memos &amp; flyers</h2>
              <p className="text-[14px] text-[#475B7A] flex-1">
                Upload a PDF memo or image flyer for the student bulletin ({memos.length} published).
              </p>
              <button
                type="button"
                onClick={() => switchToMemoOrFlyer('memo')}
                className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition cursor-pointer"
              >
                Upload memo or flyer  ↗
              </button>
            </div>

            <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] flex flex-col items-start gap-[15px] card-lift">
              <span className="bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
                02
              </span>
              <h2 className="font-bold text-[22px] text-[#0B1B3A]">Events</h2>
              <p className="text-[14px] text-[#475B7A] flex-1">
                Add an event with its date, time, banner, and venue ({events.length} active).
              </p>
              <button
                type="button"
                onClick={() => onTabChange('add-event')}
                className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition cursor-pointer"
              >
                Add event  ↗
              </button>
            </div>

            <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] flex flex-col items-start gap-[15px] card-lift">
              <span className="bg-[#FBF3D5] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#8F6B0B]">
                03
              </span>
              <h2 className="font-bold text-[22px] text-[#0B1B3A]">Complaints</h2>
              <p className="text-[14px] text-[#475B7A] flex-1">
                Review the incoming student complaint queue ({complaints.filter((c) => c.status === 'Pending').length} pending).
              </p>
              <button
                type="button"
                onClick={() => onTabChange('complaints')}
                className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition cursor-pointer"
              >
                Open complaint queue  ↗
              </button>
            </div>
          </div>

          {/* Directory Management Banner */}
          <div className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[12px] px-[18px] py-[14px] flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h3 className="font-bold text-[17px] text-[#0B1B3A]">
                Association, executives, programmes &amp; campus map
              </h3>
              <p className="text-[13px] text-[#475B7A]">
                Manage {executives.length} executive records, {programmes.length} programmes, association details, and {landmarks.length} map pins.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onTabChange('directory')}
              className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[13px] px-[13px] py-[9px] rounded-[9px] transition cursor-pointer"
            >
              Manage directory  ↗
            </button>
          </div>

          {/* Recent Activity */}
          <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-[15px]">
            <h2 className="font-bold text-[23px] text-[#0B1B3A]">Recent activity</h2>
            <div className="divide-y divide-[#EEF2F8]">
              {recentActivity.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-semibold text-[14px] text-[#0B1B3A] flex-1 truncate">
                    {item.title}
                  </span>
                  <span className="text-[13px] text-[#475B7A] w-24 shrink-0">{item.type}</span>
                  <span
                    className={`px-[10px] py-[4px] rounded-full font-bold text-[11px] shrink-0 ${
                      item.isGold
                        ? 'bg-[#FBF3D5] text-[#8F6B0B]'
                        : 'bg-[#E8EFFA] text-[#0B2D6B]'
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
          <div className="space-y-[7px]">
            <p className="font-bold text-[12px] text-[#0B2D6B]">ADMIN  /  CAMPUS BULLETIN</p>
            <h1 className="font-bold text-[40px] sm:text-[51px] leading-[1.1] tracking-[-1.53px] text-[#0B1B3A]">
              {activeTab === 'upload-flyer' ? 'Upload a flyer' : 'Upload a memo or flyer'}
            </h1>
            <p className="text-[16px] text-[#475B7A]">
              {activeTab === 'upload-flyer'
                ? 'Publish an image flyer directly to the student bulletin.'
                : 'Add a PDF memo or image flyer to the student bulletin.'}
            </p>
          </div>

          <div className="flex items-center gap-[8px]">
            <button
              type="button"
              onClick={() => switchToMemoOrFlyer('memo')}
              className={`px-[13px] py-[9px] rounded-[9px] text-[13px] font-semibold border cursor-pointer ${
                activeTab === 'upload-memo'
                  ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                  : 'bg-white text-[#0B2D6B] border-[#DCE4F0]'
              }`}
            >
              Memo
            </button>
            <button
              type="button"
              onClick={() => switchToMemoOrFlyer('flyer')}
              className={`px-[13px] py-[9px] rounded-[9px] text-[13px] font-semibold border cursor-pointer ${
                activeTab === 'upload-flyer'
                  ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                  : 'bg-white text-[#0B2D6B] border-[#DCE4F0]'
              }`}
            >
              Flyer
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px] items-start">
            <form
              onSubmit={handlePublishMemo}
              className="lg:col-span-8 bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-[15px]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">Title *</label>
                  <input
                    required
                    value={memoTitle}
                    onChange={(e) => setMemoTitle(e.target.value)}
                    placeholder={
                      activeTab === 'upload-flyer'
                        ? 'e.g. Campus well-being campaign'
                        : 'e.g. Student town hall notice'
                    }
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>

                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                    Content type *
                  </label>
                  <select
                    value={memoCategory}
                    onChange={(e) => setMemoCategory(e.target.value)}
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  >
                    <option value="Official Memo">Official Memo</option>
                    <option value="Event Flyer">Event Flyer</option>
                    <option value="Academic Circular">Academic Circular</option>
                    <option value="Welfare Notice">Welfare Notice</option>
                    <option value="SRC Bulletin">SRC Bulletin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px]">
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                    Reference code
                  </label>
                  <input
                    value={memoRef}
                    onChange={(e) => setMemoRef(e.target.value)}
                    placeholder="RUNSA/GEN/2026/051"
                    className="w-full px-[13px] py-[10px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">Issued by</label>
                  <input
                    value={memoIssuer}
                    onChange={(e) => setMemoIssuer(e.target.value)}
                    className="w-full px-[13px] py-[10px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">Date</label>
                  <input
                    type="date"
                    value={memoDate}
                    onChange={(e) => setMemoDate(e.target.value)}
                    className="w-full px-[13px] py-[10px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
              </div>

              <div className="space-y-[6px]">
                <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                  Short description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={memoSummary}
                  onChange={(e) => setMemoSummary(e.target.value)}
                  placeholder="Write a concise summary for students..."
                  className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>

              <label className="bg-[#F5F7FB] border border-[#DCE4F0] hover:border-[#0B2D6B] rounded-[15px] p-[20px] flex items-center justify-between gap-4 cursor-pointer transition">
                <div className="flex items-center gap-3">
                  <FileUp className="w-5 h-5 text-[#0B2D6B]" />
                  <div>
                    <div className="font-semibold text-[14px] text-[#0B1B3A]">
                      {memoFile ? `✓ ${memoFile.name}` : 'Select PDF memo or image flyer'}
                    </div>
                    <div className="text-[12px] text-[#475B7A]">
                      Supports PDF, PNG, JPG, WEBP, SVG (max 10MB)
                    </div>
                  </div>
                </div>
                <span className="bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B] border border-[#DCE4F0]">
                  {memoFile ? 'ATTACHED' : 'BROWSE'}
                </span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.gif,.svg,.pdf"
                  onChange={(e) => setMemoFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#475B7A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memoPinned}
                    onChange={(e) => setMemoPinned(e.target.checked)}
                    className="accent-[#0B2D6B]"
                  />
                  Pin to top of bulletin
                </label>

                <button
                  type="submit"
                  disabled={publishingMemo}
                  className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition cursor-pointer"
                >
                  {publishingMemo ? 'Publishing...' : 'Publish to bulletin  →'}
                </button>
              </div>
            </form>

            <div className="lg:col-span-4 bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] space-y-[14px]">
              <h2 className="font-bold text-[20px] text-[#0B1B3A]">Upload checklist</h2>
              <p className="text-[14px] text-[#475B7A] leading-[20px]">
                Use a PDF for a memo, or a PNG or JPG for a flyer. Write a short description that tells students what the notice is about.
              </p>
              <p className="text-[13px] text-[#475B7A] leading-[19px]">
                Published items appear immediately on the Home page and in the Memos &amp; Flyers bulletin.
              </p>
            </div>
          </div>

          {/* Existing Memos Management */}
          <div className="bg-white border border-[#DCE4F0] rounded-[15px] divide-y divide-[#EEF2F8]">
            <div className="px-6 py-4 font-bold text-[16px] text-[#0B1B3A]">
              Published Bulletin Items ({memos.length})
            </div>
            {memos.map((m) => (
              <div key={m.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-[14px] text-[#0B1B3A]">{m.title}</div>
                  <div className="text-[12px] text-[#475B7A]">
                    {m.category} · {m.published_date} {m.file_name ? `· ${m.file_name}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => api.updateMemo(m.id, { is_pinned: m.is_pinned ? 0 : 1 }).then(loadAll)}
                    className={`p-1.5 rounded-[8px] cursor-pointer ${
                      m.is_pinned ? 'bg-[#FBF3D5] text-[#8F6B0B]' : 'text-[#475B7A] hover:bg-[#F5F7FB]'
                    }`}
                    title="Toggle pin"
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => api.deleteMemo(m.id).then(loadAll)}
                    className="p-1.5 rounded-[8px] text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ADD EVENT */}
      {activeTab === 'add-event' && (
        <>
          <div className="space-y-[7px]">
            <p className="font-bold text-[12px] text-[#0B2D6B]">ADMIN  /  CAMPUS EVENTS</p>
            <h1 className="font-bold text-[40px] sm:text-[51px] leading-[1.1] tracking-[-1.53px] text-[#0B1B3A]">
              Add an event
            </h1>
            <p className="text-[16px] text-[#475B7A]">
              Create a calendar listing students can view from the hub.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px] items-start">
            <form
              onSubmit={handlePublishEvent}
              className="lg:col-span-8 bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-[15px]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                    Event name *
                  </label>
                  <input
                    required
                    value={eventTitle}
                    onChange={(e) => setEventTitle(e.target.value)}
                    placeholder="e.g. Student town hall"
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">Category</label>
                  <select
                    value={eventCategory}
                    onChange={(e) => setEventCategory(e.target.value)}
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">Date *</label>
                  <input
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                    Start time *
                  </label>
                  <input
                    required
                    value={eventTime}
                    onChange={(e) => setEventTime(e.target.value)}
                    placeholder="4:00 PM"
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">Venue *</label>
                  <input
                    required
                    value={eventVenue}
                    onChange={(e) => setEventVenue(e.target.value)}
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
                <div className="space-y-[6px]">
                  <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                    Organizer
                  </label>
                  <input
                    value={eventOrganizer}
                    onChange={(e) => setEventOrganizer(e.target.value)}
                    className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                  />
                </div>
              </div>

              <div className="space-y-[6px]">
                <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                  Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  placeholder="Describe the event, speakers, or agenda..."
                  className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0B2D6B] cursor-pointer hover:underline">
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
                  className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition cursor-pointer"
                >
                  {publishingEvent ? 'Publishing...' : 'Publish event  →'}
                </button>
              </div>
            </form>

            <div className="lg:col-span-4 bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] space-y-[14px]">
              <h2 className="font-bold text-[20px] text-[#0B1B3A]">Before you publish</h2>
              <p className="text-[14px] text-[#475B7A] leading-[20px]">
                Confirm the date, time and venue. Tell students what to expect and whether they need to register.
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#DCE4F0] rounded-[15px] divide-y divide-[#EEF2F8]">
            <div className="px-6 py-4 font-bold text-[16px] text-[#0B1B3A]">
              Scheduled Campus Events ({events.length})
            </div>
            {events.map((ev) => (
              <div key={ev.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-[14px] text-[#0B1B3A]">{ev.title}</div>
                  <div className="text-[12px] text-[#475B7A]">
                    {ev.event_date} · {ev.start_time} · {ev.venue} · {ev.rsvp_count} RSVPs
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => api.deleteEvent(ev.id).then(loadAll)}
                  className="p-1.5 rounded-[8px] text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Delete event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* MANAGE COMPLAINTS */}
      {activeTab === 'complaints' && (
        <>
          <div className="space-y-[7px]">
            <p className="font-bold text-[12px] text-[#0B2D6B]">ADMIN  /  STUDENT SUPPORT</p>
            <h1 className="font-bold text-[40px] sm:text-[51px] leading-[1.1] tracking-[-1.53px] text-[#0B1B3A]">
              Complaint queue
            </h1>
            <p className="text-[16px] text-[#475B7A]">
              Review incoming student concerns, update resolution statuses, and post official responses.
            </p>
          </div>

          <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-[15px]">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-bold text-[23px] text-[#0B1B3A]">Incoming reports</h2>
              <span className="bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
                LIVE QUEUE ({complaints.length})
              </span>
            </div>

            <div className="space-y-3">
              {complaints.map((c) => {
                const edit = complaintEdits[c.id] || {
                  status: c.status,
                  admin_response: c.admin_response || '',
                };
                return (
                  <div
                    key={c.id}
                    className="bg-[#F5F7FB] border border-[#DCE4F0] rounded-[10px] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-[15px] text-[#0B1B3A]">{c.subject}</div>
                        <div className="text-[12px] text-[#475B7A]">
                          {c.tracking_code} · {c.category} · {c.student_name}
                          {c.location ? ` · ${c.location}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-[12px] py-[5px] rounded-full font-bold text-[11px] ${
                            c.status === 'Pending'
                              ? 'bg-[#FBF3D5] text-[#8F6B0B]'
                              : 'bg-white text-[#0B2D6B] border border-[#DCE4F0]'
                          }`}
                        >
                          {c.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => api.deleteComplaint(c.id).then(loadAll)}
                          className="p-1.5 rounded-[8px] text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete complaint"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[13px] text-[#475B7A] bg-white p-3 rounded-[8px] border border-[#DCE4F0]">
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
                        className="md:col-span-3 px-3 py-2 rounded-[8px] bg-white border border-[#DCE4F0] text-[13px] font-semibold"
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
                        className="md:col-span-7 px-3 py-2 rounded-[8px] bg-white border border-[#DCE4F0] text-[13px]"
                      />

                      <button
                        type="button"
                        onClick={() => handleUpdateComplaint(c.id)}
                        className="md:col-span-2 py-2 rounded-[8px] bg-[#0B2D6B] hover:bg-[#163F87] text-white text-[13px] font-semibold cursor-pointer"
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
          <div className="space-y-[7px]">
            <p className="font-bold text-[12px] text-[#0B2D6B]">ADMIN  /  STUDENT DIRECTORY</p>
            <h1 className="font-bold text-[40px] sm:text-[51px] leading-[1.1] tracking-[-1.53px] text-[#0B1B3A]">
              Manage directory content
            </h1>
            <p className="text-[16px] text-[#475B7A]">
              Update association information, executive records, academic programmes, and campus map pins.
            </p>
          </div>

          {/* 3-Column Figma Directory Forms */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-[16px]">
            {/* Association Profile */}
            <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[22px] space-y-[13px]">
              <h2 className="font-bold text-[22px] text-[#0B1B3A]">Association profile</h2>
              <div className="space-y-1">
                <label className="block font-semibold text-[12px] text-[#0B1B3A]">
                  Association name
                </label>
                <input
                  value={assoc.name}
                  onChange={(e) => setAssoc({ ...assoc, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-[12px] text-[#0B1B3A]">
                  Announcement banner
                </label>
                <input
                  value={assoc.announcement_banner}
                  onChange={(e) => setAssoc({ ...assoc, announcement_banner: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-[12px] text-[#0B1B3A]">Summary</label>
                <textarea
                  rows={3}
                  value={assoc.about_summary}
                  onChange={(e) => setAssoc({ ...assoc, about_summary: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
            </div>

            {/* Executive Record */}
            <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[22px] space-y-[13px]">
              <h2 className="font-bold text-[22px] text-[#0B1B3A]">Add executive record</h2>
              <div className="space-y-1">
                <label className="block font-semibold text-[12px] text-[#0B1B3A]">Office</label>
                <input
                  placeholder="e.g. Treasurer"
                  value={execForm.position}
                  onChange={(e) => setExecForm({ ...execForm, position: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-[12px] text-[#0B1B3A]">Full name</label>
                <input
                  placeholder="Executive full name"
                  value={execForm.full_name}
                  onChange={(e) => setExecForm({ ...execForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={execForm.tenure_type}
                  onChange={(e) =>
                    setExecForm({ ...execForm, tenure_type: e.target.value as 'current' | 'past' })
                  }
                  className="px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[13px]"
                >
                  <option value="current">Current</option>
                  <option value="past">Past</option>
                </select>
                <input
                  placeholder="2025/2026"
                  value={execForm.session_year}
                  onChange={(e) => setExecForm({ ...execForm, session_year: e.target.value })}
                  className="px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[13px]"
                />
              </div>
              <input
                placeholder="Department"
                value={execForm.department}
                onChange={(e) => setExecForm({ ...execForm, department: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[13px]"
              />
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp"
                onChange={(e) => setExecPhoto(e.target.files?.[0] || null)}
                className="text-[12px] text-[#475B7A]"
              />
            </div>

            {/* Programme Entry */}
            <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[22px] space-y-[13px]">
              <h2 className="font-bold text-[22px] text-[#0B1B3A]">Add programme entry</h2>
              <div className="space-y-1">
                <label className="block font-semibold text-[12px] text-[#0B1B3A]">
                  Programme name
                </label>
                <input
                  placeholder="e.g. B.Sc. Data Science"
                  value={progForm.name}
                  onChange={(e) => setProgForm({ ...progForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="space-y-1">
                <label className="block font-semibold text-[12px] text-[#0B1B3A]">Faculty</label>
                <input
                  value={progForm.faculty}
                  onChange={(e) => setProgForm({ ...progForm, faculty: e.target.value })}
                  className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={progForm.degree_type}
                  onChange={(e) => setProgForm({ ...progForm, degree_type: e.target.value })}
                  className="px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[13px]"
                >
                  <option value="Undergraduate">Undergraduate</option>
                  <option value="Postgraduate">Postgraduate</option>
                </select>
                <input
                  placeholder="4 Years"
                  value={progForm.duration}
                  onChange={(e) => setProgForm({ ...progForm, duration: e.target.value })}
                  className="px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[13px]"
                />
              </div>
              <input
                placeholder="Short description"
                value={progForm.description}
                onChange={(e) => setProgForm({ ...progForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[13px]"
              />
            </div>
          </div>

          {/* Save & Back Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveDirectory}
              className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[13px] px-[15px] py-[10px] rounded-[9px] transition cursor-pointer"
            >
              Save directory changes  →
            </button>
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] text-[#0B2D6B] font-semibold text-[13px] px-[15px] py-[10px] rounded-[9px] transition cursor-pointer"
            >
              Back to admin
            </button>
          </div>

          {/* Existing Executives & Map Pins Quick Manager */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="bg-white border border-[#DCE4F0] rounded-[15px] divide-y divide-[#EEF2F8] max-h-[380px] overflow-y-auto">
              <div className="px-5 py-3.5 font-bold text-[15px] text-[#0B1B3A] sticky top-0 bg-white border-b border-[#DCE4F0]">
                Executives ({executives.length})
              </div>
              {executives.map((ex) => (
                <div key={ex.id} className="px-5 py-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[13px] text-[#0B1B3A]">
                      {ex.full_name} · <span className="text-[#0B2D6B]">{ex.position}</span>
                    </div>
                    <div className="text-[11px] text-[#475B7A]">
                      {ex.tenure_type.toUpperCase()} ({ex.session_year})
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const fd = new FormData();
                        fd.append('tenure_type', ex.tenure_type === 'current' ? 'past' : 'current');
                        api.updateExecutive(ex.id, fd).then(loadAll);
                      }}
                      className="px-2 py-1 rounded bg-[#E8EFFA] text-[#0B2D6B] text-[11px] font-semibold cursor-pointer"
                    >
                      Mark {ex.tenure_type === 'current' ? 'Past' : 'Current'}
                    </button>
                    <button
                      type="button"
                      onClick={() => api.deleteExecutive(ex.id).then(loadAll)}
                      className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#DCE4F0] rounded-[15px] divide-y divide-[#EEF2F8] max-h-[380px] overflow-y-auto">
              <div className="px-5 py-3.5 font-bold text-[15px] text-[#0B1B3A] sticky top-0 bg-white border-b border-[#DCE4F0] flex items-center justify-between">
                <span>OpenStreetMap Pins ({landmarks.length})</span>
                <Plus className="w-4 h-4 text-[#0B2D6B]" />
              </div>
              <div className="p-4 bg-[#F5F7FB] grid grid-cols-2 gap-2">
                <input
                  placeholder="New landmark name"
                  value={landmarkForm.name}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, name: e.target.value })}
                  className="col-span-2 px-3 py-1.5 rounded-[7px] bg-white border border-[#DCE4F0] text-[12px]"
                />
                <input
                  placeholder="Lat (7.6812)"
                  value={landmarkForm.latitude}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, latitude: e.target.value })}
                  className="px-3 py-1.5 rounded-[7px] bg-white border border-[#DCE4F0] text-[12px]"
                />
                <input
                  placeholder="Lng (4.4583)"
                  value={landmarkForm.longitude}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, longitude: e.target.value })}
                  className="px-3 py-1.5 rounded-[7px] bg-white border border-[#DCE4F0] text-[12px]"
                />
                <input
                  placeholder="Short description"
                  value={landmarkForm.description}
                  onChange={(e) => setLandmarkForm({ ...landmarkForm, description: e.target.value })}
                  className="col-span-2 px-3 py-1.5 rounded-[7px] bg-white border border-[#DCE4F0] text-[12px]"
                />
              </div>
              {landmarks.map((lm) => (
                <div key={lm.id} className="px-5 py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[13px] text-[#0B1B3A]">{lm.name}</div>
                    <div className="text-[11px] text-[#475B7A]">
                      {lm.category} · {lm.latitude}, {lm.longitude}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => api.deleteLandmark(lm.id).then(loadAll)}
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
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
          <div className="space-y-[7px]">
            <p className="font-bold text-[12px] text-[#0B2D6B]">ADMIN  /  CONFIRMATION</p>
            <h1 className="font-bold text-[40px] sm:text-[51px] leading-[1.1] tracking-[-1.53px] text-[#0B1B3A]">
              Publication complete
            </h1>
            <p className="text-[16px] text-[#475B7A]">
              Your updates have been saved to the RUNSA portal database.
            </p>
          </div>

          <div className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] sm:p-8 space-y-[15px]">
            <span className="inline-block bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
              ✓  PUBLISHED
            </span>

            <h2 className="font-bold text-[28px] text-[#0B1B3A]">{confirmMessage.title}</h2>

            <p className="text-[16px] text-[#475B7A]">{confirmMessage.detail}</p>

            <div className="flex flex-wrap gap-[10px] pt-1">
              <Link
                to="/memos"
                className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition"
              >
                View bulletin  ↗
              </Link>
              <Link
                to="/events"
                className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] text-[#0B2D6B] font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition"
              >
                View events  ↗
              </Link>
              <button
                type="button"
                onClick={() => onTabChange('overview')}
                className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] text-[#0B2D6B] font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition cursor-pointer"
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
