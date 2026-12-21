import { useEffect, useMemo, useState } from 'react';
import { List, Plus } from 'lucide-react';
import type { EventItem, GalleryItem } from '../types';

export const DEFAULT_GALLERY_TOPICS = [
  'Campus Life',
  'RUNSA Week',
  'Leadership',
  'Sports',
  'Academics & Research',
];

const CUSTOM_SENTINEL = '__runsa_custom_topic__';

export function normalizeTopicKey(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export interface GalleryTopicOptions {
  eventTitles: string[];
  existingTopics: string[];
  defaultTopics: string[];
  allValues: string[];
}

export function collectGalleryTopicOptions(
  galleryItems: Pick<GalleryItem, 'category'>[],
  events: Pick<EventItem, 'title'>[]
): GalleryTopicOptions {
  const seen = new Set<string>();
  const register = (raw: string): string | null => {
    const clean = raw.trim().replace(/\s+/g, ' ');
    if (!clean) return null;
    const key = normalizeTopicKey(clean);
    if (seen.has(key)) return null;
    seen.add(key);
    return clean;
  };

  const eventTitles: string[] = [];
  for (const ev of events) {
    const val = register(ev.title || '');
    if (val) eventTitles.push(val);
  }

  const defaultTopics: string[] = [];
  for (const topic of DEFAULT_GALLERY_TOPICS) {
    const val = register(topic);
    if (val) defaultTopics.push(val);
  }

  const existingTopics: string[] = [];
  for (const item of galleryItems) {
    const val = register(item.category || '');
    if (val) existingTopics.push(val);
  }

  return {
    eventTitles,
    existingTopics,
    defaultTopics,
    allValues: [...eventTitles, ...existingTopics, ...defaultTopics],
  };
}

export interface GallerySection {
  key: string;
  name: string;
  items: GalleryItem[];
  latestDate: string;
  earliestDate: string;
  featuredCount: number;
}

export function buildGallerySections(items: GalleryItem[]): GallerySection[] {
  const map = new Map<string, GallerySection>();

  for (const item of items) {
    const cleanName = (item.category || '').trim().replace(/\s+/g, ' ') || 'Campus Life';
    const key = normalizeTopicKey(cleanName);
    let section = map.get(key);
    if (!section) {
      section = {
        key,
        name: cleanName,
        items: [],
        latestDate: item.event_date || '',
        earliestDate: item.event_date || '',
        featuredCount: 0,
      };
      map.set(key, section);
    }
    section.items.push(item);
    if (item.is_featured === 1) section.featuredCount += 1;
    if (item.event_date) {
      if (!section.latestDate || item.event_date > section.latestDate) {
        section.latestDate = item.event_date;
      }
      if (!section.earliestDate || item.event_date < section.earliestDate) {
        section.earliestDate = item.event_date;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    if (b.featuredCount !== a.featuredCount) return b.featuredCount - a.featuredCount;
    if (a.latestDate !== b.latestDate) return b.latestDate.localeCompare(a.latestDate);
    if (b.items.length !== a.items.length) return b.items.length - a.items.length;
    return a.name.localeCompare(b.name);
  });
}

interface GalleryTopicFieldProps {
  value: string;
  onChange: (value: string) => void;
  galleryItems: Pick<GalleryItem, 'category'>[];
  events: Pick<EventItem, 'title'>[];
  selectClassName: string;
  inputClassName: string;
  placeholder?: string;
}

export function GalleryTopicField({
  value,
  onChange,
  galleryItems,
  events,
  selectClassName,
  inputClassName,
  placeholder = 'e.g., Convocation 2027 or Cultural Night',
}: GalleryTopicFieldProps) {
  const options = useMemo(
    () => collectGalleryTopicOptions(galleryItems, events),
    [galleryItems, events]
  );

  const normalizedValue = normalizeTopicKey(value);
  const matchingOption = options.allValues.find(
    (opt) => normalizeTopicKey(opt) === normalizedValue
  );

  const [customMode, setCustomMode] = useState(
    () => Boolean(value.trim()) && !matchingOption
  );

  useEffect(() => {
    if (!value.trim()) return;
    if (!matchingOption) {
      setCustomMode(true);
    }
  }, [value, matchingOption]);

  if (customMode) {
    return (
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${inputClassName} flex-1 min-w-0`}
        />
        <button
          type="button"
          onClick={() => {
            setCustomMode(false);
            if (!matchingOption) {
              onChange(options.defaultTopics[0] || options.allValues[0] || 'Campus Life');
            }
          }}
          title="Choose from existing topics or events"
          className="shrink-0 inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <List className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">List</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={matchingOption ?? options.allValues[0] ?? 'Campus Life'}
        onChange={(e) => {
          if (e.target.value === CUSTOM_SENTINEL) {
            setCustomMode(true);
            onChange('');
            return;
          }
          onChange(e.target.value);
        }}
        className={`${selectClassName} flex-1 min-w-0`}
      >
        {options.eventTitles.length > 0 && (
          <optgroup label="Campus Events">
            {options.eventTitles.map((title) => (
              <option key={`ev-${title}`} value={title}>
                {title}
              </option>
            ))}
          </optgroup>
        )}
        {options.existingTopics.length > 0 && (
          <optgroup label="Existing Albums / Topics">
            {options.existingTopics.map((topic) => (
              <option key={`ex-${topic}`} value={topic}>
                {topic}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Standard Topics">
          {options.defaultTopics.map((topic) => (
            <option key={`def-${topic}`} value={topic}>
              {topic}
            </option>
          ))}
        </optgroup>
        <option value={CUSTOM_SENTINEL}>+ New topic or event...</option>
      </select>
      <button
        type="button"
        onClick={() => {
          setCustomMode(true);
          onChange('');
        }}
        title="Create a new topic or event section"
        className="shrink-0 inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-subtle-hover)] border border-[var(--hairline)] text-[11px] uppercase tracking-[0.12em] text-[var(--accent)] transition-colors cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">New</span>
      </button>
    </div>
  );
}
