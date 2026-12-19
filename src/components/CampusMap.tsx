import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation } from 'lucide-react';
import type { CampusLandmark } from '../types';

export const RUN_EDE_CENTER: [number, number] = [7.6799824, 4.4598165];

interface CampusMapProps {
  landmarks?: CampusLandmark[];
  stacked?: boolean;
}

export function CampusMap({ stacked = false }: CampusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: RUN_EDE_CENTER,
      zoom: stacked ? 16 : 17,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    const timer = window.setTimeout(() => map.invalidateSize(), 350);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [stacked]);

  const recenter = () => {
    mapRef.current?.flyTo(RUN_EDE_CENTER, stacked ? 16 : 17, { duration: 0.65 });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <p className="text-[12.5px] text-[var(--text-muted)]">
          Showing native OpenStreetMap campus buildings, roads, and landmarks around Redeemer&apos;s University, Ede.
        </p>

        <button
          type="button"
          onClick={recenter}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[10px] uppercase tracking-[0.14em] text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Navigation className="w-3 h-3 text-[var(--accent)]" />
          Recenter
        </button>
      </div>

      <div className="obsidian-surface rounded-2xl overflow-hidden">
        <div className={`relative w-full ${stacked ? 'h-[320px]' : 'h-[480px] sm:h-[560px]'}`}>
          <div ref={containerRef} className="w-full h-full" />
          <div className="pointer-events-none absolute top-3 right-3 z-[400] rounded-xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[var(--gold)] px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] shadow-sm">
            Redeemer&apos;s University · Ede
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[var(--surface-subtle)] border-t border-[var(--hairline)] text-[10.5px] text-[var(--text-muted)]">
          <span>Akoda Road, Ede South · 7.67998° N, 4.45982° E</span>
          <a
            href="https://www.openstreetmap.org/?mlat=7.6799824&mlon=4.4598165#map=17/7.6799824/4.4598165"
            target="_blank"
            rel="noreferrer"
            className="text-[var(--accent)] hover:text-[var(--text-primary)] transition-colors"
          >
            OpenStreetMap ↗
          </a>
        </div>
      </div>
    </div>
  );
}
