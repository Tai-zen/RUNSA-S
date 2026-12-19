import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { ASSOCIATION_PROFILE } from '../data/associationProfile';
import type { EventItem, GalleryItem, MemoItem } from '../types';

interface HomePageProps {
  onSceneChange: (idx: number) => void;
}

export function HomePage({ onSceneChange }: HomePageProps) {
  const assoc = ASSOCIATION_PROFILE;
  const [memos, setMemos] = useState<MemoItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.getMemos(),
      api.getEvents(),
      api.getGallery(),
    ]).then(([memoRes, eventRes, galleryRes]) => {
      if (!active) return;
      if (memoRes.status === 'fulfilled') setMemos(memoRes.value.slice(0, 3));
      if (eventRes.status === 'fulfilled') setEvents(eventRes.value.slice(0, 3));
      if (galleryRes.status === 'fulfilled') setGallery(galleryRes.value.slice(0, 3));
    });
    return () => {
      active = false;
    };
  }, []);

  // Scroll-driven pose transitions on the fixed background 3D crest (`showcase.setScene`)
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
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
  }, [onSceneChange]);

  const resourceCards = [
    {
      index: '01',
      title: 'Leadership',
      desc: 'Meet the current executives and explore past tenures.',
      to: '/executives',
    },
    {
      index: '02',
      title: 'Gallery',
      desc: 'Browse photos from campus life, RUNSA Week, and events.',
      to: '/gallery',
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
        className="flex flex-col justify-start pt-0 md:pt-6 pb-8"
      >
        <div className="w-full md:w-[54%] lg:w-[50%] pt-[clamp(235px,calc((100svh-5rem)*0.43),370px)] md:pt-0 space-y-6">
          <div className="space-y-4">
            <p className="text-[10.5px] uppercase tracking-[0.24em] text-[var(--gold)]">
              {assoc?.university_name || "Redeemer's University, Ede"} · Est.{' '}
              {assoc?.established_year || '2008'}
            </p>

            <h1 className="font-serif-editorial text-[21px] sm:text-[30px] lg:text-[28px] xl:text-[34px] leading-[1.18] tracking-[0.02em] text-[var(--text-primary)]">
              Your Voice,
              <br />
              Welfare &amp; Campus Community at
              <br />
              Redeemer’s University
            </h1>

            <p className="text-[15px] sm:text-[16px] leading-[1.65] text-[var(--text-secondary)] max-w-[520px] font-light">
              {assoc?.hero_subheadline ||
                'Meet the students who represent you, keep up with campus life, and raise the issues that matter.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/executives"
              className="rounded-xl bg-[#e3b83e] hover:bg-[#f7dc7e] text-[#03163b] font-semibold text-[13px] px-5 py-3 transition shadow-sm"
            >
              Meet the executives ↗
            </Link>
            <Link
              to="/events"
              className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white font-semibold text-[13px] px-5 py-3 transition shadow-sm"
            >
              Browse events
            </Link>
            <Link
              to="/complaints"
              className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[13px] font-medium px-4 py-3 transition"
            >
              Raise a concern
            </Link>
          </div>
        </div>
      </section>

      {/* Explore Student Life positioned on the left beside right-profile 3D Crest */}
      <section id="section-1" data-scene="1" className="scroll-mt-24 pt-6">
        <div className="w-full lg:w-[56%] space-y-5">
          <div>
            <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--accent)] mb-2">
              Student Services
            </p>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl text-[var(--text-primary)]">
              Explore student life
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {resourceCards.map((card) => (
              <Link
                key={card.to}
                to={card.to}
                className="text-left obsidian-surface hover:bg-[var(--surface-card-strong)] p-6 flex flex-col gap-3 transition-colors card-lift"
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-[11px] font-semibold tracking-[0.18em] text-[var(--accent)]">
                    {card.index}
                  </span>
                  <span className="text-[18px] text-[var(--gold)]">↗</span>
                </div>
                <h3 className="font-serif-editorial text-2xl text-[var(--text-primary)]">{card.title}</h3>
                <p className="text-[13px] leading-[1.55] text-[var(--text-muted)] font-light">{card.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Updates & Upcoming Events */}
      <section id="section-2" data-scene="2" className="scroll-mt-24 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latest Updates */}
        <div className="obsidian-surface p-6 sm:p-7 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--accent)] mb-1">
                Secretariat Feed
              </p>
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Latest updates</h2>
            </div>
            <Link
              to="/memos"
              className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[var(--text-primary)] transition shrink-0"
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
                  className="flex items-center gap-3.5 px-3 py-3 rounded-xl hover:bg-[var(--surface-subtle)] transition group"
                >
                  <span
                    className={`rounded-lg text-[10px] uppercase tracking-[0.16em] font-semibold px-2.5 py-1 shrink-0 ${
                      isFlyer
                        ? 'text-[var(--gold)] bg-[var(--gold-soft)]'
                        : 'text-[var(--accent)] bg-[var(--accent-soft)]'
                    }`}
                  >
                    {isFlyer ? 'Flyer' : 'Memo'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate transition">
                      {memo.title}
                    </div>
                    <div className="text-[12px] text-[var(--text-muted)] truncate mt-0.5">
                      {memo.category} · {memo.issued_by}
                    </div>
                  </div>
                  <span className="text-[var(--accent)] group-hover:translate-x-1 transition-transform">↗</span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="obsidian-surface p-6 sm:p-7 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--gold)] mb-1">
                Campus Calendar
              </p>
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Upcoming events</h2>
            </div>
            <Link
              to="/events"
              className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[var(--text-primary)] transition shrink-0"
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
                  className="flex items-center gap-4 px-3 py-3 rounded-xl hover:bg-[var(--surface-subtle)] transition group"
                >
                  <div className="w-12 py-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] flex flex-col items-center justify-center shrink-0">
                    <span className="font-serif-editorial text-xl leading-none text-[var(--text-primary)]">
                      {day}
                    </span>
                    <span className="text-[9.5px] tracking-[0.16em] text-[var(--gold)] mt-1">
                      {month}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[15px] font-medium text-[var(--text-primary)] group-hover:text-[var(--gold)] truncate transition">
                      {ev.title}
                    </div>
                    <div className="text-[12px] text-[var(--text-muted)] truncate mt-0.5">
                      {ev.start_time} · {ev.venue}
                    </div>
                  </div>
                  <span className="text-[var(--gold)] group-hover:translate-x-1 transition-transform">↗</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Campus Gallery Highlights */}
      <section id="section-gallery" data-scene="2" className="scroll-mt-24">
        <div className="obsidian-surface p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--gold)] mb-1">
                Media Archive
              </p>
              <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">Campus gallery</h2>
            </div>
            <Link
              to="/gallery"
              className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[var(--text-primary)] transition shrink-0"
            >
              View gallery ↗
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {gallery.map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="group rounded-2xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] overflow-hidden flex flex-col card-lift transition-colors"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#03163b]">
                  <img
                    src={item.image_url}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-[#03163b]/85 backdrop-blur-md text-[10px] uppercase tracking-[0.16em] text-[#e3b83e]">
                    {item.category}
                  </span>
                </div>
                <div className="p-4 space-y-1">
                  <h3 className="font-serif-editorial text-xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                    {item.title}
                  </h3>
                  <p className="text-[12px] text-[var(--text-muted)] truncate">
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
        <div className="obsidian-surface p-7 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-[780px]">
              <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--accent)]">
                {assoc?.motto || 'One Body, One Vision'} · {assoc?.current_session || '2026/2027 Academic Session'}
              </p>
              <h2 className="font-serif-editorial text-4xl text-[var(--text-primary)]">About the association</h2>
              <p className="text-[14.5px] leading-[1.7] text-[var(--text-secondary)] font-light">
                {assoc?.about_summary ||
                  "RUNSA represents students at Redeemer's University, Ede. It brings student concerns to the university and helps students stay informed and involved in campus life."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/about"
                className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[12px] uppercase tracking-[0.14em] px-5 py-3 transition"
              >
                Association profile
              </Link>
              <Link
                to="/complaints"
                className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-5 py-3 transition"
              >
                Raise a concern ↗
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--hairline)]">
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.2em] text-[var(--gold)] mb-2">
                Our Mission
              </h3>
              <p className="text-[13.5px] leading-[1.65] text-[var(--text-muted)] font-light">
                {assoc?.mission ||
                  'To champion student welfare, academic excellence, ethical leadership, and spiritual growth across every college and residence hall at Redeemer’s University.'}
              </p>
            </div>
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.2em] text-[var(--accent)] mb-2">
                Our Vision
              </h3>
              <p className="text-[13.5px] leading-[1.65] text-[var(--text-muted)] font-light">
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
