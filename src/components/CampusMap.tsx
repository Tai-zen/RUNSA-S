import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation } from 'lucide-react';
import type { CampusLandmark } from '../types';

export const RUN_EDE_CENTER: [number, number] = [7.6799824, 4.4598165];

const CATEGORY_COLORS: Record<string, string> = {
  Governance: '#2563eb',
  Academic: '#3b82f6',
  'Welfare & Health': '#1d4ed8',
  Hostel: '#e3b83e',
  'Sports & Recreation': '#60a5fa',
  Landmark: '#e3b83e',
};

function createPinIcon(category: string, active: boolean) {
  const color = CATEGORY_COLORS[category] || '#2563eb';
  const size = active ? 38 : 30;
  return L.divIcon({
    className: 'runsa-custom-pin',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      background:${color};
      border:2.5px solid #ffffff;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 6px 16px rgba(0,0,0,0.55);
      display:flex;
      align-items:center;
      justify-content:center;
    "><div style="
      width:${Math.round(size * 0.34)}px;
      height:${Math.round(size * 0.34)}px;
      border-radius:9999px;
      background:#000000;
      transform:rotate(45deg);
    "></div></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
  });
}

interface CampusMapProps {
  landmarks: CampusLandmark[];
  stacked?: boolean;
}

export function CampusMap({ landmarks, stacked = false }: CampusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(landmarks.map((l) => l.category)));
    return ['All', ...cats];
  }, [landmarks]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return landmarks;
    return landmarks.filter((l) => l.category === selectedCategory);
  }, [landmarks, selectedCategory]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: RUN_EDE_CENTER,
      zoom: stacked ? 15 : 16,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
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

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();

    filtered.forEach((lm) => {
      const marker = L.marker([lm.latitude, lm.longitude], {
        icon: createPinIcon(lm.category, lm.id === selectedId),
      }).addTo(map);

      marker.bindPopup(`
        <div style="min-width:200px;font-family:'Inter',sans-serif;">
          <div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.16em;color:#3b82f6;margin-bottom:4px;">
            ${lm.category}
          </div>
          <div style="font-family:'Cinzel',Georgia,serif;font-size:17px;font-weight:600;color:#ffffff;margin-bottom:4px;">
            ${lm.name}
          </div>
          <div style="font-size:12px;color:#8c8c94;line-height:1.45;margin-bottom:6px;">
            ${lm.description}
          </div>
          ${
            lm.hours
              ? `<div style="font-size:11px;font-weight:500;color:#e3b83e;">Hours: ${lm.hours}</div>`
              : ''
          }
        </div>
      `);

      marker.on('click', () => {
        setSelectedId(lm.id);
      });

      markersRef.current.set(lm.id, marker);
    });
  }, [filtered, selectedId]);

  const focusLandmark = (lm: CampusLandmark) => {
    setSelectedId(lm.id);
    const map = mapRef.current;
    if (map) {
      map.flyTo([lm.latitude, lm.longitude], 17, { duration: 0.65 });
      const marker = markersRef.current.get(lm.id);
      if (marker) marker.openPopup();
    }
  };

  const recenter = () => {
    setSelectedId(null);
    mapRef.current?.flyTo(RUN_EDE_CENTER, stacked ? 15 : 16, { duration: 0.65 });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-[10px] uppercase tracking-[0.14em] whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#2563eb] text-white'
                  : 'bg-white/[0.06] text-[#8c8c94] hover:bg-white/[0.12] hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={recenter}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[10px] uppercase tracking-[0.14em] text-white transition-colors cursor-pointer"
        >
          <Navigation className="w-3 h-3 text-[#3b82f6]" />
          Recenter
        </button>
      </div>

      <div className={stacked ? 'space-y-4' : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'}>
        <div className={stacked ? 'obsidian-surface rounded-2xl overflow-hidden' : 'lg:col-span-8 obsidian-surface rounded-2xl overflow-hidden'}>
          <div className={`relative w-full ${stacked ? 'h-[280px]' : 'h-[440px] sm:h-[480px]'}`}>
            <div ref={containerRef} className="w-full h-full" />
            <div className="pointer-events-none absolute top-3 right-3 z-[400] rounded-xl bg-black/85 text-[#e3b83e] px-3 py-1.5 text-[10px] uppercase tracking-[0.18em]">
              Redeemer&apos;s University · Ede
            </div>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 bg-white/[0.02] text-[10.5px] text-[#8c8c94]">
            <span>Akoda Road, Ede South · 7.67998° N, 4.45982° E</span>
            <a
              href="https://www.openstreetmap.org/?mlat=7.6799824&mlon=4.4598165#map=16/7.6799824/4.4598165"
              target="_blank"
              rel="noreferrer"
              className="text-[#3b82f6] hover:text-white transition-colors"
            >
              OpenStreetMap ↗
            </a>
          </div>
        </div>

        <div className={stacked ? 'space-y-3' : 'lg:col-span-4 space-y-4'}>
          <div className="obsidian-surface rounded-2xl overflow-hidden">
            <div className="px-4 py-3 bg-white/[0.03] text-[10px] uppercase tracking-[0.2em] text-[#3b82f6]">
              Campus Landmarks ({filtered.length})
            </div>
            <div className="max-h-[240px] overflow-y-auto editorial-scroll p-2 space-y-1">
              {filtered.map((lm) => {
                const active = lm.id === selectedId;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => focusLandmark(lm)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer hover:bg-white/[0.05] ${
                      active ? 'bg-blue-950/50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`font-serif-editorial text-lg ${active ? 'text-[#3b82f6]' : 'text-white'}`}>
                        {lm.name}
                      </span>
                      <span className="text-[9.5px] uppercase tracking-[0.16em] text-[#e3b83e] shrink-0">
                        {lm.category}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8c8c94] font-light mt-0.5 flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 text-[#3b82f6] shrink-0" />
                      <span>
                        {lm.latitude.toFixed(4)}, {lm.longitude.toFixed(4)}
                        {lm.hours ? ` · ${lm.hours}` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
