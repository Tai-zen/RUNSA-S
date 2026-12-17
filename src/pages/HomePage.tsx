import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { RunsaLightingMode } from '../lib/runsa3dShowcase';
import type { AssociationInfo, EventItem, GalleryItem, MemoItem } from '../types';

interface HomePageProps {
  onSceneChange: (idx: number) => void;
  isOrbitMode: boolean;
  onOrbitChange: (orbit: boolean) => void;
  lighting: RunsaLightingMode;
  onLightingChange: (mode: RunsaLightingMode) => void;
}

export function HomePage({
  onSceneChange,
  isOrbitMode,
  onOrbitChange,
  lighting,
  onLightingChange,
}: HomePageProps) {
  const [assoc, setAssoc] = useState<AssociationInfo | null>(null);
  const [memos, setMemos] = useState<MemoItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  useEffect(() => {
    Promise.all([api.getAssociation(), api.getMemos(), api.getEvents(), api.getGallery()])
      .then(([assocRes, memoRes, eventRes, galleryRes]) => {
        setAssoc(assocRes);
        setMemos(memoRes.slice(0, 3));
        setEvents(eventRes.slice(0, 3));
        setGallery(galleryRes.slice(0, 3));
      })
      .catch(console.error);
  }, []);

  // Scroll-driven pose transitions on the fixed background 3D crest (`showcase.setScene`)
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isOrbitMode) return;
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry) {
          const idx = Number((bestEntry.target as HTMLElement).dataset.scene);
          if (!Number.isNaN(idx)) {
            onSceneChange(idx);
          }
        }
      },
      {
        threshold: [0.25, 0.5, 0.75],
        rootMargin: '-12% 0px -18% 0px',
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, [isOrbitMode, onSceneChange]);

  const resourceCards = [
    {
      index: '01',
      title: 'Leadership',
      desc: 'Meet the current executives and explore past tenures.',
      to: '/executives',
    },
    {
      index: '02',
      title: 'Programmes',
      desc: 'Explore undergraduate, part time and postgraduate study.',
      to: '/programmes',
    },
    {
      index: '03',
      title: 'Memos & flyers',
      desc: 'Read notices and find flyers in the campus bulletin.',
      to: '/memos',
    },
    {
      index: '04',
      title: 'Campus map',
      desc: 'Find Redeemer’s University in Ede, Osun State.',
      to: '/map',
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] pb-24 space-y-24">
      {/* Opening Section over fixed 3D background (no boxed Hero section) */}
      <section
        id="section-0"
        data-scene="3"
        className="flex flex-col justify-start pt-6 pb-8"
      >
        <div className="w-full lg:w-[50%] space-y-6">
          <div className="space-y-4">
            <p className="text-[10.5px] uppercase tracking-[0.24em] text-[#e3b83e]">
              {assoc?.university_name || "Redeemer's University, Ede"} · Est.{' '}
              {assoc?.established_year || '2008'}
            </p>

            <h1 className="font-serif-editorial text-[21px] sm:text-[30px] lg:text-[28px] xl:text-[34px] leading-[1.18] tracking-[0.02em] text-white">
              Your Voice,
              <br />
              Welfare &amp; Campus Community at
              <br />
              Redeemer’s University
            </h1>

            <p className="text-[15px] sm:text-[16px] leading-[1.65] text-white/75 max-w-[520px] font-light">
              {assoc?.hero_subheadline ||
                'Meet the students who represent you, keep up with campus life, and raise the issues that matter.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/executives"
              className="rounded-xl bg-[#e3b83e] hover:bg-[#edd16f] text-[#05070c] font-semibold text-[13px] px-5 py-3 transition"
            >
              Meet the executives ↗
            </Link>
            <Link
              to="/events"
              className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white font-semibold text-[13px] px-5 py-3 transition"
            >
              Browse events
            </Link>
            <Link
              to="/complaints"
              className="rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white text-[13px] font-medium px-4 py-3 transition"
            >
              Raise a concern
            </Link>
          </div>

          {/* 3D Background Scene Controls */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onOrbitChange(!isOrbitMode)}
              className="rounded-xl bg-[#090b12]/80 hover:bg-[#131929] text-white text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition cursor-pointer"
            >
              Orbit / Inspect 3D Crest
            </button>
            <button
              type="button"
              onClick={() => onLightingChange(lighting === 'studio' ? 'full' : 'studio')}
              className="rounded-xl bg-[#090b12]/80 hover:bg-[#131929] text-white/85 hover:text-white text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition cursor-pointer"
            >
              Lighting: {lighting === 'studio' ? 'Studio' : 'Full'}
            </button>
          </div>
        </div>
      </section>

      {/* Explore Student Life positioned on the left beside right-profile 3D Crest */}
      <section id="section-1" data-scene="1" className="scroll-mt-24 pt-6">
        <div className="w-full lg:w-[56%] space-y-5">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#3b82f6] mb-2">
              Student Services
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl text-white">
              Explore student life
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {resourceCards.map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="text-left rounded-2xl bg-[#090b12]/80 hover:bg-[#0e121e]/90 p-6 flex flex-col gap-3 transition-colors card-lift"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold tracking-[0.18em] text-[#3b82f6]">
                    {card.index}
                  </span>
                  <span className="text-[18px] text-[#e3b83e]">↗</span>
                </div>
                <h3 className="font-serif-editorial text-2xl text-white">{card.title}</h3>
                <p className="text-[13px] leading-[1.55] text-[#8c8c94] font-light">{card.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Updates & Upcoming Events */}
      <section id="section-2" data-scene="2" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latest Updates */}
        <div className="rounded-2xl bg-[#090b12]/82 p-6 sm:p-7 flex flex-col gap-5 shadow-lg shadow-black/25">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#3b82f6] mb-1">
                Secretariat Feed
              </p>
              <h2 className="font-serif-editorial text-3xl text-white">Latest updates</h2>
            </div>
            <Link
              to="/memos"
              className="rounded-xl bg-white/[0.07] hover:bg-white/[0.14] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-white transition shrink-0"
            >
              View bulletin
            </Link>
          </div>

          <div className="space-y-1.5">
            {memos.map((memo) => {
              const isFlyer =
                memo.category.toLowerCase().includes('flyer') || memo.file_type === 'image';
              return (
                <Link
                  key={memo.id}
                  to={`/memos/${memo.id}`}
                  className="flex items-center gap-3.5 px-3 py-3 rounded-xl hover:bg-white/[0.04] transition group"
                >
                  <span
                    className={`rounded-lg text-[10px] uppercase tracking-[0.16em] font-semibold px-2.5 py-1 shrink-0 ${
                      isFlyer
                        ? 'text-[#e3b83e] bg-[#e3b83e]/12'
                        : 'text-[#3b82f6] bg-[#3b82f6]/12'
                    }`}
                  >
                    {isFlyer ? 'Flyer' : 'Memo'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium text-white group-hover:text-[#3b82f6] truncate transition">
                      {memo.title}
                    </div>
                    <div className="text-[12px] text-[#8c8c94] truncate mt-0.5">
                      {memo.category} · {memo.issued_by}
                    </div>
                  </div>
                  <span className="text-[#3b82f6] group-hover:translate-x-1 transition-transform">↗</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="rounded-2xl bg-[#090b12]/82 p-6 sm:p-7 flex flex-col gap-5 shadow-lg shadow-black/25">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#e3b83e] mb-1">
                Campus Calendar
              </p>
              <h2 className="font-serif-editorial text-3xl text-white">Upcoming events</h2>
            </div>
            <Link
              to="/events"
              className="rounded-xl bg-white/[0.07] hover:bg-white/[0.14] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-white transition shrink-0"
            >
              All events
            </Link>
          </div>

          <div className="space-y-1.5">
            {events.map((ev) => {
              const dt = new Date(`${ev.event_date}T00:00:00`);
              const day = String(dt.getDate()).padStart(2, '0');
              const month = dt.toLocaleString('en-US', { month: 'short' }).toUpperCase();
              return (
                <Link
                  key={ev.id}
                  to={`/events/${ev.id}`}
                  className="flex items-center gap-4 px-3 py-3 rounded-xl hover:bg-white/[0.04] transition group"
                >
                  <div className="w-12 py-1.5 rounded-xl bg-white/[0.05] flex flex-col items-center justify-center shrink-0">
                    <span className="font-serif-editorial text-xl leading-none text-white">
                      {day}
                    </span>
                    <span className="text-[9.5px] tracking-[0.16em] text-[#e3b83e] mt-1">
                      {month}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium text-white group-hover:text-[#e3b83e] truncate transition">
                      {ev.title}
                    </div>
                    <div className="text-[12px] text-[#8c8c94] truncate mt-0.5">
                      {ev.start_time} · {ev.venue}
                    </div>
                  </div>
                  <span className="text-[#e3b83e] group-hover:translate-x-1 transition-transform">↗</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Campus Gallery Highlights */}
      <section id="section-gallery" data-scene="2" className="scroll-mt-24">
        <div className="rounded-2xl bg-[#090b12]/82 p-6 sm:p-7 space-y-5 shadow-lg shadow-black/25">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#e3b83e] mb-1">
                Media Archive
              </p>
              <h2 className="font-serif-editorial text-3xl text-white">Campus gallery</h2>
            </div>
            <Link
              to="/gallery"
              className="rounded-xl bg-white/[0.07] hover:bg-white/[0.14] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-white transition shrink-0"
            >
              View gallery ↗
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {gallery.map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="group rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] overflow-hidden flex flex-col card-lift transition-colors"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0c111e]">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#090b12]/80 backdrop-blur-md text-[10px] uppercase tracking-[0.16em] text-[#e3b83e]">
                    {item.category}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <h3 className="font-serif-editorial text-xl text-white group-hover:text-[#3b82f6] transition-colors truncate">
                    {item.title}
                  </h3>
                  <p className="text-[12px] text-[#8c8c94] truncate">
                    {item.photographer || 'RUNSA Media'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* About the Association & Welfare Desk */}
      <section id="section-3" data-scene="0" className="scroll-mt-24">
        <div className="rounded-2xl bg-[#090b12]/84 p-7 sm:p-10 space-y-8 shadow-lg shadow-black/25">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-[780px]">
              <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#3b82f6]">
                {assoc?.motto || 'Running with the Vision'} · {assoc?.current_session || '2025/2026 Academic Session'}
              </p>
              <h2 className="font-serif-editorial text-4xl text-white">About the association</h2>
              <p className="text-[14.5px] leading-[1.7] text-white/75 font-light">
                {assoc?.about_summary ||
                  "RUNSA represents students at Redeemer's University, Ede. It brings student concerns to the university and helps students stay informed and involved in campus life."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/about"
                className="rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white text-[12px] uppercase tracking-[0.14em] px-5 py-3 transition"
              >
                Association profile
              </Link>
              <Link
                to="/complaints"
                className="rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-5 py-3 transition"
              >
                Raise a concern ↗
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#e3b83e] mb-2">
                Our Mission
              </h3>
              <p className="text-[13.5px] leading-[1.65] text-[#8c8c94] font-light">
                {assoc?.mission ||
                  'To champion student welfare, academic excellence, ethical leadership, and spiritual growth across every college and residence hall at Redeemer’s University.'}
              </p>
            </div>
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#3b82f6] mb-2">
                Our Vision
              </h3>
              <p className="text-[13.5px] leading-[1.65] text-[#8c8c94] font-light">
                {assoc?.vision ||
                  'A united, transparent, and service driven student body known for character, innovation, and compassionate impact in Nigeria and beyond.'}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
