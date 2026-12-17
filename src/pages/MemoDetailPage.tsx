import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { api } from '../api';
import type { MemoItem } from '../types';

export function MemoDetailPage() {
  const { id } = useParams();
  const [memo, setMemo] = useState<MemoItem | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api
      .getMemo(id)
      .then(setMemo)
      .catch((err) => setError(err instanceof Error ? err.message : 'Memo not found'));
  }, [id]);

  if (error) {
    return (
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-6">
        <Link
          to="/memos"
          className="inline-block bg-white border border-[#DCE4F0] px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B]"
        >
          ←  Back to bulletin
        </Link>
        <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-8 text-[#475B7A]">
          {error}
        </div>
      </div>
    );
  }

  if (!memo) {
    return (
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-16 text-center text-[#475B7A]">
        Loading memo...
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-[25px] animate-page-enter">
      <Link
        to="/memos"
        className="inline-block bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B] transition"
      >
        ←  Back to bulletin
      </Link>

      <div className="space-y-[8px]">
        <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] uppercase tracking-wide">
          {memo.category}  /  {memo.reference_code || 'RUNSA BULLETIN'}
        </p>
        <h1 className="font-bold text-[36px] sm:text-[52px] leading-[1.1] tracking-[-1.56px] text-[#0B1B3A]">
          {memo.title}
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A]">
          Issued by {memo.issued_by} · {memo.published_date}
        </p>
      </div>

      {/* Memo Document Card (matches Figma Memo preview) */}
      <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] sm:p-8 space-y-[16px]">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#EEF2F8]">
          <p className="font-bold text-[17px] text-[#0B1B3A]">
            Redeemer’s University Students’ Association (RUNSA)
          </p>
          <span className="bg-[#E8EFFA] px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B] uppercase">
            {memo.category}
          </span>
        </div>

        <h2 className="font-bold text-[24px] sm:text-[26px] text-[#0B1B3A]">{memo.title}</h2>

        <p className="text-[16px] leading-[25px] text-[#475B7A] whitespace-pre-line">
          {memo.summary}
        </p>

        {memo.file_type === 'image' && memo.file_url && (
          <div className="rounded-[12px] overflow-hidden border border-[#DCE4F0] bg-[#F5F7FB] p-3">
            <img
              src={memo.file_url}
              alt={memo.title}
              className="max-h-[540px] mx-auto rounded-[8px]"
            />
          </div>
        )}

        {memo.file_type === 'pdf' && memo.file_url && (
          <iframe
            src={memo.file_url}
            title={memo.title}
            className="w-full h-[540px] rounded-[12px] border border-[#DCE4F0]"
          />
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/events"
            className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[13px] px-[14px] py-[10px] rounded-[9px] transition"
          >
            View campus events ↗
          </Link>
          {memo.file_url && (
            <a
              href={memo.file_url}
              download={memo.file_name || true}
              className="inline-flex items-center gap-2 bg-[#E8EFFA] hover:bg-[#d8e5fa] text-[#0B2D6B] font-semibold text-[13px] px-[14px] py-[10px] rounded-[9px] transition"
            >
              <Download className="w-4 h-4" />
              Download attachment
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
