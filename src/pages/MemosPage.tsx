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
    () => filtered.find((m) => m.file_type === 'image' && m.id !== featuredMemo?.id) ||
      filtered.find((m) => m.category.toLowerCase().includes('flyer') && m.id !== featuredMemo?.id),
    [filtered, featuredMemo]
  );

  const remaining = useMemo(
    () => filtered.filter((m) => m.id !== featuredMemo?.id && m.id !== featuredFlyer?.id),
    [filtered, featuredMemo, featuredFlyer]
  );

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-[25px] animate-page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-[8px]">
          <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] tracking-wide">
            STUDENT LIFE  /  BULLETIN
          </p>
          <h1 className="font-bold text-[40px] sm:text-[52px] leading-[1.1] tracking-[-1.56px] text-[#0B1B3A]">
            Memos &amp; flyers
          </h1>
          <p className="text-[16px] leading-[23px] text-[#475B7A]">
            Read official notices from RUNSA and browse flyers for campus activities.
          </p>
        </div>

        <Link
          to="/admin"
          className="inline-flex items-center gap-2 px-[15px] py-[10px] rounded-[9px] bg-[#0B2D6B] hover:bg-[#163F87] text-white text-[13px] font-semibold transition self-start"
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

        <div className="relative sm:w-72">
          <Search className="w-4 h-4 text-[#475B7A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bulletin..."
            className="w-full pl-9 pr-3 py-2 rounded-[9px] bg-white border border-[#DCE4F0] text-[13px] focus:outline-none focus:ring-2 focus:ring-[#0B2D6B]/25"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-12 text-center text-[#475B7A]">
          No memos or flyers match your filter.
        </div>
      ) : (
        <>
          {/* Figma Split Featured Bulletin */}
          {(featuredMemo || featuredFlyer) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-[18px]">
              {featuredMemo && (
                <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] flex flex-col justify-between gap-[14px] card-lift">
                  <div className="space-y-[14px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
                        ASSOCIATION MEMOS
                      </span>
                      {featuredMemo.is_pinned === 1 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8F6B0B] bg-[#FBF3D5] px-2.5 py-0.5 rounded-full">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                    </div>

                    <h2 className="font-bold text-[26px] leading-[36px] text-[#0B1B3A]">
                      {featuredMemo.title}
                    </h2>

                    <p className="text-[16px] leading-[23px] text-[#475B7A]">
                      {featuredMemo.summary}
                    </p>

                    <p className="font-medium text-[13px] text-[#475B7A]">
                      {featuredMemo.reference_code ? `${featuredMemo.reference_code} · ` : ''}
                      {featuredMemo.issued_by} · {featuredMemo.published_date}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      to={`/memos/${featuredMemo.id}`}
                      className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[13px] px-[14px] py-[10px] rounded-[9px] transition"
                    >
                      Read memo ↗
                    </Link>
                    {featuredMemo.file_url && (
                      <a
                        href={featuredMemo.file_url}
                        download={featuredMemo.file_name || true}
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0B2D6B] hover:underline"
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
                  className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] flex flex-col justify-between gap-[14px] card-lift group"
                >
                  <div className="space-y-[14px]">
                    <span className="inline-block bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
                      FLYER / BULLETIN
                    </span>

                    {featuredFlyer.file_url && featuredFlyer.file_type === 'image' ? (
                      <div className="rounded-[12px] overflow-hidden bg-[#071F4A] h-[210px] border border-[#D4AF37]/40">
                        <img
                          src={featuredFlyer.file_url}
                          alt={featuredFlyer.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition duration-300"
                        />
                      </div>
                    ) : (
                      <div className="bg-[#0B2D6B] rounded-[12px] p-[22px] space-y-2 border border-[#D4AF37]/40">
                        <div className="font-bold text-[10px] tracking-wider text-[#F2D16B] uppercase">
                          STUDENT WELFARE
                        </div>
                        <div className="font-bold text-[30px] leading-[35px] tracking-[-0.8px] text-white">
                          {featuredFlyer.title}
                        </div>
                        <div className="font-medium text-[13px] text-[#D7E3F7]">
                          {featuredFlyer.issued_by}
                        </div>
                      </div>
                    )}

                    <h3 className="font-bold text-[17px] text-[#0B1B3A] group-hover:text-[#0B2D6B]">
                      {featuredFlyer.title}
                    </h3>
                    <p className="text-[13px] leading-[19px] text-[#475B7A] line-clamp-2">
                      {featuredFlyer.summary}
                    </p>
                  </div>
                </Link>
              )}
            </div>
          )}

          {/* Remaining Bulletin Items */}
          {remaining.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[16px]">
              {remaining.map((memo) => (
                <article
                  key={memo.id}
                  className="bg-white border border-[#DCE4F0] rounded-[15px] overflow-hidden flex flex-col justify-between card-lift"
                >
                  <div>
                    {memo.file_type === 'image' && memo.file_url ? (
                      <Link to={`/memos/${memo.id}`} className="block h-44 bg-[#071F4A] overflow-hidden">
                        <img
                          src={memo.file_url}
                          alt={memo.title}
                          className="w-full h-full object-cover hover:scale-[1.03] transition duration-300"
                        />
                      </Link>
                    ) : (
                      <div className="px-6 pt-5 flex items-center justify-between">
                        <div className="w-9 h-9 rounded-[9px] bg-[#E8EFFA] text-[#0B2D6B] flex items-center justify-center">
                          <FileText className="w-4 h-4" />
                        </div>
                        {memo.is_pinned === 1 && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8F6B0B] bg-[#FBF3D5] px-2.5 py-0.5 rounded-full">
                            <Pin className="w-3 h-3" /> Pinned
                          </span>
                        )}
                      </div>
                    )}

                    <div className="p-6 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#E8EFFA] text-[#0B2D6B]">
                          {memo.category}
                        </span>
                        <span className="text-[12px] text-[#475B7A]">{memo.published_date}</span>
                      </div>
                      <h3 className="font-bold text-[18px] leading-snug text-[#0B1B3A]">
                        {memo.title}
                      </h3>
                      <p className="text-[13px] text-[#475B7A] line-clamp-3 leading-relaxed">
                        {memo.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 py-3.5 bg-[#F5F7FB] border-t border-[#DCE4F0] flex items-center justify-between gap-2 text-[12px]">
                    <Link
                      to={`/memos/${memo.id}`}
                      className="font-semibold text-[#0B2D6B] hover:underline"
                    >
                      Read details ↗
                    </Link>
                    {memo.file_url && (
                      <a
                        href={memo.file_url}
                        download={memo.file_name || true}
                        className="inline-flex items-center gap-1 font-semibold text-[#8F6B0B] hover:underline"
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

      <div className="bg-[#E8EFFA] rounded-[9px] px-[16px] py-[12px] text-[13px] font-medium text-[#475B7A]">
        Official RUNSA memos and flyers are published directly from the Secretariat Admin workspace.
      </div>
    </div>
  );
}
