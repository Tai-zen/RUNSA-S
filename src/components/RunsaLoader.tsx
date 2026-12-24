interface RunsaCrestSpinnerProps {
  size?: number;
  className?: string;
}

/**
 * Compact inline RUNSA shield-and-torch spinner for buttons and inline states.
 */
export function RunsaCrestSpinner({ size = 18, className = '' }: RunsaCrestSpinnerProps) {
  return (
    <span
      className={`runsa-inline-spinner inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" className="w-full h-full overflow-visible">
        {/* Rotating gold/blue arc ring */}
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="2.2"
        />
        <path
          d="M18 2.5 A15.5 15.5 0 0 1 33.5 18"
          fill="none"
          stroke="#e3b83e"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="runsa-arc-spin"
        />
        {/* Mini shield crest silhouette */}
        <path
          d="M11 11.5 Q18 10.2 25 11.5 L25 20.5 Q24.6 25.2 18 28 Q11.4 25.2 11 20.5 Z"
          fill="#072b66"
          stroke="#e3b83e"
          strokeWidth="1.2"
        />
        {/* Animated torch flame */}
        <path
          d="M18 13.6 C19.9 15.6 20.2 17.6 18 19.2 C15.8 17.6 16.1 15.6 18 13.6 Z"
          fill="#f7dc7e"
          className="runsa-flame-pulse"
        />
        <rect x="17.1" y="19.3" width="1.8" height="4.8" rx="0.6" fill="#ffffff" />
      </svg>
    </span>
  );
}

interface RunsaLoadingOverlayProps {
  visible: boolean;
  label?: string;
  detail?: string;
  progress?: { current: number; total: number } | null;
}

/**
 * Full-screen frosted RUNSA upload overlay that shows animated brand feedback
 * and blocks duplicate clicks while saves/uploads are in progress.
 */
export function RunsaLoadingOverlay({
  visible,
  label = 'Saving to RUNSA Portal...',
  detail = 'Please wait while your changes are uploaded.',
  progress = null,
}: RunsaLoadingOverlayProps) {
  if (!visible) return null;

  const pct =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.current / progress.total) * 100))
      : null;

  return (
    <div
      role="status"
      aria-live="assertive"
      aria-busy="true"
      className="fixed inset-0 z-[120] bg-[#03163b]/55 dark:bg-[#020f29]/75 backdrop-blur-sm flex items-center justify-center p-6 cursor-wait select-none"
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl bg-[var(--surface-card-strong)] border border-[var(--hairline-strong)] shadow-2xl px-7 py-8 flex flex-col items-center text-center gap-5 animate-fade-in">
        {/* Animated RUNSA Crest & Halo Ring */}
        <div className="relative w-28 h-28 flex items-center justify-center">
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 w-full h-full runsa-halo-orbit"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="var(--hairline-strong)"
              strokeWidth="2.5"
            />
            <path
              d="M60 6 A54 54 0 0 1 114 60"
              fill="none"
              stroke="#e3b83e"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M60 114 A54 54 0 0 1 6 60"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeOpacity="0.85"
            />
          </svg>

          <svg
            viewBox="0 0 80 96"
            className="w-16 h-[76px] runsa-crest-float drop-shadow-[0_10px_22px_rgba(3,22,59,0.28)]"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="runsaLoaderGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f7dc7e" />
                <stop offset="50%" stopColor="#d4a02c" />
                <stop offset="100%" stopColor="#8c630c" />
              </linearGradient>
              <linearGradient id="runsaLoaderNavy" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#0f52ba" />
                <stop offset="55%" stopColor="#072b66" />
                <stop offset="100%" stopColor="#03163b" />
              </linearGradient>
            </defs>
            {/* Outer gold rim */}
            <path
              d="M6,8 Q40,3 74,8 L74,58 Q72,80 40,92 Q8,80 6,58 Z"
              fill="url(#runsaLoaderGold)"
            />
            {/* Crisp white inner trim */}
            <path
              d="M10.5,12.5 Q40,8.2 69.5,12.5 L69.5,57.5 Q67.6,76.5 40,87 Q12.4,76.5 10.5,57.5 Z"
              fill="#ffffff"
            />
            {/* Royal navy shield face */}
            <path
              d="M13,15 Q40,11 67,15 L67,56.8 Q65.2,74.2 40,84 Q14.8,74.2 13,56.8 Z"
              fill="url(#runsaLoaderNavy)"
            />
            {/* Torch flame (animated pulse) */}
            <path
              d="M40,24 C47,32 48,40 40,46 C32,40 33,32 40,24 Z"
              fill="#f7c948"
              className="runsa-flame-pulse"
            />
            <path
              d="M40,30 C43.6,34.8 44,39.4 40,43.2 C36,39.4 36.4,34.8 40,30 Z"
              fill="#fff7d6"
              className="runsa-flame-pulse"
            />
            {/* Torch handle */}
            <path d="M35.5,47 L44.5,47 L42,63 L38,63 Z" fill="#ffffff" />
            {/* Tiny crest stars */}
            <circle cx="24" cy="30" r="1.6" fill="#f7dc7e" opacity="0.9" />
            <circle cx="56" cy="30" r="1.6" fill="#f7dc7e" opacity="0.9" />
            <circle cx="24" cy="52" r="1.3" fill="#f7dc7e" opacity="0.7" />
            <circle cx="56" cy="52" r="1.3" fill="#f7dc7e" opacity="0.7" />
            {/* Wordmark ribbon */}
            <text
              x="40"
              y="74"
              textAnchor="middle"
              fill="#ffffff"
              fontFamily="Cinzel, Cormorant Garamond, Georgia, serif"
              fontSize="8.2"
              fontWeight="600"
              letterSpacing="1.6"
            >
              RUNSA
            </text>
          </svg>
        </div>

        <div className="space-y-1.5 w-full">
          <div className="text-[10px] uppercase tracking-[0.26em] text-[var(--gold)] font-medium">
            RUNSA Portal
          </div>
          <div className="font-serif-editorial text-2xl text-[var(--text-primary)] leading-tight">
            {label}
          </div>
          <p className="text-[12.5px] text-[var(--text-muted)] font-light leading-relaxed">
            {detail}
          </p>
        </div>

        {pct !== null && progress ? (
          <div className="w-full space-y-1.5">
            <div className="w-full h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--hairline)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent-deep)] via-[var(--accent)] to-[#e3b83e] transition-all duration-300"
                style={{ width: `${Math.max(8, pct)}%` }}
              />
            </div>
            <div className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
              Item {Math.min(progress.current, progress.total)} of {progress.total} · {pct}%
            </div>
          </div>
        ) : (
          <div className="w-full h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
            <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-[var(--accent-deep)] via-[var(--accent)] to-[#e3b83e] runsa-progress-indeterminate" />
          </div>
        )}
      </div>
    </div>
  );
}
