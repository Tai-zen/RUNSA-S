import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? path.join('/tmp', 'runsa-data') : path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = IS_VERCEL ? path.join('/tmp', 'runsa-uploads') : path.resolve(process.cwd(), 'uploads');

let sqliteInstance: DatabaseSyncType | null = null;

function initLocalDb(): DatabaseSyncType {
  if (sqliteInstance) return sqliteInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  // Loaded lazily so Vercel/serverless environments using Supabase never load node:sqlite or write to disk
  const require = createRequire(import.meta.url);
  const { DatabaseSync } = require('node:sqlite') as { DatabaseSync: typeof DatabaseSyncType };

  const DB_PATH = path.join(DATA_DIR, 'runsa.db');
  const instance = new DatabaseSync(DB_PATH);

  instance.exec('PRAGMA journal_mode = WAL;');
  instance.exec('PRAGMA foreign_keys = ON;');

  instance.exec(`
  CREATE TABLE IF NOT EXISTS association_info (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    acronym TEXT NOT NULL,
    university_name TEXT NOT NULL,
    motto TEXT NOT NULL,
    established_year TEXT NOT NULL,
    current_session TEXT NOT NULL,
    hero_headline TEXT NOT NULL,
    hero_subheadline TEXT NOT NULL,
    announcement_banner TEXT NOT NULL,
    about_summary TEXT NOT NULL,
    history TEXT NOT NULL,
    mission TEXT NOT NULL,
    vision TEXT NOT NULL,
    governance_structure TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    secretariat_address TEXT NOT NULL,
    office_hours TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS executives (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    position TEXT NOT NULL,
    tenure_type TEXT NOT NULL CHECK (tenure_type IN ('current', 'past')),
    session_year TEXT NOT NULL,
    faculty TEXT NOT NULL,
    department TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT '400 Level',
    bio TEXT NOT NULL DEFAULT '',
    manifesto_quote TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    photo_url TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 10,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS programmes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    faculty TEXT NOT NULL,
    degree_type TEXT NOT NULL DEFAULT 'Undergraduate',
    duration TEXT NOT NULL DEFAULT '4 Years',
    accreditation_status TEXT NOT NULL DEFAULT 'NUC Full Accreditation',
    utme_requirements TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    career_prospects TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS memos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    reference_code TEXT NOT NULL DEFAULT '',
    issued_by TEXT NOT NULL,
    summary TEXT NOT NULL,
    file_url TEXT NOT NULL DEFAULT '',
    file_name TEXT NOT NULL DEFAULT '',
    file_type TEXT NOT NULL DEFAULT 'none',
    is_pinned INTEGER NOT NULL DEFAULT 0,
    published_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    event_date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL DEFAULT '',
    venue TEXT NOT NULL,
    organizer TEXT NOT NULL,
    description TEXT NOT NULL,
    banner_url TEXT NOT NULL DEFAULT '',
    is_featured INTEGER NOT NULL DEFAULT 0,
    rsvp_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tracking_code TEXT UNIQUE NOT NULL,
    student_name TEXT NOT NULL DEFAULT 'Anonymous',
    matric_number TEXT NOT NULL DEFAULT '',
    student_email TEXT NOT NULL DEFAULT '',
    faculty TEXT NOT NULL DEFAULT '',
    is_anonymous INTEGER NOT NULL DEFAULT 0,
    category TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'Medium',
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    location TEXT NOT NULL DEFAULT '',
    attachment_url TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Review', 'Resolved', 'Closed')),
    admin_response TEXT NOT NULL DEFAULT '',
    responded_at TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS campus_landmarks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    description TEXT NOT NULL,
    hours TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS gallery_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Campus Life',
    caption TEXT NOT NULL DEFAULT '',
    event_date TEXT NOT NULL DEFAULT '',
    photographer TEXT NOT NULL DEFAULT 'RUNSA Media',
    image_url TEXT NOT NULL,
    is_featured INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin')),
    password_hash TEXT NOT NULL,
    notify_complaints INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_sign_in_at TEXT NOT NULL DEFAULT ''
  );
`);

  sqliteInstance = instance;
  return instance;
}

export const db = new Proxy({} as DatabaseSyncType, {
  get(_target, prop) {
    const instance = initLocalDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export { UPLOADS_DIR, DATA_DIR };
