import { Link, useLocation } from 'react-router-dom';

export function Footer() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <footer className="relative z-10 bg-[var(--surface-header)] border-t border-[var(--hairline)] text-[var(--text-primary)] mt-auto transition-colors duration-300">
      <div className="max-w-[1440px] mx-auto px-6 md:px-10 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="font-serif-editorial text-xl tracking-[0.06em] text-[var(--text-primary)]">
            Redeemer&apos;s University Students&apos; Association
          </p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--text-muted)] mt-1">
            Ede, Osun State, Nigeria · One Body, One Vision
          </p>
        </div>

        {isHome ? (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
          >
            Back to Top ↑
          </button>
        ) : (
          <Link
            to="/"
            className="text-[11px] uppercase tracking-[0.18em] text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
          >
            Return to Portal ↗
          </Link>
        )}
      </div>
    </footer>
  );
}
