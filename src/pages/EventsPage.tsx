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
          <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
            Student Life · What’s On
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
            Campus events
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] font-light">
            See what’s coming up from the Redeemer’s University Students’ Association.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[12px] uppercase tracking-[0.14em] font-semibold transition self-start shadow-sm"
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
                ? 'bg-[var(--accent-deep)] text-white shadow-sm'
                : 'bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="obsidian-surface p-12 text-center text-[var(--text-muted)]">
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
                className="obsidian-surface p-6 flex flex-col justify-between gap-4 card-lift"
              >
                <div className="space-y-3.5">
                  {ev.banner_url ? (
                    <div className="overflow-hidden rounded-xl h-[132px] relative bg-[#03163b]">
                      <img
                        src={ev.banner_url}
                        alt={ev.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5 rounded-lg bg-[#03163b]/90 text-[#f8fafc] px-2.5 py-1 flex items-baseline gap-1.5">
                        <span className="font-serif-editorial text-xl leading-none">{day}</span>
                        <span className="text-[10px] uppercase tracking-[0.14em] text-[#e3b83e]">
                          {month}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] p-4 flex items-baseline gap-3">
                      <span className="font-serif-editorial text-5xl leading-none text-[var(--text-primary)]">
                        {day}
                      </span>
                      <span className="text-[12px] uppercase tracking-[0.18em] text-[var(--gold)]">
                        {month}
                      </span>
                    </div>
                  )}

                  <span className="inline-block text-[10.5px] tracking-[0.16em] text-[var(--accent)] uppercase">
                    {ev.category}
                  </span>

                  <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">{ev.title}</h2>

                  <p className="text-[13.5px] leading-relaxed text-[var(--text-muted)] line-clamp-3 font-light">
                    {ev.description}
                  </p>

                  <p className="text-[12.5px] text-[var(--text-secondary)]">
                    {ev.start_time} · {ev.venue}
                  </p>
                </div>

                <Link
                  to={`/events/${ev.id}`}
                  className="inline-flex self-start rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-4 py-2.5 transition shadow-sm"
                >
                  Event details ↗
                </Link>
              </article>
            );
          })}
        </div>
      )}

      <div className="obsidian-surface px-5 py-3.5 text-[12.5px] text-[var(--text-muted)]">
        Campus events are published by RUNSA Directorates and clubs from the Admin workspace.
      </div>
    </div>
  );
}
