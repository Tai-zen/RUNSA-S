import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Calendar, Camera, ChevronLeft, ChevronRight, Image as ImageIcon, Plus, Trash2, Upload, X } from 'lucide-react';
import { api, tryDirectSupabaseUpload } from '../api';
import { prepareFileForUpload } from '../utils/imageUpload';
import type { GalleryItem } from '../types';

const GALLERY_CATEGORIES = [
  'All',
  'Campus Life',
  'RUNSA Week',
  'Leadership',
  'Sports',
  'Academics & Research',
];

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr.replace(/-/g, ' ');
  return dt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function GalleryPage({ isAdmin = false }: { isAdmin?: boolean }) {
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [brokenImages, setBrokenImages] = useState<Set<number>>(() => new Set());

  // Admin upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Campus Life');
  const [caption, setCaption] = useState('');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [photographer, setPhotographer] = useState('RUNSA Media');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getGallery();
      setItems(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  const filtered = useMemo(() => {
    if (category === 'All') return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filtered.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, filtered.length]);

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!imageFile) {
      setUploadError('Please select an image file to upload.');
      return;
    }
    setUploadError('');
    setSubmitting(true);
    try {
      const preparedImg = await prepareFileForUpload(imageFile);
      const directUrl = await tryDirectSupabaseUpload(preparedImg, 'gallery');

      if (directUrl) {
        await api.createGalleryItem({
          title: title.trim(),
          category: formCategory,
          caption: caption.trim(),
          event_date: eventDate,
          photographer: photographer.trim() || 'RUNSA Media',
          image_url: directUrl,
        });
      } else {
        const fd = new FormData();
        fd.append('title', title.trim());
        fd.append('category', formCategory);
        fd.append('caption', caption.trim());
        fd.append('event_date', eventDate);
        fd.append('photographer', photographer.trim() || 'RUNSA Media');
        fd.append('image', preparedImg);
        await api.createGalleryItem(fd);
      }
      setTitle('');
      setCaption('');
      setImageFile(null);
      setUploadOpen(false);
      await loadGallery();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteGalleryItem(id);
    setLightboxIndex(null);
    await loadGallery();
  };

  const activeItem = lightboxIndex !== null ? filtered[lightboxIndex] || null : null;

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
            Student Association · Media Archive
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
            Campus gallery
          </h1>
          <p className="text-[15px] text-[var(--text-secondary)] font-light max-w-2xl">
            Moments from student governance, cultural celebrations, athletics, and academic life at Redeemer’s University.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add photo</span>
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setLightboxIndex(null);
            }}
            className={`px-4 py-2 rounded-xl text-[11px] uppercase tracking-[0.16em] transition cursor-pointer ${
              category === cat
                ? 'bg-[var(--accent-deep)] text-white shadow-sm'
                : 'bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      {loading ? (
        <div className="py-14 text-center text-[var(--text-muted)] text-sm">Loading campus gallery...</div>
      ) : filtered.length === 0 ? (
        <div className="obsidian-surface p-12 text-center text-[var(--text-muted)]">
          No gallery photos found in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item, idx) => {
            const isBroken = brokenImages.has(item.id);
            return (
              <article
                key={item.id}
                onClick={() => setLightboxIndex(idx)}
                className="group obsidian-surface overflow-hidden flex flex-col card-lift cursor-pointer"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#03163b]">
                  {item.image_url && !isBroken ? (
                    <img
                      src={item.image_url}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={() => setBrokenImages((prev) => new Set(prev).add(item.id))}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#f8fafc]/50 bg-gradient-to-br from-[#0b4197] to-[#03163b]">
                      <ImageIcon className="w-8 h-8 text-[#e3b83e]/75" />
                      <span className="text-[11px] uppercase tracking-[0.16em]">Campus Photo</span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#03163b]/85 via-transparent to-transparent pointer-events-none" />
                  <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-lg bg-[#03163b]/85 backdrop-blur-md text-[10px] uppercase tracking-[0.16em] text-[#e3b83e]">
                    {item.category}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
                      {item.title}
                    </h2>
                    {item.caption && (
                      <p className="text-[13px] leading-[1.6] text-[var(--text-secondary)] line-clamp-2 font-light">
                        {item.caption}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1 text-[11.5px] text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Camera className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                      <span className="truncate">{item.photographer || 'RUNSA Media'}</span>
                    </span>
                    {item.event_date && (
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        <Calendar className="w-3.5 h-3.5 text-[var(--gold)]" />
                        <span>{formatDisplayDate(item.event_date)}</span>
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="obsidian-surface px-5 py-3.5 text-[12.5px] text-[var(--text-muted)]">
        Campus photography and event highlights are curated by the RUNSA Media &amp; Publicity Directorate.
      </div>

      {/* Lightbox Modal */}
      {activeItem && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div className="w-full max-w-[920px] rounded-3xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--hairline)]">
              <span className="text-[10.5px] uppercase tracking-[0.2em] text-[var(--gold)] font-medium">
                {activeItem.category}
                {activeItem.event_date ? ` · ${formatDisplayDate(activeItem.event_date)}` : ''}
              </span>

              <div className="flex items-center gap-2">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => handleDelete(activeItem.id)}
                    aria-label="Delete photo"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-300 text-[11px] uppercase tracking-[0.14em] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close lightbox"
                  className="w-8 h-8 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative bg-[#03163b] aspect-[16/9] w-full flex items-center justify-center overflow-hidden">
              {activeItem.image_url && !brokenImages.has(activeItem.id) ? (
                <img
                  src={activeItem.image_url}
                  alt={activeItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <ImageIcon className="w-12 h-12 text-[#f8fafc]/35" />
              )}

              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : (prev - 1 + filtered.length) % filtered.length
                      )
                    }
                    aria-label="Previous photo"
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#03163b]/85 hover:bg-[#0f52ba] text-[#f8fafc] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : (prev + 1) % filtered.length
                      )
                    }
                    aria-label="Next photo"
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#03163b]/85 hover:bg-[#0f52ba] text-[#f8fafc] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-6 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[var(--text-primary)]">
                  {activeItem.title}
                </h2>
                <span className="text-[12px] text-[var(--text-muted)]">
                  {activeItem.photographer || 'RUNSA Media'}
                </span>
              </div>
              {activeItem.caption && (
                <p className="text-[14px] leading-[1.65] text-[var(--text-secondary)] font-light">
                  {activeItem.caption}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Upload Photo Modal */}
      {uploadOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setUploadOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
        >
          <div className="w-full max-w-[520px] rounded-3xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)]">Upload gallery photo</h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="w-8 h-8 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] text-[var(--text-secondary)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 text-[12.5px]">
                {uploadError}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Title *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cultural Parade Highlights"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    Category
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-select)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] outline-none"
                  >
                    {GALLERY_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    Date
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Photographer / Unit
                </label>
                <input
                  value={photographer}
                  onChange={(e) => setPhotographer(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Caption
                </label>
                <textarea
                  rows={2}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] outline-none"
                />
              </div>

              <label className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[12.5px] text-[var(--text-secondary)] cursor-pointer">
                <Upload className="w-4 h-4 text-[var(--accent)]" />
                <span className="truncate">
                  {imageFile ? imageFile.name : 'Choose image file (PNG, JPG, WEBP)'}
                </span>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[12px] text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-[12px] text-white font-medium cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Uploading...' : 'Publish photo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
