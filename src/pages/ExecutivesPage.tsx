import { useEffect, useMemo, useState } from 'react';
import { Mail, Search } from 'lucide-react';
import { api } from '../api';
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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-[25px] animate-page-enter">
      {/* Header */}
      <div className="space-y-[8px]">
        <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] tracking-wide">
          STUDENT ASSOCIATION  /  LEADERSHIP
        </p>
        <h1 className="font-bold text-[40px] sm:text-[52px] leading-[1.1] tracking-[-1.56px] text-[#0B1B3A]">
          {tab === 'current' ? 'Current executives' : 'Past executives'}
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A]">
          {tab === 'current'
            ? 'Meet the student leaders who represent the Redeemer’s University community.'
            : 'Explore the alumni leadership archive organised by academic session.'}
        </p>
      </div>

      {/* Tabs + Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            onClick={() => {
              setTab('current');
              setSessionFilter('all');
            }}
            className={`px-[14px] py-[10px] rounded-[9px] text-[13px] font-semibold border transition cursor-pointer ${
              tab === 'current'
                ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                : 'bg-white text-[#0B2D6B] border-[#DCE4F0] hover:bg-[#E8EFFA]'
            }`}
          >
            Current executives
          </button>
          <button
            type="button"
            onClick={() => setTab('past')}
            className={`px-[14px] py-[10px] rounded-[9px] text-[13px] font-semibold border transition cursor-pointer ${
              tab === 'past'
                ? 'bg-[#0B2D6B] text-white border-[#0B2D6B]'
                : 'bg-white text-[#0B2D6B] border-[#DCE4F0] hover:bg-[#E8EFFA]'
            }`}
          >
            Past executives
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#475B7A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name or office..."
              className="w-full pl-9 pr-3 py-2 rounded-[9px] bg-white border border-[#DCE4F0] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#0B2D6B]/25"
            />
          </div>

          {tab === 'past' && (
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className="px-3 py-2 rounded-[9px] bg-white border border-[#DCE4F0] text-[13px] font-semibold text-[#0B1B3A]"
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

      {/* Session Banner (matches Figma Current session / Archive session banner) */}
      <div
        className={`border border-[#DCE4F0] rounded-[15px] p-[24px] flex flex-wrap items-center justify-between gap-4 ${
          tab === 'current' ? 'bg-[#E8EFFA]' : 'bg-[#FDF6DF]'
        }`}
      >
        <div className="space-y-[5px]">
          <div className="font-bold text-[25px] leading-[35px] text-[#0B1B3A]">
            {activeSessionLabel}
          </div>
          <div className="font-medium text-[13px] leading-[19px] text-[#475B7A]">
            {tab === 'current'
              ? 'RUNSA Executive Council — Current Administration'
              : 'RUNSA Executive Council — Archived Administration'}
          </div>
        </div>
        <span className="bg-white px-[12px] py-[6px] rounded-full font-bold text-[11px] text-[#0B2D6B] border border-[#DCE4F0]">
          {tab === 'current' ? 'CURRENT ROSTER' : 'ARCHIVED ROSTER'}
        </span>
      </div>

      {/* 3-Column Executive Cards */}
      {loading ? (
        <div className="py-12 text-center text-[#475B7A] text-sm">Loading leadership roster...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-12 text-center text-[#475B7A]">
          No executive records match your search.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[16px]">
          {filtered.map((exec, index) => {
            const num = String(index + 1).padStart(2, '0');
            const initials = exec.full_name
              .split(' ')
              .map((p) => p[0])
              .slice(0, 2)
              .join('');

            return (
              <article
                key={exec.id}
                className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] flex flex-col justify-between gap-[14px] card-lift"
              >
                <div className="space-y-[12px]">
                  <div className="flex items-center justify-between gap-3">
                    <span className="bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
                      {num}
                    </span>
                    <span className="text-[11px] font-semibold text-[#8F6B0B] bg-[#FBF3D5] px-2.5 py-0.5 rounded-full">
                      {exec.session_year}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    {exec.photo_url ? (
                      <img
                        src={exec.photo_url}
                        alt={exec.full_name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-[#D4AF37] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#0B2D6B] text-[#F7E8B5] font-bold text-sm flex items-center justify-center border-2 border-[#D4AF37] shrink-0">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="font-bold text-[19px] leading-[26px] text-[#0B1B3A] truncate">
                        {exec.position}
                      </h2>
                      <p className="font-semibold text-[15px] leading-[21px] text-[#0B2D6B] truncate">
                        {exec.full_name}
                      </p>
                    </div>
                  </div>

                  <div className="text-[13px] font-medium text-[#475B7A]">
                    {exec.department} • {exec.faculty}
                  </div>

                  {exec.bio && (
                    <p className="text-[14px] leading-[20px] text-[#475B7A] line-clamp-3">
                      {exec.bio}
                    </p>
                  )}
                </div>

                {exec.email && (
                  <div className="pt-3 border-t border-[#EEF2F8] flex items-center gap-2 text-[12px] text-[#475B7A]">
                    <Mail className="w-3.5 h-3.5 text-[#0B2D6B]" />
                    <a href={`mailto:${exec.email}`} className="hover:text-[#0B2D6B] font-medium">
                      {exec.email}
                    </a>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom Note */}
      <div className="bg-[#E8EFFA] rounded-[9px] px-[16px] py-[12px] text-[13px] font-medium text-[#475B7A]">
        Official executive records are maintained by the RUNSA Secretariat and updated via the Admin workspace.
      </div>
    </div>
  );
}
