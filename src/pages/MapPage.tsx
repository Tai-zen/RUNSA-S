import { useEffect, useState } from 'react';
import { api } from '../api';
import type { CampusLandmark } from '../types';
import { CampusMap } from '../components/CampusMap';

export function MapPage() {
  const [landmarks, setLandmarks] = useState<CampusLandmark[]>([]);

  useEffect(() => {
    api.getLandmarks().then(setLandmarks).catch(console.error);
  }, []);

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="space-y-2">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#e3b83e]">
          Campus · Ede, Osun State
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-white">
          Find our campus
        </h1>
        <p className="text-[15px] text-white/75 font-light">
          Explore Redeemer’s University, Ede on OpenStreetMap and inspect key campus landmarks.
        </p>
      </div>

      <CampusMap landmarks={landmarks} />
    </div>
  );
}
