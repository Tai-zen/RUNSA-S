import { useEffect, useState } from 'react';
import { Award, Building2, Clock, Compass, Mail, MapPin, Phone, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { AssociationInfo } from '../types';

export function AboutPage() {
  const [info, setInfo] = useState<AssociationInfo | null>(null);

  useEffect(() => {
    api.getAssociation().then(setInfo).catch(console.error);
  }, []);

  if (!info) {
    return (
      <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-20 text-center text-[#8c8c94]">
        Loading association profile...
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-10 animate-fade-in">
      {/* Header */}
      <div className="space-y-3 max-w-3xl">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#e3b83e]">
          Student Association · About RUNSA
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-white">
          {info.name}
        </h1>
        <p className="text-[15.5px] leading-[1.65] text-white/75 font-light">
          {info.about_summary}
        </p>
      </div>

      {/* Summary Banner */}
      <div className="rounded-2xl bg-[#090b12]/84 p-7 sm:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg shadow-black/25">
        <div className="space-y-2">
          <p className="text-[10.5px] uppercase tracking-[0.2em] text-[#3b82f6]">
            Est. {info.established_year} · {info.current_session}
          </p>
          <h2 className="font-serif-editorial text-3xl text-white">
            &ldquo;{info.motto}&rdquo;
          </h2>
          <p className="text-[13.5px] text-[#8c8c94]">{info.university_name}</p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/executives"
            className="rounded-xl px-5 py-2.5 bg-[#e3b83e] hover:bg-[#edd16f] text-[#05070c] font-semibold text-[13px] transition"
          >
            Meet the executives ↗
          </Link>
          <Link
            to="/complaints"
            className="rounded-xl px-5 py-2.5 bg-[#2563eb] hover:bg-[#3b82f6] text-white font-semibold text-[13px] transition"
          >
            Welfare desk
          </Link>
        </div>
      </div>

      {/* Mission, Vision, Identity */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#090b12]/82 p-6 space-y-3 shadow-lg shadow-black/25">
          <Compass className="w-5 h-5 text-[#3b82f6]" />
          <h2 className="font-serif-editorial text-2xl text-white">Our Mission</h2>
          <p className="text-[13.5px] text-[#8c8c94] leading-relaxed font-light">{info.mission}</p>
        </div>

        <div className="rounded-2xl bg-[#090b12]/82 p-6 space-y-3 shadow-lg shadow-black/25">
          <Award className="w-5 h-5 text-[#e3b83e]" />
          <h2 className="font-serif-editorial text-2xl text-white">Our Vision</h2>
          <p className="text-[13.5px] text-[#8c8c94] leading-relaxed font-light">{info.vision}</p>
        </div>

        <div className="rounded-2xl bg-[#090b12]/82 p-6 space-y-3 shadow-lg shadow-black/25">
          <Shield className="w-5 h-5 text-[#3b82f6]" />
          <h2 className="font-serif-editorial text-2xl text-white">Core Identity</h2>
          <p className="text-[13.5px] text-[#8c8c94] leading-relaxed font-light">
            Grounded in Redeemer’s University’s Christian values, RUNSA promotes academic
            excellence, integrity, and servant leadership across all faculties and halls.
          </p>
        </div>
      </div>

      {/* History & Governance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-[#090b12]/82 p-6 space-y-5 shadow-lg shadow-black/25">
          <h2 className="font-serif-editorial text-3xl text-white">Heritage &amp; Secretariat</h2>
          <p className="text-[13.5px] text-[#8c8c94] leading-relaxed whitespace-pre-line font-light">
            {info.history}
          </p>

          <div className="pt-3 rounded-xl bg-white/[0.03] p-4 space-y-3 text-[13px] text-white/80">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#3b82f6] shrink-0 mt-0.5" />
              <span>{info.secretariat_address}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#3b82f6] shrink-0" />
              <span>{info.contact_email}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#3b82f6] shrink-0" />
              <span>{info.contact_phone}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Clock className="w-4 h-4 text-[#3b82f6] shrink-0" />
              <span>{info.office_hours}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#e3b83e]" />
            <h2 className="font-serif-editorial text-3xl text-white">Governance Structure</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {info.governance_structure.map((organ, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-[#090b12]/82 p-5 space-y-2 card-lift shadow-lg shadow-black/25"
              >
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#3b82f6]">
                  0{idx + 1}
                </span>
                <h3 className="font-serif-editorial text-xl text-white">{organ.title}</h3>
                <p className="text-[13px] text-[#8c8c94] leading-relaxed font-light">
                  {organ.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
