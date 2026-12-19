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
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
          Student Support · Confirmation
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
          Complaint submitted
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)] font-light">
          Your welfare report has been logged with the RUNSA Secretariat.
        </p>
      </div>

      <div className="obsidian-surface p-7 sm:p-9 space-y-4">
        <span className="inline-block rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 px-3 py-1 text-[10.5px] uppercase tracking-[0.16em] font-medium">
          ✓ Submitted to Welfare Desk
        </span>

        <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
          {ticket?.subject || 'Campus Welfare Report'}
        </h2>

        <p className="font-mono text-[15px] text-[var(--gold)] font-medium">
          Reference: {ticket?.tracking_code || code}
        </p>

        <p className="text-[14.5px] leading-relaxed text-[var(--text-muted)] max-w-3xl font-light">
          The RUNSA Welfare Directorate will review your submission and post updates to this
          reference code. Keep your reference code handy to track resolution progress.
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/"
            className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-5 py-3 transition shadow-sm"
          >
            Return to student hub
          </Link>
          <Link
            to="/complaints"
            className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[12px] uppercase tracking-[0.14em] px-5 py-3 transition"
          >
            Back to complaint form
          </Link>
        </div>
      </div>
    </div>
  );
}
