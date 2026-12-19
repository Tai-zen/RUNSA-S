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
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6">
        <Link
          to="/events"
          className="inline-block rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2 text-[12px] uppercase tracking-[0.14em] text-[var(--text-primary)] transition"
        >
          ← Back to events
        </Link>
        <div className="obsidian-surface p-8 text-[var(--text-muted)]">{error}</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-20 text-center text-[var(--text-muted)]">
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
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <Link
        to="/events"
        className="inline-block rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2 text-[12px] uppercase tracking-[0.14em] text-[var(--text-primary)] transition"
      >
        ← Back to events
      </Link>

      <div className="space-y-2 max-w-4xl">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
          Event · {event.category}
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
          {event.title}
        </h1>
        <p className="text-[14px] text-[var(--text-muted)]">Organized by {event.organizer}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 obsidian-surface p-6 space-y-5">
          {event.banner_url && (
            <div className="overflow-hidden rounded-xl max-h-[260px] bg-black">
              <img src={event.banner_url} alt={event.title} className="w-full h-full object-cover" />
            </div>
          )}

          <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
            Bring your questions &amp; join in
          </h2>

          <p className="text-[15px] leading-[1.7] text-[var(--text-secondary)] whitespace-pre-line font-light">
            {event.description}
          </p>

          <div className="text-[13.5px] leading-relaxed text-[var(--text-muted)] space-y-1">
            <p className="text-[var(--text-primary)] font-medium">What to expect</p>
            <p>• Updates from the RUNSA Executive Council</p>
            <p>• Interactive student engagement &amp; Q&amp;A</p>
            <p>• Campus community networking at {event.venue}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleRsvp}
              disabled={rsvped}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[12px] uppercase tracking-[0.14em] font-semibold transition cursor-pointer ${
                rsvped
                  ? 'text-[var(--gold)] bg-[var(--gold-soft)]'
                  : 'bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white shadow-sm'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {rsvped ? `Attending (${event.rsvp_count})` : `I'm attending (${event.rsvp_count})`}
            </button>

            <Link
              to="/memos"
              className="rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[12px] uppercase tracking-[0.14em] px-4 py-2.5 transition"
            >
              Read the campus bulletin ↗
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 obsidian-surface p-6 flex flex-col justify-between gap-5 self-start">
          <div className="space-y-3">
            <span className="inline-block text-[10.5px] uppercase tracking-[0.18em] text-[var(--accent)]">
              {event.category}
            </span>

            <div className="font-serif-editorial text-4xl text-[var(--text-primary)]">{formattedDate}</div>

            <p className="text-[14px] text-[var(--text-muted)]">
              {event.start_time}
              {event.end_time ? ` to ${event.end_time}` : ''} · {event.venue}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/map"
              className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-4 py-2.5 transition shadow-sm"
            >
              Find the campus ↗
            </Link>

            <a
              href={`/api/events/${event.id}/ics`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[var(--text-primary)] text-[12px] uppercase tracking-[0.14em] px-4 py-2.5 transition"
            >
              <CalendarPlus className="w-4 h-4 text-[var(--gold)]" />
              Add to calendar (.ics)
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
