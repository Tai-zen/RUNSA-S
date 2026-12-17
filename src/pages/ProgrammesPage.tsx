import { useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, Clock, GraduationCap, Search } from 'lucide-react';
import { api } from '../api';
import type { Programme } from '../types';

const FACULTY_LINKS = [
  { label: 'Law ↗', href: 'https://fol.run.edu.ng/', facultyMatch: 'Faculty of Law' },
  { label: 'Engineering ↗', href: 'https://foe.run.edu.ng/', facultyMatch: 'Faculty of Engineering & Technology' },
  { label: 'Computing ↗', href: 'https://fcdt.run.edu.ng/', facultyMatch: 'Faculty of Computing & Digital Technologies' },
  { label: 'Management sciences ↗', href: 'https://fms.run.edu.ng/', facultyMatch: 'Faculty of Management Sciences' },
  { label: 'Social sciences ↗', href: 'https://fss.run.edu.ng/', facultyMatch: 'Faculty of Social Sciences' },
  { label: 'Natural sciences ↗', href: 'https://fns.run.edu.ng/', facultyMatch: 'Faculty of Natural Sciences' },
  { label: 'Humanities ↗', href: 'https://foh.run.edu.ng/', facultyMatch: 'Faculty of Humanities' },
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
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-[26px] animate-page-enter">
      {/* Header */}
      <div className="space-y-[8px]">
        <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] tracking-wide">
          ACADEMICS  /  PROGRAMME DIRECTORY
        </p>
        <h1 className="font-bold text-[40px] sm:text-[52px] leading-[1.1] tracking-[-1.56px] text-[#0B1B3A]">
          Explore programmes
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A] max-w-3xl">
          Find study options at Redeemer’s University, Ede. Browse accredited degrees below or check official university entry requirements.
        </p>
      </div>

      {/* 3-Column Programme Pathways (matches Figma) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[16px]">
        <div className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] flex flex-col items-start gap-[14px]">
          <span className="bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
            01
          </span>
          <h2 className="font-bold text-[24px] leading-[34px] text-[#0B1B3A]">
            Full-time undergraduate
          </h2>
          <p className="text-[15px] leading-[21px] text-[#475B7A] flex-1">
            Explore degree options for students applying through UTME or Direct Entry.
          </p>
          <a
            href="https://run.edu.ng/full-time-undergraduate-programmes/"
            target="_blank"
            rel="noreferrer"
            className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B] transition"
          >
            View official list ↗
          </a>
        </div>

        <div className="bg-[#FDF6DF] border border-[#EFE0B4] rounded-[15px] p-[24px] flex flex-col items-start gap-[14px]">
          <span className="bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#8F6B0B]">
            02
          </span>
          <h2 className="font-bold text-[24px] leading-[34px] text-[#0B1B3A]">
            Part-time undergraduate
          </h2>
          <p className="text-[15px] leading-[21px] text-[#475B7A] flex-1">
            Find flexible degree routes intended for students who need a different study schedule.
          </p>
          <a
            href="https://run.edu.ng/part-time-undergraduate-programmes/"
            target="_blank"
            rel="noreferrer"
            className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B] transition"
          >
            View official list ↗
          </a>
        </div>

        <div className="bg-[#EEF3F9] border border-[#D7E1EE] rounded-[15px] p-[24px] flex flex-col items-start gap-[14px]">
          <span className="bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
            03
          </span>
          <h2 className="font-bold text-[24px] leading-[34px] text-[#0B1B3A]">
            Postgraduate
          </h2>
          <p className="text-[15px] leading-[21px] text-[#475B7A] flex-1">
            Explore advanced study options, including postgraduate diploma, M.Sc. and Ph.D. routes.
          </p>
          <a
            href="https://run.edu.ng/post-graduate-programmes/"
            target="_blank"
            rel="noreferrer"
            className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] px-[14px] py-[10px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B] transition"
          >
            View official list ↗
          </a>
        </div>
      </div>

      {/* Choosing a programme */}
      <div className="space-y-[14px]">
        <h2 className="font-bold text-[26px] leading-[37px] text-[#0B1B3A]">
          Choosing a programme
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px]">
          <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-2">
            <h3 className="font-bold text-[18px] text-[#0B1B3A]">Check the requirements</h3>
            <p className="text-[14px] text-[#475B7A]">
              Confirm UTME subject combinations, O’Level credits, qualifications and admissions deadlines with the university.
            </p>
          </div>
          <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[24px] space-y-2">
            <h3 className="font-bold text-[18px] text-[#0B1B3A]">Compare study routes</h3>
            <p className="text-[14px] text-[#475B7A]">
              Review full-time, part-time and postgraduate options before you apply.
            </p>
          </div>
        </div>
      </div>

      {/* Selected fields of study */}
      <div className="bg-white border border-[#DCE4F0] rounded-[15px] p-[22px] space-y-[13px]">
        <h2 className="font-bold text-[22px] text-[#0B1B3A]">Selected fields of study</h2>
        <p className="text-[14px] text-[#475B7A]">
          Examples include Law, Mass Communication, Nursing Science, Computer Science and Engineering. Visit a faculty portal directly or filter the live directory below.
        </p>
        <div className="flex flex-wrap gap-[9px]">
          {FACULTY_LINKS.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="bg-white border border-[#DCE4F0] hover:bg-[#E8EFFA] px-[13px] py-[9px] rounded-[9px] font-semibold text-[13px] text-[#0B2D6B] transition"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>

      {/* Live Searchable Programme Catalogue */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-bold text-[26px] text-[#0B1B3A]">Accredited Programme Catalogue</h2>
            <p className="text-[14px] text-[#475B7A]">
              Showing {filtered.length} of {programmes.length} programmes across Redeemer’s University faculties
            </p>
          </div>
        </div>

        <div className="bg-white rounded-[15px] border border-[#DCE4F0] p-4 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#475B7A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search programmes (e.g. Law, Nursing, Computer Science, Genomics)..."
                className="w-full pl-10 pr-4 py-2.5 rounded-[9px] border border-[#DCE4F0] bg-[#F5F7FB] text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0B2D6B]/25"
              />
            </div>

            <select
              value={selectedDegree}
              onChange={(e) => setSelectedDegree(e.target.value)}
              className="px-4 py-2.5 rounded-[9px] border border-[#DCE4F0] text-[13px] font-semibold bg-white text-[#0B1B3A]"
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
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap transition cursor-pointer ${
                  selectedFaculty === fac
                    ? 'bg-[#0B2D6B] text-white'
                    : 'bg-[#E8EFFA] text-[#0B2D6B] hover:bg-[#d8e5fa]'
                }`}
              >
                {fac}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-[#475B7A] text-sm">Loading programmes...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-[15px] border border-[#DCE4F0] p-10 text-center text-[#475B7A]">
            No programmes match your search criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((prog) => (
              <div
                key={prog.id}
                className="bg-white rounded-[15px] border border-[#DCE4F0] p-6 flex flex-col justify-between card-lift"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-bold text-[#0B2D6B] bg-[#E8EFFA] px-2.5 py-1 rounded-full">
                      {prog.faculty}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8F6B0B] bg-[#FBF3D5] px-2.5 py-1 rounded-full">
                      <Award className="w-3.5 h-3.5" />
                      {prog.accreditation_status}
                    </span>
                  </div>

                  <h3 className="text-[20px] font-bold text-[#0B1B3A] mt-2">{prog.name}</h3>

                  <div className="flex flex-wrap gap-4 mt-2 text-[12px] text-[#475B7A] font-medium">
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5 text-[#D4AF37]" />
                      {prog.degree_type}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0B2D6B]" />
                      Duration: {prog.duration}
                    </span>
                  </div>

                  <p className="mt-3 text-[14px] text-[#475B7A] leading-relaxed">{prog.description}</p>
                </div>

                <div className="mt-4 pt-4 border-t border-[#EEF2F8] space-y-2 text-[12px]">
                  {prog.utme_requirements && (
                    <div className="flex items-start gap-2 text-[#475B7A]">
                      <BookOpen className="w-3.5 h-3.5 text-[#0B2D6B] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-[#0B1B3A]">UTME Subjects:</strong> {prog.utme_requirements}
                      </span>
                    </div>
                  )}
                  {prog.career_prospects && (
                    <div className="text-[#475B7A]">
                      <strong className="text-[#0B1B3A]">Career Prospects:</strong> {prog.career_prospects}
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
