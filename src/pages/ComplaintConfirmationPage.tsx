import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api';
import type { Complaint } from '../types';

export function ComplaintConfirmationPage() {
  const { code } = useParams();
  const location = useLocation();
  const stateTicket = (location.state as { ticket?: Complaint } | null)?.ticket;
  const [ticket, setTicket] = useState<Partial<Complaint> | null>(stateTicket || null);

  useEffect(() => {
    if (!ticket && code) {
      api.trackComplaint(code).then(setTicket).catch(console.error);
    }
  }, [ticket, code]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="space-y-2">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#e3b83e]">
          Student Support · Confirmation
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-white">
          Complaint submitted
        </h1>
        <p className="text-[15px] text-white/75 font-light">
          Your welfare report has been logged with the RUNSA Secretariat.
        </p>
      </div>

      <div className="rounded-2xl bg-[#090b12]/84 p-7 sm:p-9 space-y-4 shadow-lg shadow-black/25">
        <span className="inline-block rounded-lg bg-emerald-500/15 text-emerald-400 px-3 py-1 text-[10.5px] uppercase tracking-[0.16em]">
          ✓ Submitted to Welfare Desk
        </span>

        <h2 className="font-serif-editorial text-3xl text-white">
          {ticket?.subject || 'Campus Welfare Report'}
        </h2>

        <p className="font-mono text-[15px] text-[#e3b83e]">
          Reference: {ticket?.tracking_code || code}
        </p>

        <p className="text-[14.5px] leading-relaxed text-[#8c8c94] max-w-3xl font-light">
          The RUNSA Welfare Directorate will review your submission and post updates to this
          reference code. Keep your reference code handy to track resolution progress.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/"
            className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-5 py-3 transition"
          >
            Return to student hub
          </Link>
          <Link
            to="/complaints"
            className="rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white text-[12px] uppercase tracking-[0.14em] px-5 py-3 transition"
          >
            Back to complaint form
          </Link>
        </div>
      </div>
    </div>
  );
}
