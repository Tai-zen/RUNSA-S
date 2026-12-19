import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Pin, Plus, Search } from 'lucide-react';
import { api } from '../api';
import type { MemoItem } from '../types';

interface MemosPageProps {
  isAdmin: boolean;
}

const CATEGORIES = [
  'All',
  'Official Memo',
  'Event Flyer',
  'Academic Circular',
  'Welfare Notice',
  'SRC Bulletin',
];

function formatDisplayDate(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr.replace(/-/g, ' ');
  return dt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function MemosPage({ isAdmin }: MemosPageProps) {
  const [memos, setMemos] = useState<MemoItem[]>([]);
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  useEffect(() => {
    api.getMemos().then(setMemos).catch(console.error);
  }, []);

  const filtered = useMemo(() => {
    return memos.filter((m) => {
      if (category !== 'All' && m.category !== category) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          m.issued_by.toLowerCase().includes(q) ||
          m.reference_code.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [memos, category, query]);

  const featuredMemo = useMemo(
    () => filtered.find((m) => m.file_type !== 'image') || filtered[0],
    [filtered]
  );

  const featuredFlyer = useMemo(
    () =>
      filtered.find((m) => m.file_type === 'image' && m.id !== featuredMemo?.id) ||
      filtered.find((m) => m.category.toLowerCase().includes('flyer') && m.id !== featuredMemo?.id),
    [filtered, featuredMemo]
  );

  const remaining = useMemo(
    () => filtered.filter((m) => m.id !== featuredMemo?.id && m.id !== featuredFlyer?.id),
    [filtered, featuredMemo, featuredFlyer]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
            Student Life · Bulletin
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
            Memos &amp; flyers
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] font-light">
            Read official notices from RUNSA and browse flyers for campus activities.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[12px] uppercase tracking-[0.14em] font-semibold transition self-start shadow-sm"
        >
          <Plus className="w-4 h-4" />
          {isAdmin ? 'Upload memo or flyer' : 'Admin upload ↗'}
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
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

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bulletin..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface-subtle)] focus:bg-[var(--surface-card-strong)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="obsidian-surface p-12 text-center text-[var(--text-muted)]">
          No memos or flyers match your filter.
        </div>
      ) : (
        <>
          {(featuredMemo || featuredFlyer) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {featuredMemo && (
                <div className="obsidian-surface p-6 flex flex-col justify-between gap-4 card-lift">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] uppercase tracking-[0.18em] text-[var(--accent)]">
                        Association Memos
                      </span>
                      {featuredMemo.is_pinned === 1 && (
                        <span className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.14em] text-[var(--gold)]">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                    </div>

                    <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">
                      {featuredMemo.title}
                    </h2>

                    <p className="text-[14px] leading-relaxed text-[var(--text-secondary)] font-light">
                      {featuredMemo.summary}
                    </p>

                    <p className="text-[12px] text-[var(--text-muted)]">
                      {featuredMemo.reference_code ? `${featuredMemo.reference_code} · ` : ''}
                      {featuredMemo.issued_by} · {formatDisplayDate(featuredMemo.published_date)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      to={`/memos/${featuredMemo.id}`}
                      className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white font-semibold text-[12px] uppercase tracking-[0.14em] px-4 py-2.5 transition shadow-sm"
                    >
                      Read memo ↗
                    </Link>
                    {featuredMemo.file_url && (
                      <a
                        href={featuredMemo.file_url}
                        download={featuredMemo.file_name || true}
                        className="inline-flex items-center gap-1.5 text-[12px] uppercase tracking-[0.12em] text-[var(--gold)] hover:underline"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </a>
                    )}
                  </div>
                </div>
              )}

              {featuredFlyer && (
                <Link
                  to={`/memos/${featuredFlyer.id}`}
                  className="obsidian-surface p-6 flex flex-col justify-between gap-4 card-lift group"
                >
                  <div className="space-y-3">
                    <span className="text-[10.5px] uppercase tracking-[0.18em] text-[var(--gold)]">
                      Flyer / Bulletin
                    </span>

                    {featuredFlyer.file_url && featuredFlyer.file_type === 'image' ? (
                      <div className="overflow-hidden rounded-xl bg-black h-[210px]">
                        <img
                          src={featuredFlyer.file_url}
                          alt={featuredFlyer.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
                        />
                      </div>
                    ) : (
                      <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] p-6 space-y-2">
                        <div className="text-[10px] tracking-[0.18em] text-[var(--gold)] uppercase">
                          Student Welfare
                        </div>
                        <div className="font-serif-editorial text-3xl text-[var(--text-primary)]">
                          {featuredFlyer.title}
                        </div>
                        <div className="text-[12.5px] text-[var(--text-muted)]">{featuredFlyer.issued_by}</div>
                      </div>
                    )}

                    <h3 className="font-serif-editorial text-2xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      {featuredFlyer.title}
                    </h3>
                    <p className="text-[13px] text-[var(--text-muted)] line-clamp-2 font-light">
                      {featuredFlyer.summary}
                    </p>
                  </div>
                </Link>
              )}
            </div>
          )}

          {remaining.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {remaining.map((memo) => (
                <article
                  key={memo.id}
                  className="obsidian-surface overflow-hidden flex flex-col justify-between card-lift"
                >
                  <div>
                    {memo.file_type === 'image' && memo.file_url ? (
                      <Link to={`/memos/${memo.id}`} className="block h-44 bg-black overflow-hidden">
                        <img
                          src={memo.file_url}
                          alt={memo.title}
                          className="w-full h-full object-cover hover:scale-[1.03] transition duration-300"
                        />
                      </Link>
                    ) : (
                      <div className="px-6 pt-5 flex items-center justify-between">
                        <FileText className="w-4 h-4 text-[var(--accent)]" />
                        {memo.is_pinned === 1 && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.14em] text-[var(--gold)]">
                            <Pin className="w-3 h-3" /> Pinned
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-6 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[10.5px] uppercase tracking-[0.14em]">
                        <span className="text-[var(--accent)]">{memo.category}</span>
                        <span className="text-[var(--text-muted)]">{formatDisplayDate(memo.published_date)}</span>
                      </div>
                      <h3 className="font-serif-editorial text-2xl text-[var(--text-primary)]">{memo.title}</h3>
                      <p className="text-[13px] text-[var(--text-muted)] line-clamp-3 leading-relaxed font-light">
                        {memo.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 bg-[var(--surface-subtle)] border-t border-[var(--hairline)] flex items-center justify-between gap-2 text-[12px]">
                    <Link to={`/memos/${memo.id}`} className="text-[var(--accent)] hover:text-[var(--text-primary)] font-medium transition-colors">
                      Read details ↗
                    </Link>
                    {memo.file_url && (
                      <a
                        href={memo.file_url}
                        download={memo.file_name || true}
                        className="inline-flex items-center gap-1 text-[var(--gold)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      <div className="obsidian-surface px-5 py-3.5 text-[12.5px] text-[var(--text-muted)]">
        Official RUNSA memos and flyers are published directly from the Secretariat Admin workspace.
      </div>
    </div>
  );
}
