import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { AssociationInfo, EventItem, MemoItem } from '../types';

export function HomePage() {
  const [info, setInfo] = useState<AssociationInfo | null>(null);
  const [memos, setMemos] = useState<MemoItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    Promise.all([api.getAssociation(), api.getMemos(), api.getEvents()])
      .then(([assocData, memoData, eventData]) => {
        setInfo(assocData);
        setMemos(memoData.slice(0, 3));
        setEvents(eventData.slice(0, 3));
      })
      .catch(console.error);
  }, []);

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
      desc: 'Explore undergraduate, part-time and postgraduate study.',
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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[28px] space-y-[28px] animate-page-enter">
      {/* Top Campus Bulletin Banner */}
      <div className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[10px] px-[14px] py-[8px] flex flex-wrap items-center gap-[10px]">
        <span className="bg-[#0B2D6B] text-white font-bold text-[11px] leading-[16px] px-[10px] py-[5px] rounded-full shrink-0">
          CAMPUS LIFE
        </span>
        <p className="flex-1 min-w-[200px] font-medium text-[13px] leading-[18px] text-[#0B1B3A]">
          {info?.announcement_banner || 'Your student association, all in one place.'}
        </p>
        <Link
          to="/memos"
          className="font-semibold text-[13px] leading-[18px] text-[#0B2D6B] hover:text-[#163F87] transition whitespace-nowrap"
        >
          Explore the bulletin ↗
        </Link>
      </div>

      {/* Welcome Hero */}
      <section className="bg-[#071F4A] rounded-[22px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 border border-[#163F87]/60 shadow-sm">
        <div className="lg:col-span-6 px-7 sm:px-[36px] py-9 sm:py-[42px] flex flex-col justify-center gap-[16px]">
          <div className="inline-flex self-start bg-[#163F87] border border-[#D4AF37]/30 px-[12px] py-[5px] rounded-full">
            <span className="font-bold text-[11px] leading-[16px] text-[#F7E8B5] tracking-wide">
              REDEEMER’S UNIVERSITY  /  EDE
            </span>
          </div>

          <h1 className="font-bold text-[42px] sm:text-[62px] leading-[1.08] tracking-[-1.8px] text-white">
            Your campus.
            <br />
            Your voice.
          </h1>

          <p className="text-[16px] sm:text-[17px] leading-[24px] text-[#D7E3F7] max-w-[540px]">
            Meet the students who represent you, keep up with campus life, and raise the issues that matter.
          </p>

          <div className="flex flex-wrap gap-[10px] pt-1">
            <Link
              to="/executives"
              className="bg-[#E8C44C] hover:bg-[#f1d164] text-[#071F4A] font-semibold text-[14px] leading-[20px] px-[16px] py-[11px] rounded-[9px] transition shadow-xs"
            >
              Meet the executives ↗
            </Link>
            <Link
              to="/events"
              className="bg-[#163F87] hover:bg-[#1e4ea3] border border-white/15 text-white font-semibold text-[14px] leading-[20px] px-[16px] py-[11px] rounded-[9px] transition"
            >
              Browse events
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[384px]">
          <img
            src="/images/hero-orientation.jpg"
            alt="Redeemer's University Ede Campus Community"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#071F4A]/35 via-transparent to-transparent pointer-events-none" />
        </div>
      </section>

      {/* Explore Student Life */}
      <section className="space-y-[13px]">
        <h2 className="font-bold text-[26px] sm:text-[30px] leading-[42px] text-[#0B1B3A]">
          Explore student life
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-[14px]">
          {resourceCards.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="bg-white border border-[#DCE4F0] rounded-[14px] p-[20px] flex flex-col gap-[12px] card-lift"
            >
              <div className="flex items-center justify-between text-[#0B2D6B]">
                <span className="font-bold text-[12px] leading-[17px] px-2 py-0.5 rounded-full bg-[#E8EFFA]">
                  {card.index}
                </span>
                <span className="font-semibold text-[19px] leading-[27px] text-[#D4AF37]">↗</span>
              </div>
              <h3 className="font-bold text-[18px] leading-[25px] text-[#0B1B3A]">{card.title}</h3>
              <p className="text-[13px] leading-[18px] text-[#475B7A]">{card.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest Updates & Upcoming Events */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-[16px]">
        {/* Latest Updates */}
        <div className="bg-white border border-[#DCE4F0] rounded-[14px] p-[20px] flex flex-col gap-[12px]">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-bold text-[24px] sm:text-[30px] leading-[1.3] text-[#0B1B3A]">
              Latest updates
            </h2>
            <Link
              to="/memos"
              className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] px-[16px] py-[10px] rounded-[9px] font-semibold text-[14px] text-[#0B2D6B] transition shrink-0"
            >
              View bulletin
            </Link>
          </div>

          <div className="divide-y divide-[#EEF2F8]">
            {memos.map((memo) => {
              const isFlyer = memo.category.toLowerCase().includes('flyer') || memo.file_type === 'image';
              return (
                <Link
                  key={memo.id}
                  to={`/memos/${memo.id}`}
                  className="flex items-center gap-[12px] py-[11px] group"
                >
                  <span
                    className={`font-bold text-[11px] leading-[16px] px-[10px] py-[5px] rounded-full shrink-0 ${
                      isFlyer
                        ? 'bg-[#FBF3D5] text-[#8F6B0B]'
                        : 'bg-[#E8EFFA] text-[#0B2D6B]'
                    }`}
                  >
                    {isFlyer ? 'FLYER' : 'MEMO'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[15px] leading-[21px] text-[#0B1B3A] group-hover:text-[#0B2D6B] truncate transition">
                      {memo.title}
                    </div>
                    <div className="text-[12px] leading-[17px] text-[#475B7A] truncate">
                      {memo.category} · {memo.issued_by}
                    </div>
                  </div>
                  <span className="font-bold text-[17px] text-[#0B2D6B] group-hover:translate-x-0.5 transition">
                    ↗
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-white border border-[#DCE4F0] rounded-[14px] p-[20px] flex flex-col gap-[12px]">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-bold text-[24px] sm:text-[30px] leading-[1.3] text-[#0B1B3A]">
              Upcoming events
            </h2>
            <Link
              to="/events"
              className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] px-[16px] py-[10px] rounded-[9px] font-semibold text-[14px] text-[#0B2D6B] transition shrink-0"
            >
              All events
            </Link>
          </div>

          <div className="divide-y divide-[#EEF2F8]">
            {events.map((ev) => {
              const dt = new Date(`${ev.event_date}T00:00:00`);
              const day = String(dt.getDate()).padStart(2, '0');
              const month = dt.toLocaleString('en-US', { month: 'short' }).toUpperCase();
              return (
                <Link
                  key={ev.id}
                  to={`/events/${ev.id}`}
                  className="flex items-center gap-[12px] py-[10px] group"
                >
                  <div className="w-[48px] py-[5px] rounded-[8px] bg-[#E8EFFA] flex flex-col items-center justify-center shrink-0">
                    <span className="font-bold text-[17px] leading-[22px] text-[#0B1B3A]">
                      {day}
                    </span>
                    <span className="font-bold text-[10px] leading-[14px] text-[#0B2D6B]">
                      {month}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[15px] leading-[21px] text-[#0B1B3A] group-hover:text-[#0B2D6B] truncate transition">
                      {ev.title}
                    </div>
                    <div className="text-[12px] leading-[17px] text-[#475B7A] truncate">
                      {ev.start_time} · {ev.venue}
                    </div>
                  </div>
                  <span className="font-bold text-[17px] text-[#0B2D6B] group-hover:translate-x-0.5 transition">
                    ↗
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* About the Association Banner */}
      <section className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-[6px] max-w-[900px]">
          <h2 className="font-bold text-[24px] leading-[34px] text-[#0B1B3A]">
            About the association
          </h2>
          <p className="text-[14px] leading-[20px] text-[#475B7A]">
            {info?.about_summary ||
              'RUNSA represents students at Redeemer’s University, Ede. It brings student concerns to the university and helps students stay informed and involved in campus life.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/about"
            className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] text-[#0B2D6B] font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition whitespace-nowrap"
          >
            Association profile
          </Link>
          <Link
            to="/complaints"
            className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition whitespace-nowrap"
          >
            Raise a concern ↗
          </Link>
        </div>
      </section>
    </div>
  );
}
