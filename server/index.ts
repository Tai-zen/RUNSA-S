import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { db, UPLOADS_DIR } from './db.ts';
import { seedDatabase } from './seed.ts';

seedDatabase();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@runsa.run.edu.ng';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'RUNSA-Admin-2026';
const SESSION_SECRET = process.env.SESSION_SECRET || 'runsa-redeemers-ede-secret-key-2026';

app.use(express.json({ limit: '4mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Multer configuration for memos, flyers, event banners, executive photos, and complaint attachments
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .slice(0, 40);
    const unique = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    cb(null, `${base || 'file'}-${unique}${ext}`);
  },
});

const allowedExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.pdf']);

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(ext)) {
      cb(new Error('Unsupported file type. Allowed: PNG, JPG, WEBP, SVG, PDF.'));
      return;
    }
    cb(null, true);
  },
});

// HMAC token helpers
function createToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 24 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined): { email: string; role: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return { email: data.email, role: data.role };
  } catch {
    return null;
  }
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7);
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const match = cookieHeader
      .split(';')
      .map((c) => c.trim())
      .find((c) => c.startsWith('runsa_admin_token='));
    if (match) return decodeURIComponent(match.split('=')[1] || '');
  }
  return undefined;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const user = verifyToken(extractToken(req));
  if (!user) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  next();
}

function detectFileType(filename: string): 'pdf' | 'image' | 'none' {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.pdf') return 'pdf';
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext)) return 'image';
  return 'none';
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'RUNSA Portal API' });
});

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  const validPassword =
    password === ADMIN_PASSWORD || (!process.env.ADMIN_PASSWORD && password === 'RUNSAAdmin2026');
  if (
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    email.trim().toLowerCase() !== ADMIN_EMAIL.toLowerCase() ||
    !validPassword
  ) {
    res.status(401).json({ error: 'Invalid admin email or password.' });
    return;
  }
  const token = createToken(ADMIN_EMAIL);
  res.setHeader(
    'Set-Cookie',
    `runsa_admin_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400`
  );
  res.json({ authenticated: true, email: ADMIN_EMAIL, token });
});

app.post('/api/auth/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'runsa_admin_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ authenticated: false });
});

app.get('/api/auth/me', (req, res) => {
  const user = verifyToken(extractToken(req));
  if (!user) {
    res.json({ authenticated: false });
    return;
  }
  res.json({ authenticated: true, email: user.email });
});

// Association Info
app.get('/api/association', (_req, res) => {
  const info = db.prepare('SELECT * FROM association_info WHERE id = 1').get() as Record<string, unknown>;
  let governance: unknown[] = [];
  try {
    governance = JSON.parse(String(info.governance_structure || '[]'));
  } catch {
    governance = [];
  }
  res.json({ ...info, governance_structure: governance });
});

app.put('/api/association', requireAdmin, (req, res) => {
  const body = req.body ?? {};
  const existing = db.prepare('SELECT * FROM association_info WHERE id = 1').get() as Record<string, unknown>;
  const governanceStr = Array.isArray(body.governance_structure)
    ? JSON.stringify(body.governance_structure)
    : String(existing.governance_structure);

  db.prepare(`
    UPDATE association_info SET
      name = ?, acronym = ?, university_name = ?, motto = ?, established_year = ?,
      current_session = ?, hero_headline = ?, hero_subheadline = ?, announcement_banner = ?,
      about_summary = ?, history = ?, mission = ?, vision = ?, governance_structure = ?,
      contact_email = ?, contact_phone = ?, secretariat_address = ?, office_hours = ?,
      updated_at = datetime('now')
    WHERE id = 1
  `).run(
    body.name ?? existing.name,
    body.acronym ?? existing.acronym,
    body.university_name ?? existing.university_name,
    body.motto ?? existing.motto,
    body.established_year ?? existing.established_year,
    body.current_session ?? existing.current_session,
    body.hero_headline ?? existing.hero_headline,
    body.hero_subheadline ?? existing.hero_subheadline,
    body.announcement_banner ?? existing.announcement_banner,
    body.about_summary ?? existing.about_summary,
    body.history ?? existing.history,
    body.mission ?? existing.mission,
    body.vision ?? existing.vision,
    governanceStr,
    body.contact_email ?? existing.contact_email,
    body.contact_phone ?? existing.contact_phone,
    body.secretariat_address ?? existing.secretariat_address,
    body.office_hours ?? existing.office_hours
  );

  const updated = db.prepare('SELECT * FROM association_info WHERE id = 1').get() as Record<string, unknown>;
  res.json({
    ...updated,
    governance_structure: JSON.parse(String(updated.governance_structure || '[]')),
  });
});

