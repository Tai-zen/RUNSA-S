import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Layers,
  Plus,
  Shuffle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api, tryDirectSupabaseUpload } from '../api';
import { prepareFileForUpload } from '../utils/imageUpload';
import {
  buildGallerySections,
  GalleryTopicField,
  normalizeTopicKey,
  type GallerySection,
} from '../components/GalleryTopicField';
import type { EventItem, GalleryItem } from '../types';

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '';
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return dateStr.replace(/-/g, ' ');
  return dt.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

function shuffledCopy<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface GallerySectionCardProps {
  section: GallerySection;
  index: number;
  brokenImages: Set<number>;
  onImageError: (id: number) => void;
}

function GallerySectionCard({
  section,
  index,
  brokenImages,
  onImageError,
}: GallerySectionCardProps) {
  const validItems = useMemo(() => {
    const ok = section.items.filter((item) => item.image_url && !brokenImages.has(item.id));
    return ok.length > 1 ? shuffledCopy(ok) : ok;
  }, [section.items, brokenImages]);

  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    setActiveSlide(0);
  }, [validItems.length]);

  useEffect(() => {
    if (validItems.length <= 1) return;

    const intervalMs = 3600 + (index % 4) * 450;
    const startDelayMs = 900 + (index % 5) * 650;
    let intervalId: number | undefined;

    const timeoutId = window.setTimeout(() => {
      setActiveSlide((prev) => (prev + 1) % validItems.length);
      intervalId = window.setInterval(() => {
        setActiveSlide((prev) => (prev + 1) % validItems.length);
      }, intervalMs);
    }, startDelayMs);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [validItems.length, index]);

  const safeSlide = validItems.length > 0 ? activeSlide % validItems.length : 0;
  const dateLabel =
    section.earliestDate && section.latestDate && section.earliestDate !== section.latestDate
      ? `${formatDisplayDate(section.earliestDate)} – ${formatDisplayDate(section.latestDate)}`
      : formatDisplayDate(section.latestDate);

  const visibleDots = Math.min(validItems.length, 6);
  const activeDot =
    validItems.length <= 6
      ? safeSlide
      : Math.floor((safeSlide / validItems.length) * visibleDots);

  return (
    <Link
      to={`/gallery/${encodeURIComponent(section.name)}`}
      className="group obsidian-surface overflow-hidden flex flex-col card-lift cursor-pointer"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#03163b]">
        {validItems.length > 0 ? (
          validItems.map((item, slideIdx) => {
            const isActive = slideIdx === safeSlide;
            return (
              <img
                key={item.id}
                src={item.image_url}
                alt={isActive ? `${section.name} — ${item.title}` : ''}
                aria-hidden={!isActive}
                referrerPolicy="no-referrer"
                onError={() => onImageError(item.id)}
                className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
                  isActive
                    ? 'opacity-100 scale-100 group-hover:scale-105'
                    : 'opacity-0 scale-105 pointer-events-none'
                }`}
              />
            );
          })
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#f8fafc]/50 bg-gradient-to-br from-[#0b4197] to-[#03163b]">
            <ImageIcon className="w-8 h-8 text-[#e3b83e]/75" />
            <span className="text-[11px] uppercase tracking-[0.16em]">Album Preview</span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#03163b]/90 via-[#03163b]/20 to-transparent pointer-events-none" />

        {/* Top badges */}
        <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#03163b]/85 backdrop-blur-md text-[10px] uppercase tracking-[0.15em] text-[#e3b83e]">
            <Layers className="w-3 h-3" />
            <span>
              {section.items.length} {section.items.length === 1 ? 'photo' : 'photos'}
            </span>
          </span>

          {validItems.length > 1 && (
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#03163b]/75 backdrop-blur-md text-[9.5px] uppercase tracking-[0.14em] text-[#f8fafc]/85"
              title="Shuffling photos in this section"
            >
              <Shuffle className="w-3 h-3 text-[#e3b83e]" />
              <span>Slideshow</span>
            </span>
          )}
        </div>

        {/* Bottom slide indicator */}
        {validItems.length > 1 && (
          <div className="absolute bottom-3 right-3.5 flex items-center gap-1.5 pointer-events-none">
            {Array.from({ length: visibleDots }).map((_, dotIdx) => (
              <span
                key={dotIdx}
                className={`h-1.5 rounded-full transition-all duration-500 ${
                  dotIdx === activeDot
                    ? 'w-4 bg-[#e3b83e]'
                    : 'w-1.5 bg-[#f8fafc]/45'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
        <h2 className="font-serif-editorial text-2xl text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors">
          {section.name}
        </h2>

        <div className="flex items-center justify-between gap-3 pt-1 text-[11.5px]">
          {dateLabel ? (
            <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)] truncate">
              <Calendar className="w-3.5 h-3.5 text-[var(--gold)] shrink-0" />
              <span className="truncate">{dateLabel}</span>
            </span>
          ) : (
            <span />
          )}

          <span className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.15em] text-[var(--accent)] font-medium shrink-0 group-hover:translate-x-0.5 transition-transform">
            <span>Explore</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function GalleryPage({ isAdmin = false }: { isAdmin?: boolean }) {
  const { topic: rawTopicParam } = useParams<{ topic?: string }>();
  const navigate = useNavigate();

  const decodedTopic = useMemo(() => {
    if (!rawTopicParam) return null;
    try {
      return decodeURIComponent(rawTopicParam);
    } catch {
      return rawTopicParam;
    }
  }, [rawTopicParam]);

  const [items, setItems] = useState<GalleryItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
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

  const handleImageError = useCallback((id: number) => {
    setBrokenImages((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const [galleryData, eventsData] = await Promise.all([
        api.getGallery(),
        api.getEvents().catch(() => [] as EventItem[]),
      ]);
      setItems(galleryData);
      setEvents(eventsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  useEffect(() => {
    setLightboxIndex(null);
  }, [decodedTopic]);

  const sections = useMemo(() => buildGallerySections(items), [items]);

  const activeSection = useMemo(() => {
    if (!decodedTopic) return null;
    const key = normalizeTopicKey(decodedTopic);
    return sections.find((sec) => sec.key === key) || null;
  }, [sections, decodedTopic]);

  const sectionItems = activeSection?.items ?? [];

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + sectionItems.length) % sectionItems.length
        );
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % sectionItems.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, sectionItems.length]);

  const openUploadModal = (defaultTopic?: string) => {
    setFormCategory(defaultTopic || activeSection?.name || decodedTopic || 'Campus Life');
    setUploadError('');
    setUploadOpen(true);
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!imageFile) {
      setUploadError('Please select an image file to upload.');
      return;
    }
    const cleanCategory = formCategory.trim().replace(/\s+/g, ' ');
    if (!cleanCategory) {
      setUploadError('Please choose or enter a topic or event for this photo.');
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
          category: cleanCategory,
          caption: caption.trim(),
          event_date: eventDate,
          photographer: photographer.trim() || 'RUNSA Media',
          image_url: directUrl,
        });
      } else {
        const fd = new FormData();
        fd.append('title', title.trim());
        fd.append('category', cleanCategory);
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
    const remainingCount = sectionItems.length - 1;
    await api.deleteGalleryItem(id);
    setLightboxIndex(null);
    await loadGallery();
    if (decodedTopic && remainingCount <= 0) {
      navigate('/gallery');
    }
  };

  const activeItem = lightboxIndex !== null ? sectionItems[lightboxIndex] || null : null;

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-6 animate-fade-in">
      {/* SECTION EXPLORER VIEW (/gallery/:topic) */}
      {decodedTopic ? (
        <>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to="/gallery"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface-card-strong)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline-strong)] px-4 py-2 text-[11px] uppercase tracking-[0.16em] text-[var(--text-primary)] transition-colors shadow-sm"
              >
                <ArrowLeft className="w-4 h-4 text-[var(--accent)]" />
                <span>Back to gallery</span>
              </Link>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => openUploadModal(activeSection?.name || decodedTopic)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add photo to section</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
                Campus Gallery · {activeSection ? `${activeSection.items.length} ${activeSection.items.length === 1 ? 'Photo' : 'Photos'}` : 'Collection'}
              </p>
              <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
                {activeSection?.name || decodedTopic}
              </h1>
              <p className="text-[15px] text-[var(--text-secondary)] font-light max-w-2xl">
                {activeSection?.latestDate
                  ? `Curated photography from ${activeSection.name}${
                      activeSection.earliestDate && activeSection.earliestDate !== activeSection.latestDate
                        ? ` · ${formatDisplayDate(activeSection.earliestDate)} – ${formatDisplayDate(activeSection.latestDate)}`
                        : ` · ${formatDisplayDate(activeSection.latestDate)}`
                    }. Click any photo to view full size.`
                  : 'Browse every photo uploaded under this topic or event.'}
              </p>
            </div>
          </div>

          {/* Quick section switcher */}
          {sections.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/gallery"
                className="px-3.5 py-2 rounded-xl text-[11px] uppercase tracking-[0.15em] bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)] transition"
              >
                All sections
              </Link>
              {sections.map((sec) => {
                const isCurrent = activeSection?.key === sec.key;
                return (
                  <Link
                    key={sec.key}
                    to={`/gallery/${encodeURIComponent(sec.name)}`}
                    className={`px-3.5 py-2 rounded-xl text-[11px] uppercase tracking-[0.15em] transition ${
                      isCurrent
                        ? 'bg-[var(--accent-deep)] text-white shadow-sm'
                        : 'bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[var(--text-muted)] hover:bg-[var(--surface-subtle-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {sec.name} ({sec.items.length})
                  </Link>
                );
              })}
            </div>
          )}

          {/* Photos inside the selected section */}
          {loading ? (
            <div className="py-14 text-center text-[var(--text-muted)] text-sm">Loading section photos...</div>
          ) : sectionItems.length === 0 ? (
            <div className="obsidian-surface p-12 text-center space-y-4">
              <p className="text-[var(--text-muted)] text-[14px]">
                No photos were found in this section yet.
              </p>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.16em] px-5 py-2.5 transition"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to gallery</span>
              </Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {sectionItems.map((item, idx) => {
                  const isBroken = brokenImages.has(item.id);
                  return (
                    <article
                      key={item.id}
                      onClick={() => setLightboxIndex(idx)}
                      className="group obsidian-surface overflow-hidden card-lift cursor-pointer"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#03163b]">
                        {item.image_url && !isBroken ? (
                          <img
                            src={item.image_url}
                            alt={activeSection?.name || decodedTopic}
                            referrerPolicy="no-referrer"
                            onError={() => handleImageError(item.id)}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-[#f8fafc]/50 bg-gradient-to-br from-[#0b4197] to-[#03163b]">
                            <ImageIcon className="w-8 h-8 text-[#e3b83e]/75" />
                            <span className="text-[11px] uppercase tracking-[0.16em]">Campus Photo</span>
                          </div>
                        )}
                        {item.is_featured === 1 && (
                          <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-lg bg-[#e3b83e] text-[#03163b] text-[10px] uppercase tracking-[0.16em] font-semibold">
                            Featured
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="pt-2 flex justify-start">
                <Link
                  to="/gallery"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] px-4 py-2.5 text-[11px] uppercase tracking-[0.16em] text-[var(--text-primary)] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 text-[var(--accent)]" />
                  <span>Back to all gallery sections</span>
                </Link>
              </div>
            </>
          )}
        </>
      ) : (
        /* INITIAL GALLERY SECTIONS OVERVIEW (/gallery) */
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-[10.5px] uppercase tracking-[0.22em] text-[var(--gold)]">
                Student Association · Media Archive
              </p>
              <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-[var(--text-primary)]">
                Campus gallery
              </h1>
              <p className="text-[15px] text-[var(--text-secondary)] font-light max-w-2xl">
                Explore photo collections grouped by campus topic and event. Click any collection thumbnail to open and browse every photo inside.
              </p>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => openUploadModal()}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-deep)] hover:bg-[var(--accent)] text-white text-[11px] uppercase tracking-[0.16em] px-4 py-2.5 transition cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add photo</span>
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-14 text-center text-[var(--text-muted)] text-sm">Loading campus gallery...</div>
          ) : sections.length === 0 ? (
            <div className="obsidian-surface p-12 text-center text-[var(--text-muted)]">
              No gallery collections have been published yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {sections.map((section, index) => (
                <GallerySectionCard
                  key={section.key}
                  section={section}
                  index={index}
                  brokenImages={brokenImages}
                  onImageError={handleImageError}
                />
              ))}
            </div>
          )}
        </>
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
                {sectionItems.length > 1 && lightboxIndex !== null
                  ? ` · ${lightboxIndex + 1} / ${sectionItems.length}`
                  : ''}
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

              {sectionItems.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : (prev - 1 + sectionItems.length) % sectionItems.length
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
                        prev === null ? 0 : (prev + 1) % sectionItems.length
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

            {(activeItem.caption || activeItem.photographer) && (
              <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                {activeItem.caption ? (
                  <p className="text-[14px] leading-[1.6] text-[var(--text-secondary)] font-light">
                    {activeItem.caption}
                  </p>
                ) : (
                  <span />
                )}
                {activeItem.photographer && (
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] shrink-0">
                    <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{activeItem.photographer}</span>
                  </span>
                )}
              </div>
            )}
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
          <div className="w-full max-w-[540px] rounded-3xl bg-[var(--surface-card-strong)] border border-[var(--hairline)] p-6 space-y-5 shadow-2xl">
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
                  Photo note / label (optional)
                </label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Optional internal note (not shown on grid)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                  Topic or Event *
                </label>
                <GalleryTopicField
                  value={formCategory}
                  onChange={setFormCategory}
                  galleryItems={items}
                  events={events}
                  selectClassName="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-select)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] outline-none"
                  inputClassName="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--hairline)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
