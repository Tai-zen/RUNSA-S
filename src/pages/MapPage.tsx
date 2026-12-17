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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[44px] space-y-[20px] animate-page-enter">
      <div className="space-y-[8px]">
        <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] tracking-wide">
          CAMPUS  /  EDE, OSUN STATE
        </p>
        <h1 className="font-bold text-[40px] sm:text-[54px] leading-[1.1] tracking-[-1.62px] text-[#0B1B3A]">
          Find our campus
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A]">
          Explore Redeemer’s University, Ede on OpenStreetMap and inspect key campus landmarks.
        </p>
      </div>

      <CampusMap landmarks={landmarks} />
    </div>
  );
}
