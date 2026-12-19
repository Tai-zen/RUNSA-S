import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Mail, X } from 'lucide-react';
import type { Executive } from '../types';

interface ExecutiveCarousel3DProps {
  executives: Executive[];
}

const CARD_PALETTES = [
  {
    bg: 'linear-gradient(155deg, #0f52ba 0%, #072b66 52%, #03163b 100%)',
    glow: 'rgba(227, 184, 62, 0.24)',
  },
  {
    bg: 'linear-gradient(155deg, #0b4197 0%, #03163b 55%, #0b0e14 100%)',
    glow: 'rgba(95, 165, 255, 0.24)',
  },
  {
    bg: 'linear-gradient(155deg, #125cc8 0%, #0b4197 52%, #03163b 100%)',
    glow: 'rgba(246, 185, 34, 0.20)',
  },
  {
    bg: 'linear-gradient(155deg, #072b66 0%, #0c48a5 52%, #03163b 100%)',
    glow: 'rgba(130, 185, 255, 0.24)',
  },
];

function getInitials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ExecutiveCarousel3D({ executives }: ExecutiveCarousel3DProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDraggingUI, setIsDraggingUI] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [brokenImages, setBrokenImages] = useState<Set<number>>(() => new Set());

  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<number, HTMLElement>>(new Map());

  const currentPosRef = useRef(0);
  const targetPosRef = useRef(0);
  const velocityRef = useRef(0);
  const isDraggingRef = useRef(false);
  const pointerMovedRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragLastXRef = useRef(0);
  const dragStartPosRef = useRef(0);
  const dragLastTimeRef = useRef(0);
  const activeIndexRef = useRef(0);
  const wheelSnapTimerRef = useRef<number | null>(null);

  // Reset to start smoothly whenever the filtered executive list changes
  useEffect(() => {
    currentPosRef.current = 0;
    targetPosRef.current = 0;
    velocityRef.current = 0;
    activeIndexRef.current = 0;
    setActiveIndex(0);
  }, [executives]);

  const goToIndex = useCallback(
    (idx: number) => {
      const max = Math.max(0, executives.length - 1);
      const clamped = Math.max(0, Math.min(max, idx));
      targetPosRef.current = clamped;
    },
    [executives.length]
  );

  // Continuous 3D curved fan transform physics
  const apply3DTransforms = useCallback(() => {
    const vw = window.innerWidth;
    const spreadFactor = vw < 520 ? 152 : vw < 840 ? 194 : 240;
    const cur = currentPosRef.current;

    cardRefs.current.forEach((card, idx) => {
      const d = idx - cur;
      const absD = Math.abs(d);

      if (absD > 4.2) {
        card.style.opacity = '0';
        card.style.pointerEvents = 'none';
        return;
      }

      const sign = d < 0 ? -1 : 1;
      const x = sign * (Math.pow(absD, 0.86) * spreadFactor);
      const z = absD < 0.01 ? 42 : 42 - absD * 165 - Math.pow(absD, 1.3) * 34;
      const rotateY = Math.max(-48, Math.min(48, -d * 28));
      const scale = Math.max(0.68, 1 - absD * 0.105);
      const opacity =
        absD > 3.0 ? Math.max(0, 1 - (absD - 3.0) / 0.9) : Math.max(0.34, 1 - absD * 0.22);
      const blur = absD < 0.25 ? 0 : Math.min(2.8, (absD - 0.25) * 0.8);
      const saturate = absD < 0.25 ? 1 : Math.max(0.5, 1 - (absD - 0.25) * 0.2);
      const brightness = absD < 0.25 ? 1 : Math.max(0.65, 1 - (absD - 0.25) * 0.12);
      const zIndex = Math.round(100 - absD * 15);

      card.style.transform = `translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(
        2
      )}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
      card.style.filter =
        absD < 0.25
          ? 'none'
          : `blur(${blur.toFixed(2)}px) saturate(${saturate.toFixed(2)}) brightness(${brightness.toFixed(2)})`;
      card.style.zIndex = String(zIndex);
      card.style.pointerEvents = 'auto';

      const isCenter = idx === activeIndexRef.current && absD < 0.42;
      card.classList.toggle('is-center', isCenter);
    });
  }, []);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      if (!isDraggingRef.current) {
        const force = (targetPosRef.current - currentPosRef.current) * 0.11;
        velocityRef.current = (velocityRef.current + force) * 0.72;
        currentPosRef.current += velocityRef.current;

        if (
          Math.abs(targetPosRef.current - currentPosRef.current) < 0.001 &&
          Math.abs(velocityRef.current) < 0.001
        ) {
          currentPosRef.current = targetPosRef.current;
          velocityRef.current = 0;
        }
      }

      const max = Math.max(0, executives.length - 1);
      const nearest = Math.max(0, Math.min(max, Math.round(currentPosRef.current)));
      if (nearest !== activeIndexRef.current) {
        activeIndexRef.current = nearest;
        setActiveIndex(nearest);
      }

      apply3DTransforms();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [apply3DTransforms, executives.length]);

  // Wheel / trackpad horizontal & vertical traversal within the 3D stage
  useEffect(() => {
    const viewport = stageRef.current;
    if (!viewport) return;

    const handleWheel = (e: WheelEvent) => {
      if (expandedId !== null || executives.length <= 1) return;
      e.preventDefault();

      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const max = executives.length - 1;
      targetPosRef.current = Math.max(0, Math.min(max, targetPosRef.current + delta * 0.0042));

      if (wheelSnapTimerRef.current) window.clearTimeout(wheelSnapTimerRef.current);
      wheelSnapTimerRef.current = window.setTimeout(() => {
        targetPosRef.current = Math.round(targetPosRef.current);
      }, 140);
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      viewport.removeEventListener('wheel', handleWheel);
      if (wheelSnapTimerRef.current) window.clearTimeout(wheelSnapTimerRef.current);
    };
  }, [executives.length, expandedId]);

  // Drag & touch inertia physics
  useEffect(() => {
    const onMove = (clientX: number) => {
      if (!isDraggingRef.current) return;
      const dx = clientX - dragStartXRef.current;
      if (Math.abs(dx) > 6) {
        pointerMovedRef.current = true;
      }

      const max = Math.max(0, executives.length - 1);
      const sensitivity = window.innerWidth < 600 ? 185 : 245;
      const nextPos = dragStartPosRef.current - dx / sensitivity;

      if (nextPos < 0) currentPosRef.current = nextPos * 0.25;
      else if (nextPos > max) currentPosRef.current = max + (nextPos - max) * 0.25;
      else currentPosRef.current = nextPos;

      const now = performance.now();
      const dt = Math.max(1, now - dragLastTimeRef.current);
      velocityRef.current = -(clientX - dragLastXRef.current) / (sensitivity * (dt / 16));
      dragLastXRef.current = clientX;
      dragLastTimeRef.current = now;
    };

    const onEnd = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDraggingUI(false);
      const max = Math.max(0, executives.length - 1);
      const momentumTarget = currentPosRef.current + velocityRef.current * 3.8;
      targetPosRef.current = Math.max(0, Math.min(max, Math.round(momentumTarget)));
    };

    const handleMouseMove = (e: MouseEvent) => onMove(e.clientX);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) onMove(e.touches[0].clientX);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', onEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', onEnd);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', onEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', onEnd);
    };
  }, [executives.length]);

  const startDrag = (clientX: number) => {
    isDraggingRef.current = true;
    pointerMovedRef.current = false;
    setIsDraggingUI(true);
    dragStartXRef.current = clientX;
    dragLastXRef.current = clientX;
    dragStartPosRef.current = currentPosRef.current;
    dragLastTimeRef.current = performance.now();
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExpandedId(null);
        return;
      }

      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (expandedId !== null) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToIndex(activeIndexRef.current - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToIndex(activeIndexRef.current + 1);
      } else if (e.key === 'Enter') {
        const current = executives[activeIndexRef.current];
        if (current) {
          e.preventDefault();
          setExpandedId(current.id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [executives, expandedId, goToIndex]);

  const expandedExec = useMemo(
    () => executives.find((e) => e.id === expandedId) || null,
    [executives, expandedId]
  );

  // Sliding dot window when more than 10 executives
  const dotWindow = useMemo(() => {
    const total = executives.length;
    if (total <= 10) return executives.map((_, i) => i);
    const radius = 3;
    let start = Math.max(0, activeIndex - radius);
    let end = start + 6;
    if (end >= total) {
      end = total - 1;
      start = Math.max(0, end - 6);
    }
    const list: number[] = [];
    for (let i = start; i <= end; i += 1) list.push(i);
    return list;
  }, [executives, activeIndex]);

  const renderCardFallback = (exec: Executive, idx: number, large = false) => {
    const palette = CARD_PALETTES[idx % CARD_PALETTES.length];
    const initials = getInitials(exec.full_name);

    return (
      <div
        className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
        style={{ background: palette.bg }}
      >
        <div
          className="absolute rounded-full blur-[48px] opacity-80 pointer-events-none"
          style={{
            width: large ? 220 : 190,
            height: large ? 220 : 190,
            top: -32,
            right: -32,
            background: palette.glow,
          }}
        />
        <div className="relative w-28 h-28 rounded-3xl bg-[#e3b83e]/12 flex items-center justify-center -mt-14 shadow-lg shadow-black/30">
          <span className="font-serif-editorial text-4xl text-[#e3b83e] select-none">
            {initials}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5 select-none">
      {/* 3D Curved Fan Stage */}
      <div
        ref={stageRef}
        onMouseDown={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button') || target.closest('a')) return;
          startDrag(e.clientX);
        }}
        onTouchStart={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button') || target.closest('a')) return;
          if (e.touches[0]) startDrag(e.touches[0].clientX);
        }}
        className={`carousel3d-stage relative w-full py-6 sm:py-8 flex items-center justify-center overflow-hidden ${
          isDraggingUI ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="carousel3d-track flex items-center justify-center">
          {executives.map((exec, idx) => {
            // Windowed rendering: mount ±4 cards around the active card
            if (Math.abs(idx - activeIndex) > 4) {
              return null;
            }
            const isCenter = idx === activeIndex;
            const num = String(idx + 1).padStart(2, '0');
            const showPhoto = Boolean(exec.photo_url) && !brokenImages.has(exec.id);

            return (
              <article
                key={exec.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(idx, el);
                  else cardRefs.current.delete(idx);
                }}
                onMouseMove={(e) => {
                  if (!isCenter) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const gx = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                  const gy = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                  e.currentTarget.style.setProperty('--glare-x', `${gx}%`);
                  e.currentTarget.style.setProperty('--glare-y', `${gy}%`);
                }}
                onClick={() => {
                  if (pointerMovedRef.current) return;
                  if (idx !== activeIndex) {
                    goToIndex(idx);
                  } else {
                    setExpandedId(exec.id);
                  }
                }}
                className="carousel3d-card cursor-pointer"
              >
                {/* Portrait from DB or obsidian monogram placeholder */}
                <div className="absolute inset-0 w-full h-full overflow-hidden">
                  {showPhoto ? (
                    <img
                      src={exec.photo_url}
                      alt={exec.full_name}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => new Set(prev).add(exec.id))
                      }
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    renderCardFallback(exec, idx)
                  )}
                </div>

                {/* Scrim & specular highlight */}
                <div className="carousel3d-scrim absolute inset-0 pointer-events-none z-[2]" />
                <div
                  className={`carousel3d-specular absolute inset-0 pointer-events-none z-[12] transition-opacity duration-300 ${
                    isCenter ? 'opacity-70' : 'opacity-0'
                  }`}
                />

                {/* Top Controls on Active Center Card */}
                <div
                  className={`absolute top-4 left-4 right-4 flex items-center justify-between z-[15] pointer-events-none transition-opacity duration-200 ${
                    isCenter ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  <span className="px-2.5 py-1 rounded-full bg-[#03163b]/75 backdrop-blur-md text-[10.5px] font-semibold tracking-[0.16em] text-[#82b9ff] tabular-nums">
                    {num} / {String(executives.length).padStart(2, '0')}
                  </span>
                </div>

                {/* Active Center Card Info Overlay */}
                <div
                  className={`carousel3d-lower-blur absolute inset-x-0 bottom-0 px-5 pt-7 pb-5 z-10 transition-opacity duration-200 ${
                    isCenter ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[10.5px] uppercase tracking-[0.18em] text-[#e3b83e] font-semibold truncate">
                      {exec.position}
                    </span>
                    <span className="text-[10.5px] uppercase tracking-[0.14em] text-white/60 shrink-0">
                      {exec.session_year}
                    </span>
                  </div>

                  <h2 className="font-serif-editorial text-2xl text-white leading-tight truncate mb-1">
                    {exec.full_name}
                  </h2>

                  <div className="text-[12px] text-[#9ec5f8] truncate mb-2">
                    {exec.department} · {exec.faculty}
                  </div>

                  {exec.bio && (
                    <p className="text-[12.5px] leading-[1.55] text-[#f8fafc]/80 line-clamp-2 font-light mb-2.5">
                      {exec.bio}
                    </p>
                  )}

                  {exec.email && (
                    <div className="flex items-center gap-1.5 text-[11.5px] text-[#9ec5f8]">
                      <Mail className="w-3.5 h-3.5 text-[#5fa5ff] shrink-0" />
                      <a
                        href={`mailto:${exec.email}`}
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-white transition-colors truncate"
                      >
                        {exec.email}
                      </a>
                    </div>
                  )}
                </div>

                {/* Flanking Side Card Minimal Caption */}
                <div
                  className={`absolute inset-x-4 bottom-4 z-10 pointer-events-none transition-opacity duration-200 ${
                    isCenter ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-[0.16em] text-[#e3b83e] truncate">
                    {exec.position}
                  </div>
                  <div className="font-serif-editorial text-lg text-white truncate mt-0.5">
                    {exec.full_name}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Minimal Navigation & Pagination Dots matching RUNSA styling */}
      {executives.length > 1 && (
        <div className="flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => goToIndex(activeIndex - 1)}
              disabled={activeIndex <= 0}
              aria-label="Previous executive"
              className="w-9 h-9 rounded-full bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-secondary)] hover:bg-[var(--accent-deep)] hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shadow-[var(--shadow-card)]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-[var(--surface-card-strong)] border border-[var(--hairline)] shadow-[var(--shadow-card)]">
              {dotWindow.map((idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to executive ${idx + 1}`}
                    onClick={() => goToIndex(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'w-5 bg-[var(--gold)]'
                        : 'w-1.5 bg-[#03163b]/20 dark:bg-[#f8fafc]/30 hover:bg-[#03163b]/45 dark:hover:bg-[#f8fafc]/60'
                    }`}
                  />
                );
              })}
              {executives.length > 10 && (
                <span className="text-[11px] text-[var(--text-muted)] tabular-nums ml-1.5">
                  {activeIndex + 1} / {executives.length}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => goToIndex(activeIndex + 1)}
              disabled={activeIndex >= executives.length - 1}
              aria-label="Next executive"
              className="w-9 h-9 rounded-full bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--text-secondary)] hover:bg-[var(--accent-deep)] hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center justify-center transition-colors cursor-pointer shadow-[var(--shadow-card)]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11.5px] text-[var(--text-muted)]">
            Drag, scroll, use arrow keys, or click the active card to view profile
          </p>
        </div>
      )}

      {/* Expanded Executive Detail Modal */}
      {expandedExec && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpandedId(null);
          }}
          className="fixed inset-0 z-50 bg-black/40 dark:bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div className="w-full max-w-[740px] max-h-[90vh] overflow-y-auto editorial-scroll rounded-3xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--hairline)]">
              <span className="text-[10.5px] uppercase tracking-[0.2em] text-[var(--gold)] font-medium">
                Executive Profile · {expandedExec.session_year}
              </span>
              <button
                type="button"
                onClick={() => setExpandedId(null)}
                aria-label="Close profile"
                className="w-8 h-8 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
              <div className="relative rounded-2xl overflow-hidden aspect-[3/4] max-w-[240px] mx-auto w-full bg-[#03163b]">
                {expandedExec.photo_url && !brokenImages.has(expandedExec.id) ? (
                  <img
                    src={expandedExec.photo_url}
                    alt={expandedExec.full_name}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => new Set(prev).add(expandedExec.id))
                    }
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  renderCardFallback(expandedExec, activeIndex, true)
                )}
              </div>

              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="text-[11px] uppercase tracking-[0.18em] text-[var(--gold)] font-semibold">
                    {expandedExec.position}
                  </div>
                  <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)] leading-tight">
                    {expandedExec.full_name}
                  </h2>
                  <div className="text-[13px] text-[var(--text-muted)]">
                    {expandedExec.department} · {expandedExec.faculty}
                    {expandedExec.level ? ` · ${expandedExec.level}` : ''}
                  </div>

                  {expandedExec.bio && (
                    <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)] font-light pt-2">
                      {expandedExec.bio}
                    </p>
                  )}

                  {expandedExec.manifesto_quote && (
                    <blockquote className="rounded-2xl bg-[var(--surface-subtle)] border border-[var(--hairline)] px-4 py-3 text-[13px] italic text-[var(--text-secondary)]">
                      “{expandedExec.manifesto_quote}”
                    </blockquote>
                  )}

                  {expandedExec.email && (
                    <div className="pt-1">
                      <a
                        href={`mailto:${expandedExec.email}`}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
                        <span>{expandedExec.email}</span>
                      </a>
                    </div>
                  )}
                </div>

                {executives.length > 1 && (
                  <div className="pt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = executives.findIndex((e) => e.id === expandedExec.id);
                        if (idx >= 0) {
                          const prevIdx = (idx - 1 + executives.length) % executives.length;
                          goToIndex(prevIdx);
                          setExpandedId(executives[prevIdx].id);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] text-[12px] text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const idx = executives.findIndex((e) => e.id === expandedExec.id);
                        if (idx >= 0) {
                          const nextIdx = (idx + 1) % executives.length;
                          goToIndex(nextIdx);
                          setExpandedId(executives[nextIdx].id);
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-[12px] text-white transition-colors cursor-pointer"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
