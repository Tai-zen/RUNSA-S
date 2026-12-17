import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileUp, Search } from 'lucide-react';
import { api } from '../api';
import type { Complaint } from '../types';

const COMPLAINT_CATEGORIES = [
  'Campus facilities',
  'Hostel & Accommodation',
  'Academic & Exams',
  'Welfare & Cafeteria',
  'Campus Security',
  'ICT & Student Portal',
  'Transport & Shuttle',
  'Health & Clinic',
];

const STATUS_STYLE: Record<string, string> = {
  Pending: 'bg-[#e3b83e]/15 text-[#e3b83e]',
  'In Review': 'bg-[#3b82f6]/15 text-[#3b82f6]',
  Resolved: 'bg-emerald-500/15 text-emerald-400',
  Closed: 'bg-white/10 text-white/75',
};

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-white/[0.06] focus:bg-white/[0.09] text-[13.5px] text-white outline-none';
const selectCls =
  'w-full px-3.5 py-2.5 rounded-xl bg-[#0c0f18] text-[13.5px] text-white outline-none';

export function ComplaintsPage() {
  const navigate = useNavigate();

  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [studentEmail, setStudentEmail] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [matricNumber, setMatricNumber] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Tracker
  const [trackCode, setTrackCode] = useState('');
  const [tracked, setTracked] = useState<Partial<Complaint> | null>(null);
  const [trackError, setTrackError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('category', category);
      fd.append('priority', priority);
      fd.append('location', location);
      fd.append('subject', subject);
      fd.append('description', description);
      fd.append('is_anonymous', isAnonymous ? '1' : '0');
      if (!isAnonymous) {
        fd.append('student_name', studentName);
        fd.append('matric_number', matricNumber);
        fd.append('student_email', studentEmail);
      }
      if (attachment) fd.append('attachment', attachment);

      const created = await api.submitComplaint(fd);
      navigate(`/complaints/submitted/${created.tracking_code}`, { state: { ticket: created } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (codeOverride?: string) => {
    const code = (codeOverride ?? trackCode).trim();
    if (!code) return;
    setTrackCode(code);
    setTrackError('');
    setTracked(null);
    try {
      const res = await api.trackComplaint(code);
      setTracked(res);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Ticket not found');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="space-y-2 max-w-3xl">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#e3b83e]">
          Student Support · Complaints
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-white">
          Make a complaint
        </h1>
        <p className="text-[15px] text-white/75 font-light">
          Tell the student association about an issue you’re experiencing on campus.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 rounded-2xl bg-[#090b12]/84 p-6 sm:p-7 space-y-4 shadow-lg shadow-black/25"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif-editorial text-3xl text-white">Complaint details</h2>
            <span className="rounded-lg bg-[#3b82f6]/12 px-3 py-1 text-[10.5px] uppercase tracking-[0.16em] text-[#3b82f6]">
              RUNSA Welfare Desk
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-950/50 text-rose-300 text-[13px]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
                Category *
              </label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectCls}>
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
                Email for follow up (optional)
              </label>
              <input
                type="email"
                disabled={isAnonymous}
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="student@run.edu.ng"
                className={`${inputCls} disabled:opacity-40`}
              />
            </div>
          </div>

          {!isAnonymous && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
                  Your name (optional)
                </label>
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Full name"
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
                  Matric number (optional)
                </label>
                <input
                  value={matricNumber}
                  onChange={(e) => setMatricNumber(e.target.value)}
                  placeholder="RUN/..."
                  className={inputCls}
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
                  Urgency
                </label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className={selectCls}>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
                Subject *
              </label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Study room lighting"
                className={inputCls}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
                Location on campus
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Tekena Tamuno Library, Hostel Block B"
                className={inputCls}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10.5px] uppercase tracking-[0.16em] text-[#8c8c94]">
              Describe what happened *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened, where it happened, and when..."
              className={inputCls}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-[13px] text-white/80 cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="accent-[#3b82f6]"
              />
              Submit anonymously
            </label>

            <label className="inline-flex items-center gap-2 text-[13px] text-[#3b82f6] cursor-pointer hover:text-white transition-colors">
              <FileUp className="w-4 h-4" />
              <span>{attachment ? attachment.name : 'Attach photo / PDF (optional)'}</span>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf"
                onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white font-semibold text-[12px] uppercase tracking-[0.16em] px-5 py-3 transition disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit complaint →'}
            </button>
          </div>

          <p className="text-[12px] text-[#8c8c94]">
            Your report is stored securely and receives a unique RUNSA tracking code for follow up.
          </p>
        </form>

        {/* Right Guidance & Live Ticket Tracker */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-[#090b12]/84 p-6 space-y-3 shadow-lg shadow-black/25">
            <h2 className="font-serif-editorial text-2xl text-white">Before you submit</h2>
            <p className="text-[13.5px] leading-relaxed text-[#8c8c94] font-light">
              Include what happened, where it happened, and when. Avoid sharing passwords or other sensitive information.
            </p>
            <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#e3b83e] pt-1">
              For urgent safety concerns
            </h3>
            <p className="text-[13.5px] leading-relaxed text-[#8c8c94] font-light">
              Contact Redeemer’s University Campus Security or the University Health Centre directly. This form is reviewed by the RUNSA Welfare Desk.
            </p>
          </div>

          <div className="rounded-2xl bg-[#090b12]/84 p-6 space-y-3 shadow-lg shadow-black/25">
            <h3 className="font-serif-editorial text-2xl text-white">Track an existing ticket</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTrack();
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8c8c94] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="RUNSA261089"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/[0.06] focus:bg-white/[0.09] text-[13px] text-white font-mono uppercase outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[12px] uppercase tracking-[0.12em] font-semibold cursor-pointer"
              >
                Track
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 text-[11px] text-[#8c8c94]">
              <span>Examples:</span>
              {['RUNSA261042', 'RUNSA261089', 'RUNSA261104'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleTrack(c)}
                  className="px-2.5 py-0.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[#3b82f6] font-mono cursor-pointer transition"
                >
                  {c}
                </button>
              ))}
            </div>

            {trackError && <p className="text-[12px] text-rose-400">{trackError}</p>}

            {tracked && (
              <div className="p-4 rounded-xl bg-white/[0.04] space-y-2 animate-fade-in">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] text-[#e3b83e]">
                    {tracked.tracking_code}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-[10px] uppercase tracking-[0.14em] ${
                      STATUS_STYLE[tracked.status || 'Pending'] || ''
                    }`}
                  >
                    {tracked.status}
                  </span>
                </div>
                <div className="text-[13.5px] font-medium text-white">{tracked.subject}</div>
                {tracked.admin_response && (
                  <p className="text-[12px] text-[#8c8c94] rounded-xl bg-black/50 p-3">
                    {tracked.admin_response}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
