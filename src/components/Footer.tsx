import { Link, useLocation } from 'react-router-dom';

export function Footer() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <footer className="relative z-10 bg-[#05070c]/88 text-white mt-auto">
      <div className="max-w-[1440px] mx-auto px-6 md:px-10 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <p className="font-serif-editorial text-xl tracking-[0.06em] text-white">
            Redeemer&apos;s University Students&apos; Association
          </p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#8c8c94] mt-1">
            Ede, Osun State, Nigeria · Running with the Vision
          </p>
        </div>

        {isHome ? (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="text-[11px] uppercase tracking-[0.18em] text-[#3b82f6] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            Back to Top ↑
          </button>
        ) : (
          <Link
            to="/"
            className="text-[11px] uppercase tracking-[0.18em] text-[#3b82f6] hover:text-white transition-colors whitespace-nowrap"
          >
            Return to Portal ↗
          </Link>
        )}
      </div>
    </footer>
  );
}

