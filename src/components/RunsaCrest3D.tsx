import { useEffect, useRef } from 'react';
import {
  mountRunsa3DShowcase,
  type RunsaLightingMode,
  type RunsaPose,
  type RunsaScenePoses,
  type RunsaShowcaseController,
} from '../lib/runsa3dShowcase.js';

export interface RunsaCrest3DProps {
  /** Choreography pose index (0..3) synced to `showcase.setScene(scene)` */
  scene?: number;
  /** Museum studio lighting preset synced to `showcase.setLighting(lighting)` */
  lighting?: RunsaLightingMode;
  /** Enables interactive 360° drag/zoom orbit inspection via `showcase.setOrbitMode(orbit)` */
  orbit?: boolean;
  /** Optional custom pose override synced to `showcase.setPose(customPose)` */
  customPose?: RunsaPose;
  /** Render the glowing white halo ring behind the crest */
  showHalo?: boolean;
  /** Subtle desktop pointer parallax when not in orbit mode */
  enableParallax?: boolean;
  /** Gentle idle floating bob animation */
  enableBob?: boolean;
  /** Custom desktop/mobile pose bank override */
  poses?: RunsaScenePoses;
  /** Mount container sizing classes (must produce non-zero width & height) */
  className?: string;
  /** Show floating Orbit controls bar ("Lighting: Studio / Full" & "Exit Orbit") when orbit is active */
  showOrbitBar?: boolean;
  /** Active color theme ('light' | 'dark') */
  theme?: 'light' | 'dark';
  /** Callback when user clicks "Exit Orbit" or presses Escape */
  onOrbitChange?: (enabled: boolean) => void;
  /** Callback when user toggles lighting in the floating Orbit bar */
  onLightingChange?: (mode: RunsaLightingMode) => void;
}

export function RunsaCrest3D({
  scene = 0,
  lighting = 'studio',
  theme = 'light',
  orbit = false,
  customPose,
  showHalo = true,
  enableParallax = true,
  enableBob = true,
  poses,
  className = 'fixed top-20 inset-x-0 bottom-0 z-0',
  showOrbitBar = true,
  onOrbitChange,
  onLightingChange,
}: RunsaCrest3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<RunsaShowcaseController | null>(null);

  // Mount client-side only & clean up thoroughly on unmount (React Strict Mode safe)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const controller = mountRunsa3DShowcase(el, {
      initialScene: scene,
      initialLighting: lighting,
      initialTheme: theme,
      initialOrbit: orbit,
      showHalo,
      enableParallax,
      enableBob,
      poses,
    });
    showcaseRef.current = controller;

    if (customPose) {
      controller.setPose(customPose);
    }

    return () => {
      showcaseRef.current = null;
      controller.destroy();
    };
    // Mount options that build the DOM/WebGL scene once; live state props sync below without re-init.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHalo, enableParallax, enableBob, poses]);

  // Sync pose index (when not overridden by customPose) without re-initializing WebGL
  useEffect(() => {
    if (customPose) return;
    showcaseRef.current?.setScene(scene);
  }, [scene, customPose]);

  // Sync optional custom pose object
  useEffect(() => {
    if (!customPose) return;
    showcaseRef.current?.setPose(customPose);
  }, [customPose]);

  // Sync lighting mode
  useEffect(() => {
    showcaseRef.current?.setLighting(lighting);
  }, [lighting]);

  // Sync theme lighting
  useEffect(() => {
    showcaseRef.current?.setTheme?.(theme);
  }, [theme]);

  // Sync interactive orbit mode + notify ResizeObserver when container dimensions change
  useEffect(() => {
    showcaseRef.current?.setOrbitMode(orbit);
    const frame = requestAnimationFrame(() => {
      showcaseRef.current?.resize();
    });
    return () => cancelAnimationFrame(frame);
  }, [orbit]);

  // Close orbit mode on Escape
  useEffect(() => {
    if (!orbit || !onOrbitChange) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onOrbitChange(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [orbit, onOrbitChange]);

  const nextLighting: RunsaLightingMode = lighting === 'studio' ? 'full' : 'studio';

  return (
    <>
      <div
        ref={containerRef}
        className={`${className} ${orbit ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!orbit}
      />

      {orbit && showOrbitBar && (
        <div
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 rounded-2xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] px-3 py-2 shadow-2xl"
          role="toolbar"
          aria-label="3D Crest Orbit Controls"
        >
          <span className="hidden sm:inline text-[12px] text-[var(--text-muted)] px-2 select-none">
            Drag to rotate · Scroll to zoom
          </span>
          {onLightingChange && (
            <button
              type="button"
              onClick={() => onLightingChange(nextLighting)}
              className="px-3 py-1.5 rounded-[8px] bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] text-[var(--text-primary)] text-[13px] font-medium transition cursor-pointer whitespace-nowrap"
            >
              Lighting: {lighting === 'studio' ? 'Studio' : 'Full'}
            </button>
          )}
          {onOrbitChange && (
            <button
              type="button"
              onClick={() => onOrbitChange(false)}
              className="px-3 py-1.5 rounded-[8px] bg-[#e3b83e] hover:bg-[#f7dc7e] text-[#03163b] text-[13px] font-semibold transition cursor-pointer whitespace-nowrap"
            >
              Exit Orbit
            </button>
          )}
        </div>
      )}
    </>
  );
}
