import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarPlus, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import type { EventItem } from '../types';

export function EventDetailPage() {
  const { id } = useParams();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [rsvped, setRsvped] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .getEvent(id)
      .then(setEvent)
      .catch((err) => setError(err instanceof Error ? err.message : 'Event not found'));
  }, [id]);

  const handleRsvp = async () => {
    if (!event || rsvped) return;
    try {
      const updated = await api.rsvpEvent(event.id);
      setEvent(updated);
      setRsvped(true);
    } catch (err) {
      console.error(err);
    }
  };

  if (error) {
    return (
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-6">
        <Link
          to="/events"
          className="inline-block bg-white border border-[#DCE4F0] px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B]"
        >
          ←  Back to events
        </Link>
        <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-8 text-[#475B7A]">
          {error}
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-16 text-center text-[#475B7A]">
        Loading event details...
      </div>
    );
  }

  const formattedDate = new Date(`${event.event_date}T00:00:00`).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-[25px] animate-page-enter">
      <Link
        to="/events"
        className="inline-block bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B] transition"
      >
        ←  Back to events
      </Link>

      <div className="space-y-[8px]">
        <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] uppercase tracking-wide">
          EVENT  /  {event.category}
        </p>
        <h1 className="font-bold text-[36px] sm:text-[52px] leading-[1.1] tracking-[-1.56px] text-[#0B1B3A]">
          {event.title}
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A]">
          Organized by {event.organizer}
        </p>
      </div>

      {/* 2-Column Event Details Layout (matches Figma) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-[16px]">
        <div className="lg:col-span-7 bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-[16px]">
          {event.banner_url && (
            <div className="rounded-[12px] overflow-hidden border border-[#DCE4F0] max-h-[260px]">
              <img
                src={event.banner_url}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <h2 className="font-bold text-[26px] leading-[36px] text-[#0B1B3A]">
            Bring your questions &amp; join in
          </h2>

          <p className="text-[16px] leading-[24px] text-[#475B7A] whitespace-pre-line">
            {event.description}
          </p>

          <div className="text-[15px] leading-[24px] text-[#0B1B3A] space-y-1">
            <p className="font-semibold">What to expect</p>
            <p>• Updates from the RUNSA Executive Council</p>
            <p>• Interactive student engagement &amp; Q&amp;A</p>
            <p>• Campus community networking at {event.venue}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRsvp}
              disabled={rsvped}
              className={`inline-flex items-center gap-2 px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] transition cursor-pointer ${
                rsvped
                  ? 'bg-[#FBF3D5] text-[#8F6B0B] border border-[#EFE0B4]'
                  : 'bg-[#0B2D6B] hover:bg-[#163F87] text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {rsvped ? `Attending (${event.rsvp_count})` : `I'm attending (${event.rsvp_count})`}
            </button>

            <Link
              to="/memos"
              className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] text-[#0B2D6B] font-semibold text-[13px] px-[14px] py-[10px] rounded-[9px] transition"
            >
              Read the campus bulletin ↗
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] flex flex-col justify-between gap-[16px] self-start">
          <div className="space-y-[14px]">
            <span className="inline-block bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B] uppercase">
              {event.category}
            </span>

            <div className="font-bold text-[30px] leading-[40px] text-[#0B1B3A]">
              {formattedDate}
            </div>

            <p className="text-[15px] leading-[22px] text-[#475B7A]">
              {event.start_time}
              {event.end_time ? ` – ${event.end_time}` : ''}  ·  {event.venue}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/map"
              className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[13px] px-[14px] py-[10px] rounded-[9px] transition"
            >
              Find the campus ↗
            </Link>

            <a
              href={`/api/events/${event.id}/ics`}
              className="inline-flex items-center gap-1.5 bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] text-[#0B2D6B] font-semibold text-[13px] px-[14px] py-[10px] rounded-[9px] transition"
            >
              <CalendarPlus className="w-4 h-4" />
              Add to calendar (.ics)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
