import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../api';
import type { EventItem } from '../types';

interface EventsPageProps {
  isAdmin: boolean;
}

const CATEGORIES = ['All', 'RUNSA Week', 'Career & Tech', 'Cultural', 'Sports', 'Town Hall', 'Academic'];

export function EventsPage({ isAdmin }: EventsPageProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [category, setCategory] = useState('All');

  useEffect(() => {
    api.getEvents().then(setEvents).catch(console.error);
  }, []);

  const filtered = useMemo(() => {
    if (category === 'All') return events;
    return events.filter((e) => e.category === category);
  }, [events, category]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#e3b83e]">
            Student Life · What’s On
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-white">
            Campus events
          </h1>
          <p className="text-[15px] text-white/75 font-light">
            See what’s coming up from the Redeemer’s University Students’ Association.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[12px] uppercase tracking-[0.14em] font-semibold transition self-start"
        >
          <Plus className="w-4 h-4" />
          {isAdmin ? 'Add event' : 'Admin add event ↗'}
        </Link>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-[11px] uppercase tracking-[0.12em] whitespace-nowrap transition cursor-pointer ${
              category === cat
                ? 'bg-[#2563eb] text-white'
                : 'bg-white/[0.06] text-[#8c8c94] hover:bg-white/[0.12] hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#090b12]/82 p-12 text-center text-[#8c8c94]">
          No upcoming events in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((ev) => {
            const dt = new Date(`${ev.event_date}T00:00:00`);
            const day = String(dt.getDate()).padStart(2, '0');
            const month = dt.toLocaleString('en-US', { month: 'short' }).toUpperCase();

            return (
              <article
                key={ev.id}
                className="rounded-2xl bg-[#090b12]/82 p-6 flex flex-col justify-between gap-4 card-lift shadow-lg shadow-black/25"
              >
                <div className="space-y-3.5">
                  {ev.banner_url ? (
                    <div className="overflow-hidden rounded-xl h-[132px] relative bg-black">
                      <img
                        src={ev.banner_url}
                        alt={ev.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5 rounded-lg bg-[#05070c]/90 text-white px-2.5 py-1 flex items-baseline gap-1.5">
                        <span className="font-serif-editorial text-xl leading-none">{day}</span>
                        <span className="text-[10px] uppercase tracking-[0.14em] text-[#e3b83e]">
                          {month}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-white/[0.04] p-4 flex items-baseline gap-3">
                      <span className="font-serif-editorial text-5xl leading-none text-white">
                        {day}
                      </span>
                      <span className="text-[12px] uppercase tracking-[0.18em] text-[#e3b83e]">
                        {month}
                      </span>
                    </div>
                  )}

                  <span className="inline-block text-[10.5px] tracking-[0.16em] text-[#3b82f6] uppercase">
                    {ev.category}
                  </span>

                  <h2 className="font-serif-editorial text-2xl text-white">{ev.title}</h2>

                  <p className="text-[13.5px] leading-relaxed text-[#8c8c94] line-clamp-3 font-light">
                    {ev.description}
                  </p>

                  <p className="text-[12.5px] text-white/80">
                    {ev.start_time} · {ev.venue}
                  </p>
                </div>

                <Link
                  to={`/events/${ev.id}`}
                  className="inline-flex self-start rounded-xl bg-[#2563eb] hover:bg-[#3b82f6] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-4 py-2.5 transition"
                >
                  Event details ↗
                </Link>
              </article>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl bg-[#090b12]/80 px-5 py-3.5 text-[12.5px] text-[#8c8c94]">
        Campus events are published by RUNSA Directorates and clubs from the Admin workspace.
      </div>
    </div>
  );
}
