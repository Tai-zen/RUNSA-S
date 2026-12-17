import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { api } from '../api';
import type { EventItem } from '../types';

interface EventsPageProps {
  isAdmin: boolean;
}

const CATEGORIES = ['All', 'RUNSA Week', 'Career & Tech', 'Cultural', 'Sports', 'Town Hall', 'Academic'];
const ARTWORK_TINTS = ['bg-[#DCE7F8]', 'bg-[#FAF0CE]', 'bg-[#E8EFFA]'];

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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-[25px] animate-page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-[8px]">
          <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] tracking-wide">
            STUDENT LIFE  /  WHAT’S ON
          </p>
          <h1 className="font-bold text-[40px] sm:text-[52px] leading-[1.1] tracking-[-1.56px] text-[#0B1B3A]">
            Campus events
          </h1>
          <p className="text-[16px] leading-[23px] text-[#475B7A]">
            See what’s coming up from the Redeemer’s University Students’ Association.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-2 px-[15px] py-[10px] rounded-[9px] bg-[#0B2D6B] hover:bg-[#163F87] text-white text-[13px] font-semibold transition self-start"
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
            className={`px-3.5 py-1.5 rounded-[9px] text-[12px] font-semibold whitespace-nowrap border transition cursor-pointer ${
              category === cat
                ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                : 'bg-white text-[#475B7A] border-[#DCE4F0] hover:bg-[#E8EFFA]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 3-Column Event Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-12 text-center text-[#475B7A]">
          No upcoming events in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[16px]">
          {filtered.map((ev, idx) => {
            const dt = new Date(`${ev.event_date}T00:00:00`);
            const day = String(dt.getDate()).padStart(2, '0');
            const month = dt.toLocaleString('en-US', { month: 'short' }).toUpperCase();
            const tint = ARTWORK_TINTS[idx % ARTWORK_TINTS.length];

            return (
              <article
                key={ev.id}
                className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] flex flex-col justify-between gap-[14px] card-lift"
              >
                <div className="space-y-[14px]">
                  {ev.banner_url ? (
                    <div className="rounded-[11px] overflow-hidden h-[116px] relative border border-[#DCE4F0]">
                      <img
                        src={ev.banner_url}
                        alt={ev.title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-[#071F4A]/90 text-white px-2.5 py-1 rounded-[8px] flex items-baseline gap-1.5 border border-[#D4AF37]/40">
                        <span className="font-bold text-[18px] leading-none">{day}</span>
                        <span className="font-bold text-[10px] text-[#F2D16B]">{month}</span>
                      </div>
                    </div>
                  ) : (
                    <div className={`${tint} rounded-[11px] p-[17px] flex items-center gap-[15px]`}>
                      <span className="font-bold text-[48px] leading-[53px] tracking-[-1.44px] text-[#0B1B3A]">
                        {day}
                      </span>
                      <span className="font-bold text-[14px] leading-[20px] text-[#0B2D6B]">
                        {month}
                      </span>
                    </div>
                  )}

                  <span className="inline-block bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B] uppercase">
                    {ev.category}
                  </span>

                  <h2 className="font-bold text-[22px] leading-[30px] text-[#0B1B3A]">{ev.title}</h2>

                  <p className="text-[14px] leading-[20px] text-[#475B7A] line-clamp-3">
                    {ev.description}
                  </p>

                  <p className="font-medium text-[13px] leading-[19px] text-[#0B1B3A]">
                    {ev.start_time} · {ev.venue}
                  </p>
                </div>

                <Link
                  to={`/events/${ev.id}`}
                  className="inline-flex self-start bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[13px] px-[14px] py-[10px] rounded-[9px] transition"
                >
                  Event details ↗
                </Link>
              </article>
            );
          })}
        </div>
      )}

      <div className="bg-[#E8EFFA] rounded-[9px] px-[16px] py-[12px] text-[13px] font-medium text-[#475B7A]">
        Campus events are published by RUNSA Directorates and clubs from the Admin workspace.
      </div>
    </div>
  );
}
