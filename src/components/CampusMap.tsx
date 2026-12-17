import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Navigation } from 'lucide-react';
import type { CampusLandmark } from '../types';

export const RUN_EDE_CENTER: [number, number] = [7.6799824, 4.4598165];

const CATEGORY_COLORS: Record<string, string> = {
  Governance: '#0B2D6B',
  Academic: '#163F87',
  'Welfare & Health': '#1E40AF',
  Hostel: '#B88918',
  'Sports & Recreation': '#1D4ED8',
  Landmark: '#D4AF37',
};

function createPinIcon(category: string, active: boolean) {
  const color = CATEGORY_COLORS[category] || '#0B2D6B';
  const size = active ? 38 : 30;
  return L.divIcon({
    className: 'runsa-custom-pin',
    html: `<div style="
      width:${size}px;
      height:${size}px;
      background:${color};
      border:3px solid #ffffff;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 6px 16px rgba(7,31,74,0.35);
      display:flex;
      align-items:center;
      justify-content:center;
    "><div style="
      width:${Math.round(size * 0.34)}px;
      height:${Math.round(size * 0.34)}px;
      border-radius:9999px;
      background:#D4AF37;
      transform:rotate(45deg);
    "></div></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
  });
}

interface CampusMapProps {
  landmarks: CampusLandmark[];
  compact?: boolean;
}

export function CampusMap({ landmarks, compact = false }: CampusMapProps) {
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
      zoom: compact ? 15 : 16,
      scrollWheelZoom: !compact,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [compact]);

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
        <div style="min-width:210px;font-family:'Inter',sans-serif;">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#0B2D6B;margin-bottom:4px;">
            ${lm.category}
          </div>
          <div style="font-size:14px;font-weight:700;color:#0B1B3A;margin-bottom:4px;">
            ${lm.name}
          </div>
          <div style="font-size:12px;color:#475B7A;line-height:1.45;margin-bottom:6px;">
            ${lm.description}
          </div>
          ${
            lm.hours
              ? `<div style="font-size:11px;font-weight:600;color:#B88918;">Hours: ${lm.hours}</div>`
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
    mapRef.current?.flyTo(RUN_EDE_CENTER, compact ? 15 : 16, { duration: 0.65 });
  };

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-[9px] text-[12px] font-semibold whitespace-nowrap transition cursor-pointer border ${
                  selectedCategory === cat
                    ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                    : 'bg-white text-[#475B7A] border-[#DCE4F0] hover:bg-[#E8EFFA]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={recenter}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12px] font-semibold bg-white border border-[#DCE4F0] text-[#0B2D6B] hover:bg-[#E8EFFA] transition cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            Recenter Campus
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: OpenStreetMap Canvas (matches Figma 860px map preview card) */}
        <div className="lg:col-span-8 bg-white rounded-[16px] border border-[#DCE4F0] overflow-hidden shadow-2xs">
          <div className="relative h-[440px] sm:h-[475px] w-full">
            <div ref={containerRef} className="w-full h-full" />
            <div className="pointer-events-none absolute top-3 right-3 z-[400] bg-[#0B2D6B]/95 text-white px-3 py-1.5 rounded-[10px] text-[12px] font-bold shadow-md flex items-center gap-2 border border-[#D4AF37]/50">
              <span className="w-2 h-2 rounded-full bg-[#E8C44C]" />
              Redeemer’s University, Ede
            </div>
          </div>
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="block bg-white px-[14px] py-[10px] border-t border-[#DCE4F0] text-[12px] font-medium text-[#475B7A] hover:text-[#0B2D6B]"
          >
            Map data © OpenStreetMap contributors
          </a>
        </div>

        {/* Right: Visit Campus Card + Landmarks Quick-Jump (matches Figma 416px right panel) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#DCE4F0] rounded-[14px] p-[20px] space-y-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0B2D6B]">
              VISIT CAMPUS
            </div>
            <h2 className="text-[25px] font-bold text-[#0B1B3A] leading-tight">
              Redeemer’s University
            </h2>
            <div className="text-[15px] text-[#475B7A] leading-relaxed">
              <p>Akoda Road, Ede South</p>
              <p>Osun State, Nigeria</p>
            </div>
            <p className="text-[13px] font-medium text-[#475B7A]">7.67998° N, 4.45982° E</p>
            <a
              href="https://www.openstreetmap.org/?mlat=7.6799824&mlon=4.4598165#map=16/7.6799824/4.4598165"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center px-4 py-[11px] rounded-[9px] bg-[#0B2D6B] hover:bg-[#163F87] text-white text-[14px] font-semibold transition"
            >
              Open in OpenStreetMap ↗
            </a>
          </div>

          {!compact && (
            <div className="bg-white border border-[#DCE4F0] rounded-[14px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#DCE4F0] bg-[#F5F7FB] text-[12px] font-bold text-[#0B2D6B] uppercase tracking-wider">
                Campus Landmarks ({filtered.length})
              </div>
              <div className="max-h-[275px] overflow-y-auto divide-y divide-[#DCE4F0]">
                {filtered.map((lm) => {
                  const active = lm.id === selectedId;
                  return (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => focusLandmark(lm)}
                      className={`w-full text-left px-4 py-3 transition cursor-pointer hover:bg-[#F5F7FB] ${
                        active ? 'bg-[#E8EFFA] border-l-4 border-l-[#0B2D6B]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[13px] text-[#0B1B3A]">{lm.name}</span>
                        <span className="text-[10px] font-bold text-[#0B2D6B] bg-[#E8EFFA] px-2 py-0.5 rounded-full shrink-0">
                          {lm.category}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#475B7A] mt-1 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-[#D4AF37]" />
                        {lm.latitude.toFixed(4)}, {lm.longitude.toFixed(4)}
                        {lm.hours ? ` • ${lm.hours}` : ''}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