// Executives (current & past)
app.get('/api/executives', (req, res) => {
  const tenure = req.query.tenure as string | undefined;
  const session = req.query.session as string | undefined;

  let query = 'SELECT * FROM executives WHERE 1=1';
  const params: string[] = [];

  if (tenure === 'current' || tenure === 'past') {
    query += ' AND tenure_type = ?';
    params.push(tenure);
  }
  if (session && session !== 'all') {
    query += ' AND session_year = ?';
    params.push(session);
  }

  query += ' ORDER BY tenure_type ASC, session_year DESC, display_order ASC, id ASC';
  const rows = db.prepare(query).all(...params);
  res.json(rows);
});

app.post('/api/executives', requireAdmin, upload.single('photo'), (req, res) => {
  const {
    full_name,
    position,
    tenure_type = 'current',
    session_year = '2025/2026',
    faculty = '',
    department = '',
    level = '400 Level',
    bio = '',
    manifesto_quote = '',
    email = '',
    display_order = '10',
  } = req.body ?? {};

  if (!full_name || !position) {
    res.status(400).json({ error: 'Full name and position are required.' });
    return;
  }

  const photoUrl = req.file ? `/uploads/${req.file.filename}` : String(req.body?.photo_url || '');
  const result = db.prepare(`
    INSERT INTO executives (
      full_name, position, tenure_type, session_year, faculty, department, level,
      bio, manifesto_quote, email, photo_url, display_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    full_name,
    position,
    tenure_type === 'past' ? 'past' : 'current',
    session_year,
    faculty,
    department,
    level,
    bio,
    manifesto_quote,
    email,
    photoUrl,
    Number(display_order) || 10
  );

  const created = db.prepare('SELECT * FROM executives WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

app.put('/api/executives/:id', requireAdmin, upload.single('photo'), (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM executives WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Executive not found.' });
    return;
  }

  const b = req.body ?? {};
  const photoUrl = req.file ? `/uploads/${req.file.filename}` : String(b.photo_url ?? existing.photo_url);

  db.prepare(`
    UPDATE executives SET
      full_name = ?, position = ?, tenure_type = ?, session_year = ?, faculty = ?,
      department = ?, level = ?, bio = ?, manifesto_quote = ?, email = ?,
      photo_url = ?, display_order = ?
    WHERE id = ?
  `).run(
    b.full_name ?? existing.full_name,
    b.position ?? existing.position,
    b.tenure_type ?? existing.tenure_type,
    b.session_year ?? existing.session_year,
    b.faculty ?? existing.faculty,
    b.department ?? existing.department,
    b.level ?? existing.level,
    b.bio ?? existing.bio,
    b.manifesto_quote ?? existing.manifesto_quote,
    b.email ?? existing.email,
    photoUrl,
    b.display_order !== undefined ? Number(b.display_order) : Number(existing.display_order),
    id
  );

  res.json(db.prepare('SELECT * FROM executives WHERE id = ?').get(id));
});

app.delete('/api/executives/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM executives WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Executive not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Academic Programmes
app.get('/api/programmes', (req, res) => {
  const faculty = req.query.faculty as string | undefined;
  const degree = req.query.degree as string | undefined;
  const search = req.query.q as string | undefined;

  let query = 'SELECT * FROM programmes WHERE is_active = 1';
  const params: string[] = [];

  if (faculty && faculty !== 'All') {
    query += ' AND faculty = ?';
    params.push(faculty);
  }
  if (degree && degree !== 'All') {
    query += ' AND degree_type = ?';
    params.push(degree);
  }
  if (search && search.trim()) {
    query += ' AND (name LIKE ? OR faculty LIKE ? OR description LIKE ?)';
    const like = `%${search.trim()}%`;
    params.push(like, like, like);
  }

  query += ' ORDER BY faculty ASC, name ASC';
  res.json(db.prepare(query).all(...params));
});

app.post('/api/programmes', requireAdmin, (req, res) => {
  const {
    name,
    faculty,
    degree_type = 'Undergraduate',
    duration = '4 Years',
    accreditation_status = 'NUC Full Accreditation',
    utme_requirements = '',
    description = '',
    career_prospects = '',
  } = req.body ?? {};

  if (!name || !faculty) {
    res.status(400).json({ error: 'Programme name and faculty are required.' });
    return;
  }

  const result = db.prepare(`
    INSERT INTO programmes (
      name, faculty, degree_type, duration, accreditation_status,
      utme_requirements, description, career_prospects, is_active
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(name, faculty, degree_type, duration, accreditation_status, utme_requirements, description, career_prospects);

  res.status(201).json(db.prepare('SELECT * FROM programmes WHERE id = ?').get(result.lastInsertRowid));
});

app.put('/api/programmes/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM programmes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Programme not found.' });
    return;
  }
  const b = req.body ?? {};
  db.prepare(`
    UPDATE programmes SET
      name = ?, faculty = ?, degree_type = ?, duration = ?, accreditation_status = ?,
      utme_requirements = ?, description = ?, career_prospects = ?
    WHERE id = ?
  `).run(
    b.name ?? existing.name,
    b.faculty ?? existing.faculty,
    b.degree_type ?? existing.degree_type,
    b.duration ?? existing.duration,
    b.accreditation_status ?? existing.accreditation_status,
    b.utme_requirements ?? existing.utme_requirements,
    b.description ?? existing.description,
    b.career_prospects ?? existing.career_prospects,
    id
  );
  res.json(db.prepare('SELECT * FROM programmes WHERE id = ?').get(id));
});

