import { CampusMap } from '../components/CampusMap';

export function MapPage() {
  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="space-y-2">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
          Campus · Ede, Osun State
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
          Find our campus
        </h1>
        <p className="text-[15px] text-[var(--text-secondary)] font-light">
          Explore Redeemer’s University, Ede directly on OpenStreetMap with its built-in campus landmarks and pins.
        </p>
      </div>

      <CampusMap />
    </div>
  );
}
