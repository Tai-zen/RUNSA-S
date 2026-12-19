import { useEffect, useState } from 'react';
import { ASSOCIATION_PROFILE } from '../data/associationProfile';
import { useTheme } from '../context/ThemeContext';
import { RunsaCrest3D } from './RunsaCrest3D';
import type { RunsaScenePoses } from '../lib/runsa3dShowcase.js';

const LETTERS = ['R', 'U', 'N', 'S', 'A'];

// Static straight-on centered pose for the exact same 3D badge used as the background
const INTRO_STATIC_POSES: RunsaScenePoses = {
  desktop: [
    { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, scale: 1.02, ringX: '0px', ringY: '0px', ringScale: 1, ringOpacity: 0 },
  ],
  mobile: [
    { x: 0, y: 0, z: 0, rotX: 0, rotY: 0, scale: 1.02, ringX: '0px', ringY: '0px', ringScale: 1, ringOpacity: 0 },
  ],
};

interface IntroSplashProps {
  onComplete?: () => void;
}

export function IntroSplash({ onComplete }: IntroSplashProps) {
  const { theme } = useTheme();
  const [phase, setPhase] = useState<'playing' | 'exiting' | 'done'>('playing');

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const exitDelay = prefersReduced ? 650 : 2550;
    const doneDelay = prefersReduced ? 950 : 3200;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const exitTimer = window.setTimeout(() => setPhase('exiting'), exitDelay);
    const doneTimer = window.setTimeout(() => {
      document.body.style.overflow = prevOverflow;
      setPhase('done');
      onComplete?.();
    }, doneDelay);

    let dismissTimer: number | undefined;

    const triggerDismiss = () => {
      setPhase('exiting');
      dismissTimer = window.setTimeout(() => {
        document.body.style.overflow = prevOverflow;
        setPhase('done');
        onComplete?.();
      }, 420);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerDismiss();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      if (dismissTimer) window.clearTimeout(dismissTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onComplete]);

  if (phase === 'done') return null;

  const handleDismiss = () => {
    if (phase === 'exiting') return;
    setPhase('exiting');
    window.setTimeout(() => {
      document.body.style.overflow = '';
      setPhase('done');
      onComplete?.();
    }, 420);
  };

  return (
    <div
      role="presentation"
      onClick={handleDismiss}
      className={`intro-splash ${phase === 'exiting' ? 'is-exiting' : ''}`}
      aria-label={`RUNSA — ${ASSOCIATION_PROFILE.motto}`}
    >
      {/* Center stacked composition: exact same 3D badge on top, RUNSA below, Motto beneath */}
      <div className="intro-splash-content">
        {/* Badge eases in straight from the front of the screen without moving around or glowing ring */}
        <div className="intro-badge-stage">
          <div className="intro-badge-wrap">
            <RunsaCrest3D
              scene={0}
              theme={theme}
              showHalo={false}
              enableParallax={false}
              enableBob={false}
              showOrbitBar={false}
              poses={INTRO_STATIC_POSES}
              className="w-full h-full relative pointer-events-none"
            />
          </div>
        </div>

        {/* Gradual RUNSA wordmark reveal below the badge */}
        <div className="intro-wordmark-wrap" aria-label="RUNSA">
          <div className="intro-wordmark font-serif-editorial">
            {LETTERS.map((letter, idx) => (
              <span
                key={letter}
                className="intro-letter"
                style={{ animationDelay: `${0.76 + idx * 0.11}s` }}
              >
                {letter}
              </span>
            ))}
          </div>

          {/* Delicate gold divider expanding from center */}
          <div className="intro-divider" aria-hidden="true" />

          {/* Motto gradual appearance */}
          <p className="intro-motto">
            {ASSOCIATION_PROFILE.motto}
          </p>
        </div>
      </div>
    </div>
  );
}
