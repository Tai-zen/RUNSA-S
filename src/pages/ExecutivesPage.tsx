import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { api } from '../api';
import { ExecutiveCarousel3D } from '../components/ExecutiveCarousel3D';
import type { Executive } from '../types';

export function ExecutivesPage() {
  const [executives, setExecutives] = useState<Executive[]>([]);
  const [tab, setTab] = useState<'current' | 'past'>('current');
  const [sessionFilter, setSessionFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getExecutives()
      .then((data) => setExecutives(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const pastSessions = useMemo(() => {
    const sessions = executives
      .filter((e) => e.tenure_type === 'past')
      .map((e) => e.session_year);
    return ['all', ...Array.from(new Set(sessions)).sort().reverse()];
  }, [executives]);

  const activeSessionLabel = useMemo(() => {
    if (tab === 'current') {
      const current = executives.find((e) => e.tenure_type === 'current');
      return current?.session_year || '2025 / 2026';
    }
    if (sessionFilter !== 'all') return sessionFilter;
    return pastSessions[1] || '2024 / 2025';
  }, [tab, executives, sessionFilter, pastSessions]);

  const filtered = useMemo(() => {
    return executives.filter((e) => {
      if (e.tenure_type !== tab) return false;
      if (tab === 'past' && sessionFilter !== 'all' && e.session_year !== sessionFilter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          e.full_name.toLowerCase().includes(q) ||
          e.position.toLowerCase().includes(q) ||
          e.faculty.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [executives, tab, sessionFilter, query]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="space-y-2">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#e3b83e]">
          Student Association · Leadership
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-white">
          {tab === 'current' ? 'Current executives' : 'Past executives'}
        </h1>
        <p className="text-[15px] text-white/75 font-light">
          {tab === 'current'
            ? 'Meet the student leaders who represent the Redeemer’s University community.'
            : 'Explore the alumni leadership archive organised by academic session.'}
        </p>
      </div>

      {/* Tabs + Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('current');
              setSessionFilter('all');
            }}
            className={`px-4 py-2 rounded-xl text-[11px] uppercase tracking-[0.16em] transition cursor-pointer ${
              tab === 'current'
                ? 'bg-[#2563eb] text-white'
                : 'bg-white/[0.06] text-[#8c8c94] hover:bg-white/[0.12] hover:text-white'
            }`}
          >
            Current executives
          </button>
          <button
            type="button"
            onClick={() => setTab('past')}
            className={`px-4 py-2 rounded-xl text-[11px] uppercase tracking-[0.16em] transition cursor-pointer ${
              tab === 'past'
                ? 'bg-[#2563eb] text-white'
                : 'bg-white/[0.06] text-[#8c8c94] hover:bg-white/[0.12] hover:text-white'
            }`}
          >
            Past executives
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#8c8c94] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name or office..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/[0.06] focus:bg-white/[0.09] text-[13px] text-white outline-none"
            />
          </div>

          {tab === 'past' && (
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[#0c0f18] text-[13px] text-white outline-none"
            >
              {pastSessions.map((s) => (
                <option key={s} value={s}>
                  {s === 'all' ? 'All Past Sessions' : `${s} Session`}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Session Banner */}
      <div className="rounded-2xl bg-[#090b12]/82 p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-black/25">
        <div className="space-y-1">
          <div className="font-serif-editorial text-3xl text-white">{activeSessionLabel}</div>
          <div className="text-[13px] text-[#8c8c94]">
            {tab === 'current'
              ? 'RUNSA Executive Council · Current Administration'
              : 'RUNSA Executive Council · Archived Administration'}
          </div>
        </div>
        <span className="rounded-lg bg-[#e3b83e]/12 text-[#e3b83e] px-3 py-1 text-[10.5px] uppercase tracking-[0.18em]">
          {tab === 'current' ? 'Current Roster' : 'Archived Roster'}
        </span>
      </div>

      {/* 3D Curved Fan Executive Cards */}
      {loading ? (
        <div className="py-12 text-center text-[#8c8c94] text-sm">Loading leadership roster...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#090b12]/82 p-12 text-center text-[#8c8c94]">
          No executive records match your search.
        </div>
      ) : (
        <ExecutiveCarousel3D executives={filtered} />
      )}

      <div className="rounded-2xl bg-[#090b12]/80 px-5 py-3.5 text-[12.5px] text-[#8c8c94]">
        Official executive records are maintained by the RUNSA Secretariat and updated via the Admin workspace.
      </div>
    </div>
  );
}
