export interface GovernanceOrgan {
  title: string;
  summary: string;
}

export interface AssociationInfo {
  id: number;
  name: string;
  acronym: string;
  university_name: string;
  motto: string;
  established_year: string;
  current_session: string;
  hero_headline: string;
  hero_subheadline: string;
  announcement_banner: string;
  about_summary: string;
  history: string;
  mission: string;
  vision: string;
  governance_structure: GovernanceOrgan[];
  contact_email: string;
  contact_phone: string;
  secretariat_address: string;
  office_hours: string;
  updated_at: string;
}

export interface Executive {
  id: number;
  full_name: string;
  position: string;
  tenure_type: 'current' | 'past';
  session_year: string;
  faculty: string;
  department: string;
  level: string;
  bio: string;
  manifesto_quote: string;
  email: string;
  photo_url: string;
  display_order: number;
  created_at: string;
}

export interface Programme {
  id: number;
  name: string;
  faculty: string;
  degree_type: string;
  duration: string;
  accreditation_status: string;
  utme_requirements: string;
  description: string;
  career_prospects: string;
  is_active: number;
}

export interface MemoItem {
  id: number;
  title: string;
  category: string;
  reference_code: string;
  issued_by: string;
  summary: string;
  file_url: string;
  file_name: string;
  file_type: 'image' | 'pdf' | 'none';
  is_pinned: number;
  published_date: string;
  created_at: string;
}

export interface EventItem {
  id: number;
  title: string;
  category: string;
  event_date: string;
  start_time: string;
  end_time: string;
  venue: string;
  organizer: string;
  description: string;
  banner_url: string;
  is_featured: number;
  rsvp_count: number;
  created_at: string;
}

export interface Complaint {
  id: number;
  tracking_code: string;
  student_name: string;
  matric_number: string;
  student_email: string;
  faculty: string;
  is_anonymous: number;
  category: string;
  priority: string;
  subject: string;
  description: string;
  location: string;
  attachment_url: string;
  status: 'Pending' | 'In Review' | 'Resolved' | 'Closed';
  admin_response: string;
  responded_at: string;
  created_at: string;
}

export interface CampusLandmark {
  id: number;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  description: string;
  hours: string;
}

export interface GalleryItem {
  id: number;
  title: string;
  category: string;
  caption: string;
  event_date: string;
  photographer: string;
  image_url: string;
  is_featured: number;
  created_at: string;
}

export interface AdminStats {
  executives: number;
  programmes: number;
  memos: number;
  events: number;
  openComplaints: number;
  totalComplaints: number;
  landmarks: number;
  gallery?: number;
}

export interface AdminAccount {
  id: string;
  email: string;
  full_name: string;
  role: 'super_admin' | 'admin';
  notify_complaints: boolean;
  created_at: string;
  last_sign_in_at: string;
  is_primary: boolean;
  is_current: boolean;
}

export interface ComplaintFormConfig {
  url: string;
  embedUrl: string;
  configured: boolean;
  storage?: 'database' | 'env' | 'none';
}
