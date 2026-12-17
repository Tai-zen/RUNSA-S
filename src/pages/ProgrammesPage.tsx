import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, Clock, GraduationCap, Search } from 'lucide-react';
import { api } from '../api';
import type { Programme } from '../types';

const FACULTY_LINKS = [
  { label: 'Law ↗', href: 'https://fol.run.edu.ng/' },
  { label: 'Engineering ↗', href: 'https://foe.run.edu.ng/' },
  { label: 'Computing ↗', href: 'https://fcdt.run.edu.ng/' },
  { label: 'Management sciences ↗', href: 'https://fms.run.edu.ng/' },
  { label: 'Social sciences ↗', href: 'https://fss.run.edu.ng/' },
  { label: 'Natural sciences ↗', href: 'https://fns.run.edu.ng/' },
  { label: 'Humanities ↗', href: 'https://foh.run.edu.ng/' },
];

export function ProgrammesPage() {
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [selectedFaculty, setSelectedFaculty] = useState('All');
  const [selectedDegree, setSelectedDegree] = useState('All');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getProgrammes()
      .then(setProgrammes)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const faculties = useMemo(() => {
    return ['All', ...Array.from(new Set(programmes.map((p) => p.faculty))).sort()];
  }, [programmes]);

  const degrees = useMemo(() => {
    return ['All', ...Array.from(new Set(programmes.map((p) => p.degree_type)))];
  }, [programmes]);

  const filtered = useMemo(() => {
    return programmes.filter((p) => {
      if (selectedFaculty !== 'All' && p.faculty !== selectedFaculty) return false;
      if (selectedDegree !== 'All' && p.degree_type !== selectedDegree) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.faculty.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.career_prospects.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [programmes, selectedFaculty, selectedDegree, query]);

  return (
    <div className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-[72px] py-10 space-y-8 animate-fade-in">
      <div className="space-y-2 max-w-3xl">
        <p className="text-[10.5px] uppercase tracking-[0.22em] text-[#e3b83e]">
          Academics · Programme Directory
        </p>
        <h1 className="font-serif-editorial text-4xl sm:text-6xl leading-[1.06] text-white">
          Explore programmes
        </h1>
        <p className="text-[15px] text-white/75 font-light">
          Find study options at Redeemer’s University, Ede. Browse accredited degrees below or check official university entry requirements.
        </p>
      </div>

      {/* 3-Column Programme Pathways */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            num: '01',
            title: 'Full time undergraduate',
            desc: 'Explore degree options for students applying through UTME or Direct Entry.',
            href: 'https://run.edu.ng/full-time-undergraduate-programmes/',
          },
          {
            num: '02',
            title: 'Part time undergraduate',
            desc: 'Find flexible degree routes intended for students who need a different study schedule.',
            href: 'https://run.edu.ng/part-time-undergraduate-programmes/',
          },
          {
            num: '03',
            title: 'Postgraduate',
            desc: 'Explore advanced study options, including postgraduate diploma, M.Sc. and Ph.D. routes.',
            href: 'https://run.edu.ng/post-graduate-programmes/',
          },
        ].map((item) => (
          <div
            key={item.num}
            className="rounded-2xl bg-[#090b12]/82 p-6 flex flex-col items-start gap-3 shadow-lg shadow-black/25"
          >
            <span className="text-[11px] font-semibold tracking-[0.18em] text-[#e3b83e]">
              {item.num}
            </span>
            <h2 className="font-serif-editorial text-2xl text-white">{item.title}</h2>
            <p className="text-[13.5px] text-[#8c8c94] font-light flex-1">{item.desc}</p>
            <a
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-white/[0.08] hover:bg-white/[0.15] px-4 py-2 text-[12px] text-white transition"
            >
              View official list ↗
            </a>
          </div>
        ))}
      </div>

      {/* Selected fields of study */}
      <div className="rounded-2xl bg-[#090b12]/82 p-6 space-y-3 shadow-lg shadow-black/25">
        <h2 className="font-serif-editorial text-2xl text-white">Selected fields of study</h2>
        <p className="text-[13.5px] text-[#8c8c94] font-light">
          Visit a faculty portal directly or filter the live directory below.
        </p>
        <div className="flex flex-wrap gap-2">
          {FACULTY_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-white/[0.06] hover:bg-white/[0.14] px-3.5 py-2 text-[12px] text-white/90 hover:text-white transition"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>

      {/* Live Searchable Programme Catalogue */}
      <section className="space-y-4">
        <div>
          <h2 className="font-serif-editorial text-3xl text-white">
            Accredited Programme Catalogue
          </h2>
          <p className="text-[13.5px] text-[#8c8c94]">
            Showing {filtered.length} of {programmes.length} programmes across Redeemer’s University faculties
          </p>
        </div>

        <div className="rounded-2xl bg-[#090b12]/82 p-4 space-y-3 shadow-lg shadow-black/25">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8c8c94] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search programmes (e.g. Law, Nursing, Computer Science, Genomics)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/[0.06] focus:bg-white/[0.09] text-[13.5px] text-white outline-none"
              />
            </div>

            <select
              value={selectedDegree}
              onChange={(e) => setSelectedDegree(e.target.value)}
              className="px-4 py-2.5 rounded-xl bg-[#0c0f18] text-[13px] text-white outline-none"
            >
              {degrees.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Degree Levels' : d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {faculties.map((fac) => (
              <button
                key={fac}
                type="button"
                onClick={() => setSelectedFaculty(fac)}
                className={`px-3.5 py-1.5 rounded-xl text-[11px] uppercase tracking-[0.12em] whitespace-nowrap transition cursor-pointer ${
                  selectedFaculty === fac
                    ? 'bg-[#2563eb] text-white'
                    : 'bg-white/[0.06] text-[#8c8c94] hover:bg-white/[0.12] hover:text-white'
                }`}
              >
                {fac}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-[#8c8c94] text-sm">Loading programmes...</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl bg-[#090b12]/82 p-10 text-center text-[#8c8c94]">
            No programmes match your search criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((prog) => (
              <div
                key={prog.id}
                className="rounded-2xl bg-[#090b12]/82 p-6 flex flex-col justify-between card-lift shadow-lg shadow-black/25"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-[10.5px] uppercase tracking-[0.16em] text-[#3b82f6]">
                      {prog.faculty}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10.5px] uppercase tracking-[0.14em] text-[#e3b83e]">
                      <Award className="w-3.5 h-3.5" />
                      {prog.accreditation_status}
                    </span>
                  </div>

                  <h3 className="font-serif-editorial text-2xl text-white mt-1">{prog.name}</h3>

                  <div className="flex flex-wrap gap-4 mt-2 text-[12px] text-[#8c8c94]">
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-[#e3b83e]" />
                      {prog.degree_type}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#3b82f6]" />
                      Duration: {prog.duration}
                    </span>
                  </div>

                  <p className="mt-3 text-[13.5px] text-white/75 leading-relaxed font-light">
                    {prog.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 space-y-2 text-[12px]">
                  {prog.utme_requirements && (
                    <div className="flex items-start gap-2 text-[#8c8c94]">
                      <BookOpen className="w-3.5 h-3.5 text-[#3b82f6] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-white">UTME Subjects:</strong> {prog.utme_requirements}
                      </span>
                    </div>
                  )}
                  {prog.career_prospects && (
                    <div className="text-[#8c8c94]">
                      <strong className="text-white">Career Prospects:</strong> {prog.career_prospects}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
