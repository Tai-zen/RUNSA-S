import { useEffect, useState } from 'react';
import { Award, Building2, Clock, Compass, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ASSOCIATION_PROFILE } from '../data/associationProfile';

export function AboutPage() {
  const [contact, setContact] = useState({
    secretariat_address: ASSOCIATION_PROFILE.secretariat_address,
    contact_email: ASSOCIATION_PROFILE.contact_email,
    contact_phone: ASSOCIATION_PROFILE.contact_phone,
    office_hours: ASSOCIATION_PROFILE.office_hours,
  });

  useEffect(() => {
    let active = true;
    api
      .getAssociation()
      .then((res) => {
        if (!active || !res) return;
        setContact({
          secretariat_address: res.secretariat_address || ASSOCIATION_PROFILE.secretariat_address,
          contact_email: res.contact_email || ASSOCIATION_PROFILE.contact_email,
          contact_phone: res.contact_phone || ASSOCIATION_PROFILE.contact_phone,
          office_hours: res.office_hours || ASSOCIATION_PROFILE.office_hours,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const info = { ...ASSOCIATION_PROFILE, ...contact };

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-10 animate-fade-in">
      {/* Header */}
      <div className="space-y-3 max-w-3xl">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
          Student Association · About RUNSA
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
          {info.name}
        </h1>
        <p className="text-[15.5px] leading-[1.65] text-[var(--text-secondary)] font-light">
          {info.about_summary}
        </p>
      </div>

      {/* Summary Banner */}
      <div className="obsidian-surface p-7 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <p className="text-[10.5px] uppercase tracking-[0.2em] text-[var(--accent)]">
            Est. {info.established_year} · {info.current_session}
          </p>
          <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
            &ldquo;{info.motto}&rdquo;
          </h2>
          <p className="text-[13.5px] text-[var(--text-muted)]">{info.university_name}</p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/executives"
            className="rounded-xl px-5 py-2.5 bg-[#e3b83e] hover:bg-[#f7dc7e] text-[#03163b] font-semibold text-[13px] transition shadow-sm"
          >
            Meet the executives ↗
          </Link>
          <Link
            to="/complaints"
            className="rounded-xl px-5 py-2.5 bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white font-semibold text-[13px] transition shadow-sm"
          >
            Welfare desk
          </Link>
        </div>
      </div>

      {/* Mission, Vision, Identity */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="obsidian-surface p-6 space-y-3">
          <Compass className="w-5 h-5 text-[var(--accent)]" />
          <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Our Mission</h2>
          <p className="text-[13.5px] text-[var(--text-muted)] leading-relaxed font-light">{info.mission}</p>
        </div>

        <div className="obsidian-surface p-6 space-y-3">
          <Award className="w-5 h-5 text-[var(--gold)]" />
          <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Our Vision</h2>
          <p className="text-[13.5px] text-[var(--text-muted)] leading-relaxed font-light">{info.vision}</p>
        </div>

        <div className="obsidian-surface p-6 space-y-3">
          <Shield className="w-5 h-5 text-[var(--accent)]" />
          <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Core Identity</h2>
          <p className="text-[13.5px] text-[var(--text-muted)] leading-relaxed font-light">
            Grounded in Redeemer’s University’s Christian values, RUNSA promotes academic
            excellence, integrity, and servant leadership across all faculties and halls.
          </p>
        </div>
      </div>

      {/* History & Governance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 obsidian-surface p-6 space-y-5">
          <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Heritage &amp; Secretariat</h2>
          <p className="text-[13.5px] text-[var(--text-muted)] leading-relaxed whitespace-pre-line font-light">
            {info.history}
          </p>

          <div className="pt-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] p-4 space-y-3 text-[13px] text-[var(--text-secondary)]">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
              <span>{info.secretariat_address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span>{info.contact_email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span>{info.contact_phone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span>{info.office_hours}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[var(--gold)]" />
            <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Governance Structure</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {info.governance_structure.map((organ, idx) => (
              <div
                key={idx}
                className="obsidian-surface p-5 space-y-2 card-lift"
              >
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                  0{idx + 1}
                </span>
                <h3 className="font-serif-editorial text-xl text-[var(--text-primary)]">{organ.title}</h3>
                <p className="text-[13px] text-[var(--text-muted)] leading-relaxed font-light">
                  {organ.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
