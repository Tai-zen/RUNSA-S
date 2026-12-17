import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Building2, Clock, Compass, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { api } from '../api';
import type { AssociationInfo } from '../types';
import { CrestLogo } from '../components/CrestLogo';

export function AboutPage() {
  const [info, setInfo] = useState<AssociationInfo | null>(null);

  useEffect(() => {
    api.getAssociation().then(setInfo).catch(console.error);
  }, []);

  if (!info) {
    return (
      <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-16 text-center text-[#475B7A]">
        Loading association profile...
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-10 animate-page-enter">
      {/* Header */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold uppercase tracking-wider text-[#0B2D6B]">
          STUDENT ASSOCIATION  /  ABOUT RUNSA
        </div>
        <h1 className="text-[40px] sm:text-[52px] font-bold leading-[1.1] tracking-[-1.5px] text-[#0B1B3A]">
          {info.name}
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A] max-w-3xl">
          {info.about_summary}
        </p>
      </div>

      {/* Navy Hero Summary Card */}
      <div className="bg-[#071F4A] rounded-[20px] p-8 sm:p-10 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-[#163F87]">
        <div className="flex items-center gap-5">
          <CrestLogo className="w-16 h-16 shrink-0" />
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#163F87] text-[#F7E8B5] text-[11px] font-bold uppercase tracking-wider mb-2">
              Est. {info.established_year} • {info.current_session}
            </span>
            <h2 className="text-2xl font-bold text-white">
              “{info.motto}”
            </h2>
            <p className="text-sm text-[#C8D7F0] mt-1">{info.university_name}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/executives"
            className="px-4 py-2.5 rounded-[9px] bg-[#E8C44C] text-[#071F4A] font-semibold text-sm hover:bg-[#f2d266] transition"
          >
            Meet the executives ↗
          </Link>
          <Link
            to="/complaints"
            className="px-4 py-2.5 rounded-[9px] bg-[#163F87] text-white font-semibold text-sm hover:bg-[#1e4ea3] transition"
          >
            Welfare desk
          </Link>
        </div>
      </div>

      {/* Mission, Vision, Ethos */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-[15px] p-6 border border-[#DCE4F0]">
          <div className="w-10 h-10 rounded-[10px] bg-[#E8EFFA] text-[#0B2D6B] flex items-center justify-center mb-4">
            <Compass className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#0B1B3A] mb-2">Our Mission</h2>
          <p className="text-[14px] text-[#475B7A] leading-relaxed">{info.mission}</p>
        </div>

        <div className="bg-white rounded-[15px] p-6 border border-[#DCE4F0]">
          <div className="w-10 h-10 rounded-[10px] bg-[#FBF3D5] text-[#8F6B0B] flex items-center justify-center mb-4">
            <Award className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#0B1B3A] mb-2">Our Vision</h2>
          <p className="text-[14px] text-[#475B7A] leading-relaxed">{info.vision}</p>
        </div>

        <div className="bg-[#E8EFFA] rounded-[15px] p-6 border border-[#D4E0F2]">
          <div className="w-10 h-10 rounded-[10px] bg-white text-[#0B2D6B] flex items-center justify-center mb-4">
            <Shield className="w-5 h-5" />
          </div>
          <h2 className="text-[20px] font-bold text-[#0B1B3A] mb-2">Core Identity</h2>
          <p className="text-[14px] text-[#475B7A] leading-relaxed">
            Grounded in Redeemer’s University’s Christian values, RUNSA promotes academic excellence, integrity, and servant leadership across all faculties and halls.
          </p>
        </div>
      </div>

      {/* History & Governance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-[15px] p-6 border border-[#DCE4F0] space-y-5">
          <h2 className="text-[22px] font-bold text-[#0B1B3A]">Heritage &amp; Secretariat</h2>
          <p className="text-[14px] text-[#475B7A] leading-relaxed whitespace-pre-line">{info.history}</p>

          <div className="pt-4 border-t border-[#DCE4F0] space-y-3 text-[13px] text-[#0B1B3A]">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0B2D6B] shrink-0 mt-0.5" />
              <span>{info.secretariat_address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#0B2D6B] shrink-0" />
              <span>{info.contact_email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#0B2D6B] shrink-0" />
              <span>{info.contact_phone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#0B2D6B] shrink-0" />
              <span>{info.office_hours}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#0B2D6B]" />
            <h2 className="text-[22px] font-bold text-[#0B1B3A]">Governance Structure</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {info.governance_structure.map((organ, idx) => (
              <div key={idx} className="bg-white rounded-[15px] p-5 border border-[#DCE4F0] card-lift">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8EFFA] text-[#0B2D6B] text-[11px] font-bold mb-3">
                  0{idx + 1}
                </span>
                <h3 className="font-bold text-[17px] text-[#0B1B3A] mb-1.5">{organ.title}</h3>
                <p className="text-[13px] text-[#475B7A] leading-relaxed">{organ.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
