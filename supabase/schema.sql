-- RUNSA Portal — Supabase PostgreSQL Schema & Storage Setup
-- Run this script once in your Supabase project's SQL Editor.

-- 1. Association Profile (single row id = 1)
CREATE TABLE IF NOT EXISTS public.association_info (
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
  governance_structure JSONB NOT NULL DEFAULT '[]'::jsonb,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  secretariat_address TEXT NOT NULL,
  office_hours TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Executives (current & past tenures)
CREATE TABLE IF NOT EXISTS public.executives (
  id BIGSERIAL PRIMARY KEY,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Academic Programmes
CREATE TABLE IF NOT EXISTS public.programmes (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  faculty TEXT NOT NULL,
  degree_type TEXT NOT NULL DEFAULT 'Undergraduate',
  duration TEXT NOT NULL DEFAULT '4 Years',
  accreditation_status TEXT NOT NULL DEFAULT 'NUC Full Accreditation',
  utme_requirements TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  career_prospects TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Memos & Flyers
CREATE TABLE IF NOT EXISTS public.memos (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  reference_code TEXT NOT NULL DEFAULT '',
  issued_by TEXT NOT NULL,
  summary TEXT NOT NULL,
  file_url TEXT NOT NULL DEFAULT '',
  file_name TEXT NOT NULL DEFAULT '',
  file_type TEXT NOT NULL DEFAULT 'none' CHECK (file_type IN ('pdf', 'image', 'none')),
  is_pinned INTEGER NOT NULL DEFAULT 0,
  published_date TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Campus Events
CREATE TABLE IF NOT EXISTS public.events (
  id BIGSERIAL PRIMARY KEY,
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
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Atomic RSVP increment RPC
CREATE OR REPLACE FUNCTION public.increment_event_rsvp(target_event_id BIGINT)
RETURNS public.events
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.events
  SET rsvp_count = rsvp_count + 1
  WHERE id = target_event_id
  RETURNING *;
$$;

-- 6. Student Complaints (PII protected — no public SELECT policy)
CREATE TABLE IF NOT EXISTS public.complaints (
  id BIGSERIAL PRIMARY KEY,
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
  responded_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Campus Landmarks
CREATE TABLE IF NOT EXISTS public.campus_landmarks (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  description TEXT NOT NULL,
  hours TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Campus Gallery
CREATE TABLE IF NOT EXISTS public.gallery_items (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Campus Life',
  caption TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL DEFAULT '',
  photographer TEXT NOT NULL DEFAULT 'RUNSA Media',
  image_url TEXT NOT NULL,
  is_featured INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. App Settings (e.g., Google Form link for student complaints)
CREATE TABLE IF NOT EXISTS public.app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.association_info ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.executives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programmes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_landmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Public read access for non-sensitive portal tables
CREATE POLICY "Public read association_info" ON public.association_info FOR SELECT USING (true);
CREATE POLICY "Public read executives" ON public.executives FOR SELECT USING (true);
CREATE POLICY "Public read programmes" ON public.programmes FOR SELECT USING (is_active = 1);
CREATE POLICY "Public read memos" ON public.memos FOR SELECT USING (true);
CREATE POLICY "Public read events" ON public.events FOR SELECT USING (true);
CREATE POLICY "Public read campus_landmarks" ON public.campus_landmarks FOR SELECT USING (true);
CREATE POLICY "Public read gallery_items" ON public.gallery_items FOR SELECT USING (true);

-- Admin write helper based on Supabase Auth app_metadata.role = 'admin'
CREATE POLICY "Admin write association_info" ON public.association_info
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin write executives" ON public.executives
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin write programmes" ON public.programmes
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin write memos" ON public.memos
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin write events" ON public.events
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin manage complaints" ON public.complaints
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin write campus_landmarks" ON public.campus_landmarks
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY "Admin write gallery_items" ON public.gallery_items
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ============================================================================
-- Storage Bucket for Images & Flyers (runsa-media)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'runsa-media',
  'runsa-media',
  true,
  10485760,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

CREATE POLICY "Public read runsa-media" ON storage.objects
  FOR SELECT USING (bucket_id = 'runsa-media');

CREATE POLICY "Admin manage runsa-media" ON storage.objects
  FOR ALL USING (bucket_id = 'runsa-media' AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  WITH CHECK (bucket_id = 'runsa-media' AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ============================================================================
-- Seed default Association Profile row
-- ============================================================================
INSERT INTO public.association_info (
  id, name, acronym, university_name, motto, established_year, current_session,
  hero_headline, hero_subheadline, announcement_banner,
  about_summary, history, mission, vision, governance_structure,
  contact_email, contact_phone, secretariat_address, office_hours
) VALUES (
  1,
  'Redeemer''s University Students'' Association',
  'RUNSA',
  'Redeemer''s University, Ede',
  'One Body, One Vision',
  '2008',
  '2026/2027 Academic Session',
  'Your Voice, Welfare & Campus Community at Redeemer’s University',
  'The official student representative portal for RUNSA. Connect with executives, read official memos, discover campus events, navigate Ede campus, and submit welfare reports.',
  '2026/2027 Second Semester Academic Calendar & Hostel Shuttle Schedule now available in Memos & Flyers.',
  'Redeemer''s University Students'' Association (RUNSA) is the official, NUC compliant umbrella student body representing all undergraduate students of Redeemer''s University, Ede, Osun State. Grounded in Christian character, academic excellence, and servant leadership, RUNSA serves as the constructive bridge between students and university management.',
  'Inaugurated on January 8, 2008, RUNSA was established to cultivate responsible student leadership in harmony with the faith based ethos of Redeemer’s University. Following the institution’s relocation to its permanent 812 hectare campus in Ede, Osun State, RUNSA has grown into a vibrant governance, welfare, cultural, and innovation hub supporting nine faculties and thousands of scholars.',
  'To champion student welfare, foster academic and spiritual growth, uphold transparent representation, and organize enriching campus experiences in partnership with university management.',
  'To raise God fearing, visionary, and socially responsible student leaders who model excellence and integrity within Redeemer’s University and beyond.',
  '[
    {"title":"Executive Council (EC)","summary":"Led by the RUNSA President and elected officers responsible for day to day student administration, welfare advocacy, academic liaison, and campus programming."},
    {"title":"Student Representative Council (SRC)","summary":"The legislative arm composed of elected senators across all faculties and halls of residence, overseeing budget approvals, bills, and student oversight."},
    {"title":"Student Welfare Scheme (STUWES) Liaison","summary":"Works directly with the Directorate of Student Affairs to manage hostel upkeep, healthcare access, shuttle services, and confidential student complaints."},
    {"title":"Judicial & Ethics Committee","summary":"Upholds the RUNSA Constitution, arbitrates inter association disputes, and ensures transparent electoral and financial conduct."}
  ]'::jsonb,
  'runsa@run.edu.ng',
  '+234 (0) 803 456 7890',
  'RUNSA Secretariat, Student Affairs Complex, Redeemer''s University, Gbongan Oshogbo Road, P.M.B. 230, Ede, Osun State',
  'Monday to Friday: 8:30 AM to 4:30 PM'
)
ON CONFLICT (id) DO NOTHING;
