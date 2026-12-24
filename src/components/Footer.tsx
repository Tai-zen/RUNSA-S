import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api';
import { ASSOCIATION_PROFILE } from '../data/associationProfile';

const PORTAL_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/executives', label: 'Leadership' },
  { to: '/memos', label: 'Bulletin' },
  { to: '/events', label: 'Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/map', label: 'Campus map' },
];

const AFFAIRS_LINKS = [
  { to: '/about', label: 'About RUNSA' },
  { to: '/complaints', label: 'Welfare & Complaints' },
  { to: '/executives', label: 'Executive Council' },
  { to: '/admin', label: 'Admin Portal' },
];

export function Footer() {
  const location = useLocation();
  const isHome = location.pathname === '/';
  const currentYear = new Date().getFullYear();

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
  }, [location.pathname]);

  const phoneHref = contact.contact_phone.replace(/[^\d+]/g, '');

  return (
    <footer className="relative z-10 bg-[var(--surface-card-strong)] backdrop-blur-md border-t border-[var(--hairline)] text-[var(--text-primary)] mt-auto transition-colors duration-300">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pt-14 pb-8 space-y-12">
        {/* Main Multi-Column Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          {/* Column 1: Brand & Institutional Identity */}
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-1.5">
              <Link
                to="/"
                className="inline-block font-serif-editorial text-2xl tracking-[0.2em] text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                {ASSOCIATION_PROFILE.acronym}
              </Link>
              <p className="font-serif-editorial text-lg leading-snug text-[var(--text-primary)]">
                {ASSOCIATION_PROFILE.name}
              </p>
            </div>

            <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)] max-w-sm font-light">
              The official umbrella student body representing undergraduates of{' '}
              {ASSOCIATION_PROFILE.university_name}. Grounded in character, academic excellence,
              and servant leadership.
            </p>

            <div className="text-[12px] text-[var(--text-secondary)] flex flex-wrap items-center gap-x-2 gap-y-1 tabular-nums">
              <span>Est. {ASSOCIATION_PROFILE.established_year}</span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span>{ASSOCIATION_PROFILE.current_session}</span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--gold)]">{ASSOCIATION_PROFILE.motto}</span>
            </div>

            <div className="pt-1">
              <Link
                to="/about"
                className="inline-block text-[11px] uppercase tracking-[0.18em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                Mission &amp; Governance ↗
              </Link>
            </div>
          </div>

          {/* Column 2: Portal Navigation */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Explore
            </h2>
            <ul className="space-y-2.5 text-[13.5px]">
              {PORTAL_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Student Affairs & Governance */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Student Affairs
            </h2>
            <ul className="space-y-2.5 text-[13.5px]">
              {AFFAIRS_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Live Secretariat & Contact Details */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Secretariat &amp; Contact
            </h2>
            <dl className="divide-y divide-[var(--hairline)] border-t border-b border-[var(--hairline)] text-[13px]">
              <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                <dt className="sm:col-span-4 text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Address
                </dt>
                <dd className="sm:col-span-8 text-[var(--text-secondary)] leading-relaxed font-light">
                  {contact.secretariat_address}
                </dd>
              </div>
              <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                <dt className="sm:col-span-4 text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Email
                </dt>
                <dd className="sm:col-span-8">
                  <a
                    href={`mailto:${contact.contact_email}`}
                    className="text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors break-all"
                  >
                    {contact.contact_email}
                  </a>
                </dd>
              </div>
              <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                <dt className="sm:col-span-4 text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Phone
                </dt>
                <dd className="sm:col-span-8 tabular-nums">
                  <a
                    href={phoneHref ? `tel:${phoneHref}` : undefined}
                    className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                  >
                    {contact.contact_phone}
                  </a>
                </dd>
              </div>
              <div className="py-2.5 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3">
                <dt className="sm:col-span-4 text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Office hours
                </dt>
                <dd className="sm:col-span-8 text-[var(--text-secondary)] font-light">
                  {contact.office_hours}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Bottom Copyright & Navigation Bar */}
        <div className="pt-6 border-t border-[var(--hairline)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11.5px] text-[var(--text-muted)]">
          <p className="tabular-nums">
            &copy; {currentYear} {ASSOCIATION_PROFILE.name} · Ede, Osun State, Nigeria
          </p>

          <div className="flex flex-wrap items-center gap-6 shrink-0">
            {!isHome && (
              <Link
                to="/"
                className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
              >
                Return to Portal ↗
              </Link>
            )}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              Back to Top ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