app.delete('/api/programmes/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM programmes WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Programme not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Memos & Flyers
app.get('/api/memos', (req, res) => {
  const category = req.query.category as string | undefined;
  let query = 'SELECT * FROM memos WHERE 1=1';
  const params: string[] = [];
  if (category && category !== 'All') {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY is_pinned DESC, published_date DESC, id DESC';
  res.json(db.prepare(query).all(...params));
});

app.get('/api/memos/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM memos WHERE id = ?').get(Number(req.params.id));
  if (!row) {
    res.status(404).json({ error: 'Memo not found.' });
    return;
  }
  res.json(row);
});

app.post('/api/memos', requireAdmin, upload.single('file'), (req, res) => {
  const {
    title,
    category = 'Official Memo',
    reference_code = '',
    issued_by = 'Office of the General Secretary',
    summary = '',
    is_pinned = '0',
    published_date = new Date().toISOString().slice(0, 10),
  } = req.body ?? {};

  if (!title || !summary) {
    res.status(400).json({ error: 'Memo title and summary are required.' });
    return;
  }

  const fileUrl = req.file ? `/uploads/${req.file.filename}` : '';
  const fileName = req.file ? req.file.originalname : '';
  const fileType = req.file ? detectFileType(req.file.originalname) : 'none';
  const pinnedFlag = is_pinned === '1' || is_pinned === 'true' || is_pinned === true ? 1 : 0;

  const result = db.prepare(`
    INSERT INTO memos (
      title, category, reference_code, issued_by, summary,
      file_url, file_name, file_type, is_pinned, published_date
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, category, reference_code, issued_by, summary, fileUrl, fileName, fileType, pinnedFlag, published_date);

  res.status(201).json(db.prepare('SELECT * FROM memos WHERE id = ?').get(result.lastInsertRowid));
});

app.patch('/api/memos/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM memos WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Memo not found.' });
    return;
  }
  const b = req.body ?? {};
  const pinnedFlag =
    b.is_pinned !== undefined ? (b.is_pinned ? 1 : 0) : Number(existing.is_pinned);

  db.prepare(`
    UPDATE memos SET
      title = ?, category = ?, reference_code = ?, issued_by = ?, summary = ?, is_pinned = ?
    WHERE id = ?
  `).run(
    b.title ?? existing.title,
    b.category ?? existing.category,
    b.reference_code ?? existing.reference_code,
    b.issued_by ?? existing.issued_by,
    b.summary ?? existing.summary,
    pinnedFlag,
    id
  );
  res.json(db.prepare('SELECT * FROM memos WHERE id = ?').get(id));
});

app.delete('/api/memos/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM memos WHERE id = ?').get(id) as { file_url?: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Memo not found.' });
    return;
  }
  if (existing.file_url && existing.file_url.startsWith('/uploads/') && !existing.file_url.includes('/samples/')) {
    const filePath = path.join(UPLOADS_DIR, path.basename(existing.file_url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  db.prepare('DELETE FROM memos WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// Events
app.get('/api/events', (req, res) => {
  const category = req.query.category as string | undefined;
  let query = 'SELECT * FROM events WHERE 1=1';
  const params: string[] = [];
  if (category && category !== 'All') {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY is_featured DESC, event_date ASC, id DESC';
  res.json(db.prepare(query).all(...params));
});

app.get('/api/events/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM events WHERE id = ?').get(Number(req.params.id));
  if (!row) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }
  res.json(row);
});

app.post('/api/events', requireAdmin, upload.single('banner'), (req, res) => {
  const {
    title,
    category = 'RUNSA Week',
    event_date,
    start_time = '10:00 AM',
    end_time = '',
    venue,
    organizer = 'RUNSA Executive Council',
    description,
    is_featured = '0',
  } = req.body ?? {};

  if (!title || !event_date || !venue || !description) {
    res.status(400).json({ error: 'Title, date, venue, and description are required.' });
    return;
  }

  const bannerUrl = req.file ? `/uploads/${req.file.filename}` : '';
  const featuredFlag = is_featured === '1' || is_featured === 'true' || is_featured === true ? 1 : 0;

  const result = db.prepare(`
    INSERT INTO events (
      title, category, event_date, start_time, end_time, venue, organizer,
      description, banner_url, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(title, category, event_date, start_time, end_time, venue, organizer, description, bannerUrl, featuredFlag);

  res.status(201).json(db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid));
});

app.post('/api/events/:id/rsvp', (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('UPDATE events SET rsvp_count = rsvp_count + 1 WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }
  res.json(db.prepare('SELECT * FROM events WHERE id = ?').get(id));
});

app.get('/api/events/:id/ics', (req, res) => {
  const id = Number(req.params.id);
  const ev = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as Record<string, string> | undefined;
  if (!ev) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }
  const dateCompact = String(ev.event_date).replace(/-/g, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RUNSA//Redeemers University Ede//EN',
    'BEGIN:VEVENT',
    `UID:runsa-event-${id}@run.edu.ng`,
    `DTSTART;VALUE=DATE:${dateCompact}`,
    `SUMMARY:${ev.title}`,
    `LOCATION:${ev.venue}, Redeemer's University, Ede`,
    `DESCRIPTION:${String(ev.description).replace(/\n/g, '\\n')} (${ev.start_time})`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="runsa-event-${id}.ics"`);
  res.send(ics);
});

app.delete('/api/events/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(id) as { banner_url?: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }
  if (existing.banner_url && existing.banner_url.startsWith('/uploads/') && !existing.banner_url.includes('/samples/')) {
    const filePath = path.join(UPLOADS_DIR, path.basename(existing.banner_url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  db.prepare('DELETE FROM events WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// Complaints (Public submit & tracking; Admin full list & management)
app.post('/api/complaints', upload.single('attachment'), (req, res) => {
  const {
    student_name = '',
    matric_number = '',
    student_email = '',
    faculty = '',
    is_anonymous = '0',
    category,
    priority = 'Medium',
    subject,
    description,
    location = '',
  } = req.body ?? {};

  if (!category || !subject || !description) {
    res.status(400).json({ error: 'Category, subject, and description are required.' });
    return;
  }

  const anon = is_anonymous === '1' || is_anonymous === 'true' || is_anonymous === true ? 1 : 0;
  const trackingCode = `RUNSA26${crypto.randomInt(1200, 9999)}`;
  const attachmentUrl = req.file ? `/uploads/${req.file.filename}` : '';

  const result = db.prepare(`
    INSERT INTO complaints (
      tracking_code, student_name, matric_number, student_email, faculty,
      is_anonymous, category, priority, subject, description, location, attachment_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    trackingCode,
    anon ? 'Anonymous' : student_name || 'Student',
    anon ? '' : matric_number,
    anon ? '' : student_email,
    faculty,
    anon,
    category,
    priority,
    subject,
    description,
    location,
    attachmentUrl
  );

  const created = db.prepare('SELECT * FROM complaints WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

app.get('/api/complaints/track/:code', (req, res) => {
  const code = req.params.code.trim().toUpperCase().replace(/-/g, '');
  const row = db
    .prepare(
      `SELECT tracking_code, category, priority, subject, description, location, status, admin_response, responded_at, created_at
       FROM complaints WHERE REPLACE(UPPER(tracking_code), '-', '') = ?`
    )
    .get(code);
  if (!row) {
    res.status(404).json({ error: 'No complaint found with that tracking code.' });
    return;
  }
  res.json(row);
});

app.get('/api/complaints', requireAdmin, (req, res) => {
  const status = req.query.status as string | undefined;
  let query = 'SELECT * FROM complaints WHERE 1=1';
  const params: string[] = [];
  if (status && status !== 'All') {
    query += ' AND status = ?';
    params.push(status);
  }
  query += ' ORDER BY id DESC';
  res.json(db.prepare(query).all(...params));
});

app.patch('/api/complaints/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM complaints WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  const { status, admin_response } = req.body ?? {};
  const nextStatus = status ?? existing.status;
  const nextResponse = admin_response ?? existing.admin_response;

  db.prepare(`
    UPDATE complaints SET
      status = ?,
      admin_response = ?,
      responded_at = CASE WHEN ? != '' THEN datetime('now') ELSE responded_at END
    WHERE id = ?
  `).run(nextStatus, nextResponse, String(nextResponse || ''), id);

  res.json(db.prepare('SELECT * FROM complaints WHERE id = ?').get(id));
});

app.delete('/api/complaints/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM complaints WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Campus Landmarks (OpenStreetMap)
app.get('/api/landmarks', (_req, res) => {
  res.json(db.prepare('SELECT * FROM campus_landmarks ORDER BY category ASC, name ASC').all());
});

app.post('/api/landmarks', requireAdmin, (req, res) => {
  const { name, category = 'Landmark', latitude, longitude, description, hours = '' } = req.body ?? {};
  if (!name || latitude === undefined || longitude === undefined || !description) {
    res.status(400).json({ error: 'Name, latitude, longitude, and description are required.' });
    return;
  }
  const result = db.prepare(`
    INSERT INTO campus_landmarks (name, category, latitude, longitude, description, hours)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name, category, Number(latitude), Number(longitude), description, hours);
  res.status(201).json(db.prepare('SELECT * FROM campus_landmarks WHERE id = ?').get(result.lastInsertRowid));
});

app.delete('/api/landmarks/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const result = db.prepare('DELETE FROM campus_landmarks WHERE id = ?').run(id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Landmark not found.' });
    return;
  }
  res.json({ deleted: true });
});

// Campus Gallery
app.get('/api/gallery', (req, res) => {
  const category = req.query.category as string | undefined;
  let query = 'SELECT * FROM gallery_items WHERE 1=1';
  const params: string[] = [];
  if (category && category !== 'All') {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY is_featured DESC, event_date DESC, id DESC';
  res.json(db.prepare(query).all(...params));
});

app.post('/api/gallery', requireAdmin, upload.single('image'), (req, res) => {
  const {
    title,
    category = 'Campus Life',
    caption = '',
    event_date = new Date().toISOString().slice(0, 10),
    photographer = 'RUNSA Media',
    is_featured = '0',
  } = req.body ?? {};

  const imageUrl = req.file ? `/uploads/${req.file.filename}` : String(req.body?.image_url || '');
  if (!title || !imageUrl) {
    res.status(400).json({ error: 'Photo title and image upload are required.' });
    return;
  }

  const featuredFlag = is_featured === '1' || is_featured === 'true' || is_featured === true ? 1 : 0;

  const result = db.prepare(`
    INSERT INTO gallery_items (
      title, category, caption, event_date, photographer, image_url, is_featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(title, category, caption, event_date, photographer, imageUrl, featuredFlag);

  res.status(201).json(db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(result.lastInsertRowid));
});

app.delete('/api/gallery/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM gallery_items WHERE id = ?').get(id) as { image_url?: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Gallery item not found.' });
    return;
  }
  if (existing.image_url && existing.image_url.startsWith('/uploads/') && !existing.image_url.includes('/samples/')) {
    const filePath = path.join(UPLOADS_DIR, path.basename(existing.image_url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  db.prepare('DELETE FROM gallery_items WHERE id = ?').run(id);
  res.json({ deleted: true });
});

// Admin Overview Metrics
app.get('/api/admin/stats', requireAdmin, (_req, res) => {
  const executives = (db.prepare('SELECT COUNT(*) as c FROM executives').get() as { c: number }).c;
  const programmes = (db.prepare('SELECT COUNT(*) as c FROM programmes').get() as { c: number }).c;
  const memos = (db.prepare('SELECT COUNT(*) as c FROM memos').get() as { c: number }).c;
  const events = (db.prepare('SELECT COUNT(*) as c FROM events').get() as { c: number }).c;
  const openComplaints = (
    db.prepare("SELECT COUNT(*) as c FROM complaints WHERE status IN ('Pending', 'In Review')").get() as { c: number }
  ).c;
  const totalComplaints = (db.prepare('SELECT COUNT(*) as c FROM complaints').get() as { c: number }).c;
  const landmarks = (db.prepare('SELECT COUNT(*) as c FROM campus_landmarks').get() as { c: number }).c;
  const gallery = (db.prepare('SELECT COUNT(*) as c FROM gallery_items').get() as { c: number }).c;

  res.json({
    executives,
    programmes,
    memos,
    events,
    openComplaints,
    totalComplaints,
    landmarks,
    gallery,
  });
});

// Serve built Vite frontend in production
const DIST_DIR = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
      next();
      return;
    }
    res.sendFile('index.html', { root: DIST_DIR });
  });
}

// Error handler for Multer & API
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  res.status(400).json({ error: err.message || 'Request failed.' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`RUNSA Portal API running on http://0.0.0.0:${PORT}`);
});
