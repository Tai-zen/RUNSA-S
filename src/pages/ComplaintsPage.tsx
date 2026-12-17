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
  Pending: 'bg-[#FBF3D5] text-[#8F6B0B]',
  'In Review': 'bg-[#E8EFFA] text-[#0B2D6B]',
  Resolved: 'bg-white text-[#0B2D6B] border border-[#DCE4F0]',
  Closed: 'bg-slate-100 text-slate-700',
};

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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[40px] space-y-[22px] animate-page-enter">
      {/* Header */}
      <div className="space-y-[7px]">
        <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] tracking-wide">
          STUDENT SUPPORT  /  COMPLAINTS
        </p>
        <h1 className="font-bold text-[40px] sm:text-[51px] leading-[1.1] tracking-[-1.53px] text-[#0B1B3A]">
          Make a complaint
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A]">
          Tell the student association about an issue you’re experiencing on campus.
        </p>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px] items-start">
        {/* Left Form Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-[15px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold text-[23px] leading-[33px] text-[#0B1B3A]">
              Complaint details
            </h2>
            <span className="bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
              RUNSA WELFARE DESK
            </span>
          </div>

          {error && (
            <div className="p-3 rounded-[9px] bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-medium">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <div className="space-y-[6px]">
              <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px] text-[#0B1B3A]"
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-[6px]">
              <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                Email for follow-up (optional)
              </label>
              <input
                type="email"
                disabled={isAnonymous}
                value={studentEmail}
                onChange={(e) => setStudentEmail(e.target.value)}
                placeholder="student@run.edu.ng"
                className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px] text-[#0B1B3A] disabled:opacity-50"
              />
            </div>
          </div>

          {!isAnonymous && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px]">
              <div className="space-y-[6px]">
                <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                  Your name (optional)
                </label>
                <input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-[13px] py-[10px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="space-y-[6px]">
                <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                  Matric number (optional)
                </label>
                <input
                  value={matricNumber}
                  onChange={(e) => setMatricNumber(e.target.value)}
                  placeholder="RUN/..."
                  className="w-full px-[13px] py-[10px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                />
              </div>
              <div className="space-y-[6px]">
                <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                  Urgency
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-[13px] py-[10px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-[12px]">
            <div className="space-y-[6px]">
              <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                Subject *
              </label>
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Study room lighting"
                className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
              />
            </div>

            <div className="space-y-[6px]">
              <label className="block font-semibold text-[13px] text-[#0B1B3A]">
                Location on campus
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Tekena Tamuno Library, Hostel Block B"
                className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
              />
            </div>
          </div>

          <div className="space-y-[6px]">
            <label className="block font-semibold text-[13px] text-[#0B1B3A]">
              Describe what happened *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened, where it happened, and when..."
              className="w-full px-[13px] py-[11px] rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[14px]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-[13px] font-medium text-[#475B7A] cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="accent-[#0B2D6B]"
              />
              Submit anonymously
            </label>

            <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0B2D6B] cursor-pointer hover:underline">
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
              className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit complaint  →'}
            </button>
          </div>

          <p className="text-[12px] font-medium text-[#475B7A]">
            Your report is stored securely and receives a unique RUNSA tracking code for follow-up.
          </p>
        </form>

        {/* Right Guidance & Live Ticket Tracker */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] space-y-[14px]">
            <h2 className="font-bold text-[20px] leading-[28px] text-[#0B1B3A]">
              Before you submit
            </h2>
            <p className="text-[14px] leading-[20px] text-[#475B7A]">
              Include what happened, where it happened, and when. Avoid sharing passwords or other sensitive information.
            </p>
            <h3 className="font-bold text-[14px] text-[#0B1B3A]">For urgent safety concerns</h3>
            <p className="text-[14px] leading-[20px] text-[#475B7A]">
              Contact Redeemer’s University Campus Security or the University Health Centre directly. This form is reviewed by the RUNSA Welfare Desk.
            </p>
          </div>

          <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-3">
            <h3 className="font-bold text-[17px] text-[#0B1B3A]">Track an existing ticket</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleTrack();
              }}
              className="flex gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#475B7A] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={trackCode}
                  onChange={(e) => setTrackCode(e.target.value)}
                  placeholder="RUNSA-26-1089"
                  className="w-full pl-9 pr-3 py-2 rounded-[8px] bg-[#F5F7FB] border border-[#DCE4F0] text-[13px] font-mono uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-[8px] bg-[#0B2D6B] text-white text-[13px] font-semibold cursor-pointer"
              >
                Track
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 text-[11px] text-[#475B7A]">
              <span>Examples:</span>
              {['RUNSA-26-1042', 'RUNSA-26-1089', 'RUNSA-26-1104'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleTrack(c)}
                  className="px-2 py-0.5 rounded bg-[#E8EFFA] text-[#0B2D6B] font-mono font-semibold cursor-pointer"
                >
                  {c}
                </button>
              ))}
            </div>

            {trackError && <p className="text-[12px] text-rose-700 font-medium">{trackError}</p>}

            {tracked && (
              <div className="p-3.5 rounded-[10px] bg-[#F5F7FB] border border-[#DCE4F0] space-y-2 animate-fade-in">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-[12px] text-[#0B2D6B]">
                    {tracked.tracking_code}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      STATUS_STYLE[tracked.status || 'Pending'] || ''
                    }`}
                  >
                    {tracked.status}
                  </span>
                </div>
                <div className="font-semibold text-[13px] text-[#0B1B3A]">{tracked.subject}</div>
                {tracked.admin_response && (
                  <p className="text-[12px] text-[#475B7A] bg-white p-2.5 rounded-[8px] border border-[#DCE4F0]">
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
