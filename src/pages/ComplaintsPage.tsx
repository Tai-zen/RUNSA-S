import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, FileText, Mail, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import { ASSOCIATION_PROFILE } from '../data/associationProfile';
import type { ComplaintFormConfig } from '../types';

export function ComplaintsPage() {
  const [config, setConfig] = useState<ComplaintFormConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [contact, setContact] = useState({
    contact_email: ASSOCIATION_PROFILE.contact_email,
    secretariat_address: ASSOCIATION_PROFILE.secretariat_address,
    office_hours: ASSOCIATION_PROFILE.office_hours,
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getComplaintFormUrl().catch(() => ({ url: '', embedUrl: '', configured: false })),
      api.getAssociation().catch(() => null),
    ])
      .then(([formRes, assocRes]) => {
        if (!active) return;
        setConfig(formRes);
        if (assocRes) {
          setContact({
            contact_email: assocRes.contact_email || ASSOCIATION_PROFILE.contact_email,
            secretariat_address: assocRes.secretariat_address || ASSOCIATION_PROFILE.secretariat_address,
            office_hours: assocRes.office_hours || ASSOCIATION_PROFILE.office_hours,
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-3xl">
          <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
            Student Support · Complaints
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
            Make a complaint
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] font-light">
            Submit campus welfare, hostel, academic, or facility concerns directly through the official RUNSA Google Form.
          </p>
        </div>

        {config?.configured && config.url && (
          <a
            href={config.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.16em] px-5 py-3 transition shadow-sm shrink-0"
          >
            <span>Open Google Form</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Google Form Area */}
        <div className="lg:col-span-8 obsidian-surface overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-[14px] text-[var(--text-muted)]">
              Loading complaint form...
            </div>
          ) : config?.configured && config.embedUrl ? (
            <div className="flex flex-col">
              <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-subtle)]">
                <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                  <FileText className="w-4 h-4 text-[var(--accent)]" />
                  Official RUNSA Welfare Form
                </span>
                <a
                  href={config.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
                >
                  Open in new tab
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                src={config.embedUrl}
                title="RUNSA Student Complaint Form"
                referrerPolicy="no-referrer"
                className="w-full min-h-[760px] bg-white border-0"
                loading="lazy"
              />
            </div>
          ) : config?.configured && config.url ? (
            <div className="p-8 sm:p-12 text-center space-y-5">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
                  Submit via Google Form
                </h2>
                <p className="text-[14px] text-[var(--text-secondary)] font-light leading-relaxed">
                  Click the button below to open the official RUNSA student complaint Google Form in a new tab and share your report directly with the Welfare Desk.
                </p>
              </div>
              <a
                href={config.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white font-semibold text-[12px] uppercase tracking-[0.16em] px-6 py-3.5 transition shadow-sm"
              >
                <span>Open complaint form</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          ) : (
            <div className="p-8 sm:p-12 text-center space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--gold-soft)] text-[var(--gold)] flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
                  Complaint form link coming soon
                </h2>
                <p className="text-[14px] text-[var(--text-secondary)] font-light leading-relaxed">
                  The RUNSA Welfare Desk is setting up the official Google Form link. In the meantime, you can reach the Secretariat directly by email or in person.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <a
                  href={`mailto:${contact.contact_email}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.16em] px-5 py-2.5 transition shadow-sm"
                >
                  <Mail className="w-4 h-4" />
                  <span>{contact.contact_email}</span>
                </a>
                <Link
                  to="/admin?tab=complaints"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition"
                >
                  Admin setup ↗
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right Guidance Panel */}
        <div className="lg:col-span-4 space-y-5">
          <div className="obsidian-surface p-6 space-y-3">
            <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Before you submit</h2>
            <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)] font-light">
              Include what happened, the campus location, and when it occurred so the Welfare Desk can act quickly. Avoid sharing passwords or other sensitive credentials.
            </p>
          </div>

          <div className="obsidian-surface p-6 space-y-3">
            <div className="flex items-center gap-2 text-[var(--gold)]">
              <ShieldAlert className="w-4 h-4" />
              <h3 className="text-[11px] uppercase tracking-[0.18em] font-medium">
                For urgent safety concerns
              </h3>
            </div>
            <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)] font-light">
              Contact Redeemer’s University Campus Security or the University Health Centre directly. Form submissions are reviewed by the RUNSA Welfare Desk.
            </p>
            <div className="pt-2 border-t border-[var(--hairline)] space-y-1 text-[12.5px] text-[var(--text-secondary)]">
              <div>{contact.secretariat_address}</div>
              <div className="text-[var(--text-muted)]">{contact.office_hours}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
