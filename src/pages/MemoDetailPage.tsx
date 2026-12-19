import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { api } from '../api';
import type { MemoItem } from '../types';

function formatDisplayDate(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr.replace(/-/g, ' ');
  return dt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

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
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6">
        <Link
          to="/memos"
          className="inline-block rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2 text-[12px] uppercase tracking-[0.14em] text-[var(--text-primary)] transition"
        >
          ← Back to bulletin
        </Link>
        <div className="obsidian-surface p-8 text-[var(--text-muted)]">{error}</div>
      </div>
    );
  }

  if (!memo) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-20 text-center text-[var(--text-muted)]">
        Loading memo...
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <Link
        to="/memos"
        className="inline-block rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2 text-[12px] uppercase tracking-[0.14em] text-[var(--text-primary)] transition"
      >
        ← Back to bulletin
      </Link>

      <div className="space-y-2 max-w-4xl">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
          {memo.category} · {memo.reference_code || 'RUNSA BULLETIN'}
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
          {memo.title}
        </h1>
        <p className="text-[14px] text-[var(--text-muted)]">
          Issued by {memo.issued_by} · {formatDisplayDate(memo.published_date)}
        </p>
      </div>

      <div className="obsidian-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-[var(--hairline)]">
          <p className="font-serif-editorial text-xl text-[var(--text-primary)]">
            Redeemer’s University Students’ Association (RUNSA)
          </p>
          <span className="rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] uppercase tracking-[0.16em] text-[var(--accent)] font-medium">
            {memo.category}
          </span>
        </div>

        <h2 className="font-serif-editorial text-3xl text-[var(--text-primary)]">{memo.title}</h2>

        <p className="text-[15px] leading-[1.7] text-[var(--text-secondary)] whitespace-pre-line font-light">
          {memo.summary}
        </p>

        {memo.file_type === 'image' && memo.file_url && (
          <div className="rounded-xl bg-[var(--surface-elevated)] border border-[var(--hairline)] p-3 overflow-hidden">
            <img src={memo.file_url} alt={memo.title} className="max-h-[540px] mx-auto rounded-lg" />
          </div>
        )}

        {memo.file_type === 'pdf' && memo.file_url && (
          <iframe
            src={memo.file_url}
            title={memo.title}
            className="w-full h-[540px] rounded-xl bg-white border border-[var(--hairline)]"
          />
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/events"
            className="rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[12px] uppercase tracking-[0.14em] font-semibold px-4 py-2.5 transition shadow-sm"
          >
            View campus events ↗
          </Link>
          {memo.file_url && (
            <a
              href={memo.file_url}
              download={memo.file_name || true}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--gold-soft)] hover:opacity-90 text-[var(--gold)] text-[12px] uppercase tracking-[0.14em] font-semibold px-4 py-2.5 transition"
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
