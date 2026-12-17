import fs from 'node:fs';
import path from 'node:path';
import { db, UPLOADS_DIR } from './db.ts';

function ensureSampleAssets() {
  const samplesDir = path.join(UPLOADS_DIR, 'samples');
  if (!fs.existsSync(samplesDir)) {
    fs.mkdirSync(samplesDir, { recursive: true });
  }

  const flyerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0B2D6B"/>
      <stop offset="100%" stop-color="#143F8F"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#D4AF37"/>
      <stop offset="100%" stop-color="#F2D16B"/>
    </linearGradient>
  </defs>
  <rect width="800" height="1000" fill="url(#bg)"/>
  <circle cx="720" cy="120" r="180" fill="#D4AF37" fill-opacity="0.12"/>
  <circle cx="80" cy="880" r="220" fill="#D4AF37" fill-opacity="0.14"/>
  <rect x="48" y="48" width="704" height="904" rx="24" fill="none" stroke="url(#gold)" stroke-width="3"/>
  <text x="400" y="130" text-anchor="middle" fill="#F2D16B" font-family="Georgia, serif" font-size="22" letter-spacing="4">REDEEMER'S UNIVERSITY, EDE</text>
  <text x="400" y="175" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-weight="bold" font-size="30">RUNSA CULTURAL &amp; ARTS CARNIVAL</text>
  <rect x="260" y="205" width="280" height="4" fill="url(#gold)"/>
  <text x="400" y="310" text-anchor="middle" fill="#FFFFFF" font-family="Georgia, serif" font-size="56" font-weight="bold">RUNSA WEEK</text>
  <text x="400" y="375" text-anchor="middle" fill="#F2D16B" font-family="Arial, sans-serif" font-size="42" font-weight="bold">2026 EDITION</text>
  <rect x="110" y="430" width="580" height="270" rx="18" fill="#FFFFFF" fill-opacity="0.08" stroke="#FFFFFF" stroke-opacity="0.25"/>
  <text x="400" y="490" text-anchor="middle" fill="#F2D16B" font-family="Arial, sans-serif" font-size="22" font-weight="bold">HIGHLIGHTS</text>
  <text x="400" y="540" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="22">Monday: Opening Symposium &amp; Career Fair</text>
  <text x="400" y="585" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="22">Wednesday: Inter Faculty Marathon &amp; Football</text>
  <text x="400" y="630" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="22">Friday: Cultural Heritage Parade &amp; Gala</text>
  <text x="400" y="675" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="22">Sunday: Thanksgiving Service at Chapel</text>
  <text x="400" y="790" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="24" font-weight="bold">Venue: University Main Auditorium &amp; Sports Complex</text>
  <text x="400" y="840" text-anchor="middle" fill="#F2D16B" font-family="Arial, sans-serif" font-size="22">Running with the Vision • Office of the Social Director</text>
</svg>`;

  const eventBannerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="ebg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071F4A"/>
      <stop offset="55%" stop-color="#0B2D6B"/>
      <stop offset="100%" stop-color="#163F87"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#ebg)"/>
  <circle cx="1050" cy="120" r="240" fill="#D4AF37" fill-opacity="0.18"/>
  <circle cx="160" cy="540" r="190" fill="#FFFFFF" fill-opacity="0.06"/>
  <rect x="44" y="44" width="1112" height="542" rx="22" fill="none" stroke="#D4AF37" stroke-opacity="0.75" stroke-width="2"/>
  <text x="90" y="130" fill="#F2D16B" font-family="Arial, sans-serif" font-size="22" font-weight="bold" letter-spacing="3">RUNSA OFFICIAL CAMPUS EVENT</text>
  <text x="90" y="220" fill="#FFFFFF" font-family="Georgia, serif" font-size="54" font-weight="bold">RUNSA Innovation &amp; Leadership</text>
  <text x="90" y="290" fill="#FFFFFF" font-family="Georgia, serif" font-size="54" font-weight="bold">Summit 2026</text>
  <text x="90" y="365" fill="#DCE7FF" font-family="Arial, sans-serif" font-size="26">Building Purpose Driven Leaders • Redeemer's University, Ede</text>
  <rect x="90" y="430" width="380" height="72" rx="12" fill="#D4AF37"/>
  <text x="280" y="475" text-anchor="middle" fill="#071F4A" font-family="Arial, sans-serif" font-size="24" font-weight="bold">Main Auditorium • 10:00 AM</text>
</svg>`;

  const wellbeingFlyerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="wbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071F4A"/>
      <stop offset="100%" stop-color="#0B2D6B"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" rx="20" fill="url(#wbg)"/>
  <circle cx="690" cy="95" r="140" fill="#D4AF37" fill-opacity="0.14"/>
  <text x="54" y="96" fill="#F2D16B" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="bold" letter-spacing="2">STUDENT WELFARE</text>
  <text x="54" y="190" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="64" font-weight="800">Take a</text>
  <text x="54" y="266" fill="#FFFFFF" font-family="Inter, Arial, sans-serif" font-size="64" font-weight="800">wellbeing break.</text>
  <text x="54" y="340" fill="#D7E4FA" font-family="Inter, Arial, sans-serif" font-size="24">Peer support  •  Conversations  •  Resources</text>
  <rect x="54" y="395" width="320" height="56" rx="10" fill="#D4AF37"/>
  <text x="214" y="431" text-anchor="middle" fill="#071F4A" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="bold">RUNSA Welfare Directorate</text>
</svg>`;

  const gallerySvgs: Array<[string, string]> = [
    [
      'gallery-auditorium.svg',
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <defs>
    <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#070d1f"/>
      <stop offset="55%" stop-color="#0f2554"/>
      <stop offset="100%" stop-color="#1b3a7a"/>
    </linearGradient>
    <radialGradient id="g1r" cx="72%" cy="28%" r="48%">
      <stop offset="0%" stop-color="#e3b83e" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#e3b83e" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#g1)"/>
  <rect width="1200" height="800" fill="url(#g1r)"/>
  <path d="M0 640 Q320 510 640 590 T1200 540 L1200 800 L0 800 Z" fill="#05070c" fill-opacity="0.52"/>
  <circle cx="880" cy="240" r="140" fill="none" stroke="#e3b83e" stroke-opacity="0.4" stroke-width="2"/>
  <circle cx="880" cy="240" r="95" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.5"/>
  <text x="84" y="540" fill="#e3b83e" font-family="Arial, sans-serif" font-size="20" letter-spacing="4">REDEEMER'S UNIVERSITY · EDE</text>
  <text x="84" y="610" fill="#ffffff" font-family="Georgia, serif" font-size="52">Main Auditorium</text>
  <text x="84" y="665" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="24">Opening Convocation &amp; Matriculation Assembly</text>
</svg>`,
    ],
    [
      'gallery-carnival.svg',
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <defs>
    <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#19100a"/>
      <stop offset="55%" stop-color="#4d2c12"/>
      <stop offset="100%" stop-color="#1a120b"/>
    </linearGradient>
    <radialGradient id="g2r" cx="25%" cy="35%" r="55%">
      <stop offset="0%" stop-color="#e3b83e" stop-opacity="0.38"/>
      <stop offset="100%" stop-color="#e3b83e" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#g2)"/>
  <rect width="1200" height="800" fill="url(#g2r)"/>
  <circle cx="300" cy="280" r="180" fill="#e3b83e" fill-opacity="0.1"/>
  <circle cx="960" cy="180" r="220" fill="#3b82f6" fill-opacity="0.12"/>
  <text x="84" y="540" fill="#e3b83e" font-family="Arial, sans-serif" font-size="20" letter-spacing="4">CULTURAL &amp; ARTS CARNIVAL</text>
  <text x="84" y="610" fill="#ffffff" font-family="Georgia, serif" font-size="52">RUNSA Week Parade</text>
  <text x="84" y="665" fill="#e2e8f0" font-family="Arial, sans-serif" font-size="24">Heritage showcase across faculties and halls of residence</text>
</svg>`,
    ],
    [
      'gallery-sports.svg',
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <defs>
    <linearGradient id="g3" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#061614"/>
      <stop offset="55%" stop-color="#0d3630"/>
      <stop offset="100%" stop-color="#071019"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#g3)"/>
  <circle cx="920" cy="220" r="170" fill="#e3b83e" fill-opacity="0.16"/>
  <rect x="84" y="110" width="1032" height="340" rx="28" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="2"/>
  <circle cx="600" cy="280" r="90" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2"/>
  <text x="84" y="540" fill="#e3b83e" font-family="Arial, sans-serif" font-size="20" letter-spacing="4">RUN SPORTS COMPLEX</text>
  <text x="84" y="610" fill="#ffffff" font-family="Georgia, serif" font-size="52">Vice Chancellor's Cup</text>
  <text x="84" y="665" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="24">Inter faculty championship finals and track relays</text>
</svg>`,
    ],
    [
      'gallery-research.svg',
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800">
  <defs>
    <linearGradient id="g4" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0a0f1f"/>
      <stop offset="55%" stop-color="#17284a"/>
      <stop offset="100%" stop-color="#080c17"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="800" fill="url(#g4)"/>
  <circle cx="840" cy="260" r="210" fill="#3b82f6" fill-opacity="0.18"/>
  <circle cx="720" cy="260" r="110" fill="none" stroke="#3b82f6" stroke-opacity="0.4" stroke-width="2"/>
  <circle cx="910" cy="290" r="75" fill="none" stroke="#e3b83e" stroke-opacity="0.45" stroke-width="2"/>
  <text x="84" y="540" fill="#3b82f6" font-family="Arial, sans-serif" font-size="20" letter-spacing="4">ACEGID &amp; COMPUTING HUB</text>
  <text x="84" y="610" fill="#ffffff" font-family="Georgia, serif" font-size="52">Innovation &amp; Genomics</text>
  <text x="84" y="665" fill="#cbd5e1" font-family="Arial, sans-serif" font-size="24">Student research symposium and digital design labs</text>
</svg>`,
    ],
  ];

  const sampleFlyerPath = path.join(samplesDir, 'runsa-week-flyer.svg');
  const sampleBannerPath = path.join(samplesDir, 'leadership-summit-banner.svg');
  const wellbeingPath = path.join(samplesDir, 'campus-wellbeing-flyer.svg');

  fs.writeFileSync(sampleFlyerPath, flyerSvg, 'utf8');
  fs.writeFileSync(sampleBannerPath, eventBannerSvg, 'utf8');
  fs.writeFileSync(wellbeingPath, wellbeingFlyerSvg, 'utf8');
  for (const [filename, content] of gallerySvgs) {
    fs.writeFileSync(path.join(samplesDir, filename), content, 'utf8');
  }
}

export function seedDatabase() {
  ensureSampleAssets();

  const existingInfo = db.prepare('SELECT id FROM association_info WHERE id = 1').get();
  if (!existingInfo) {
    const governance = JSON.stringify([
      {
        title: 'Executive Council (EC)',
        summary:
          'Led by the RUNSA President and elected officers responsible for day to day student administration, welfare advocacy, academic liaison, and campus programming.',
      },
      {
        title: 'Student Representative Council (SRC)',
        summary:
          'The legislative arm composed of elected senators across all faculties and halls of residence, overseeing budget approvals, bills, and student oversight.',
      },
      {
        title: 'Student Welfare Scheme (STUWES) Liaison',
        summary:
          'Works directly with the Directorate of Student Affairs to manage hostel upkeep, healthcare access, shuttle services, and confidential student complaints.',
      },
      {
        title: 'Judicial & Ethics Committee',
        summary:
          'Upholds the RUNSA Constitution, arbitrates inter association disputes, and ensures transparent electoral and financial conduct.',
      },
    ]);

    db.prepare(`
      INSERT INTO association_info (
        id, name, acronym, university_name, motto, established_year, current_session,
        hero_headline, hero_subheadline, announcement_banner,
        about_summary, history, mission, vision, governance_structure,
        contact_email, contact_phone, secretariat_address, office_hours
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      "Redeemer's University Students' Association",
      'RUNSA',
      "Redeemer's University, Ede",
      'Running with the Vision',
      '2008',
      '2025/2026 Academic Session',
      'Your Voice, Welfare & Campus Community at Redeemer’s University',
      'The official student representative portal for RUNSA. Connect with executives, explore accredited programmes, read official memos, discover campus events, navigate Ede campus, and submit welfare reports.',
      '2025/2026 Second Semester Academic Calendar & Hostel Shuttle Schedule now available in Memos & Flyers.',
      "Redeemer's University Students' Association (RUNSA) is the official, NUC compliant umbrella student body representing all undergraduate students of Redeemer's University, Ede, Osun State. Grounded in Christian character, academic excellence, and servant leadership, RUNSA serves as the constructive bridge between students and university management.",
      'Inaugurated on January 8, 2008, RUNSA was established to cultivate responsible student leadership in harmony with the faith based ethos of Redeemer’s University. Following the institution’s relocation to its permanent 812 hectare campus in Ede, Osun State, RUNSA has grown into a vibrant governance, welfare, cultural, and innovation hub supporting nine faculties and thousands of scholars.',
      'To champion student welfare, foster academic and spiritual growth, uphold transparent representation, and organize enriching campus experiences in partnership with university management.',
      'To raise God fearing, visionary, and socially responsible student leaders who model excellence and integrity within Redeemer’s University and beyond.',
      governance,
      'runsa@run.edu.ng',
      '+234 (0) 803 456 7890',
      "RUNSA Secretariat, Student Affairs Complex, Redeemer's University, Gbongan Oshogbo Road, P.M.B. 230, Ede, Osun State",
      'Monday to Friday: 8:30 AM to 4:30 PM'
    );
  }

  const execCount = db.prepare('SELECT COUNT(*) as count FROM executives').get() as { count: number };
  if (execCount.count === 0) {
    const insertExec = db.prepare(`
      INSERT INTO executives (
        full_name, position, tenure_type, session_year, faculty, department, level,
        bio, manifesto_quote, email, photo_url, display_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const executivesSeed = [
      // Current 2025/2026 Executives
      [
        'Oluwadamilare Adeyemi',
        'President',
        'current',
        '2025/2026',
        'Faculty of Law',
        'Law',
        '500 Level',
        'Leading the 2025/2026 RUNSA Executive Council with a focus on digital welfare responsiveness, academic mentorship, and enhanced campus shuttle coordination.',
        'Servant leadership means listening first, acting transparently, and leaving every hall and faculty better than we met it.',
        'president.runsa@run.edu.ng',
        '',
        1,
      ],
      [
        'Chidinma Okafor',
        'Vice President',
        'current',
        '2025/2026',
        'Faculty of Basic Medical Sciences',
        'Nursing Science',
        '400 Level',
        'Coordinates female hostel welfare, health awareness campaigns, academic support clinics, and inter faculty student initiatives.',
        'Every scholar deserves a safe, supportive campus environment where health and academics thrive side by side.',
        'vp.runsa@run.edu.ng',
        '',
        2,
      ],
      [
        'Ibrahim Babatunde',
        'General Secretary',
        'current',
        '2025/2026',
        'Faculty of Computing & Digital Technologies',
        'Computer Science',
        '400 Level',
        'Custodian of RUNSA official records, executive council minutes, official memos, and student correspondence with university administration.',
        'Clear communication builds trust between the student body and campus leadership.',
        'gensec.runsa@run.edu.ng',
        '',
        3,
      ],
      [
        'Temiloluwa Adesina',
        'Financial Secretary',
        'current',
        '2025/2026',
        'Faculty of Management Sciences',
        'Accounting',
        '400 Level',
        'Maintains transparent RUNSA dues ledgers, quarterly financial audits, and budget allocations for student clubs and events.',
        'Accountability in every naira entrusted to student leadership.',
        'finsec.runsa@run.edu.ng',
        '',
        4,
      ],
      [
        'Samuel Etim',
        'Welfare Director',
        'current',
        '2025/2026',
        'Faculty of Engineering & Technology',
        'Electrical & Electronics Engineering',
        '400 Level',
        'Oversees STUWES welfare tickets, hostel maintenance follow ups, cafeteria quality reviews, and campus power/water escalation.',
        'Prompt action on everyday student needs is the true measure of student governance.',
        'welfare.runsa@run.edu.ng',
        '',
        5,
      ],
      [
        'Deborah Ogunleye',
        'Public Relations Officer (PRO)',
        'current',
        '2025/2026',
        'Faculty of Social Sciences',
        'Mass Communication',
        '400 Level',
        'Leads RUNSA media communications, verified circulars, digital flyers, and campus press engagement.',
        'Timely, verified, and creative storytelling for the Redeemer’s University community.',
        'pro.runsa@run.edu.ng',
        '',
        6,
      ],
      [
        'Favour Nwosu',
        'Social & Cultural Director',
        'current',
        '2025/2026',
        'Faculty of Humanities',
        'Theatre Arts & Film Studies',
        '400 Level',
        'Curates RUNSA Week, Cultural Carnival, creative showcases, and wholesome student social engagements.',
        'Celebrating our rich cultural heritage with grace, unity, and excellence.',
        'social.runsa@run.edu.ng',
        '',
        7,
      ],
      [
        'Toluwani Balogun',
        'Sports Director',
        'current',
        '2025/2026',
        'Faculty of Natural Sciences',
        'Biochemistry',
        '400 Level',
        'Directs inter faculty football leagues, Vice Chancellor’s Cup, RUNSA Marathon, and indoor athletics.',
        'Discipline on the pitch strengthens unity across all faculties.',
        'sports.runsa@run.edu.ng',
        '',
        8,
      ],
      // Past Executives (2024/2025 & 2023/2024)
      [
        'Moyosoreoluwa Williams',
        'President',
        'past',
        '2024/2025',
        'Faculty of Social Sciences',
        'Economics',
        'Graduated',
        'Championed the launch of the digital welfare tracking desk and expanded the RUNSA Peer Tutoring Network across all first year courses.',
        'Progress is a relay; we ran our leg with diligence and faith.',
        '',
        '',
        1,
      ],
      [
        'Kelechi Nwachukwu',
        'Vice President',
        'past',
        '2024/2025',
        'Faculty of Law',
        'Law',
        'Graduated',
        'Coordinated female empowerment workshops, moot court sponsorships, and hostel solar study hub upgrades.',
        'Empowered students shape a stronger academic community.',
        '',
        '',
        2,
      ],
      [
        'Ayomide Oladipo',
        'General Secretary',
        'past',
        '2024/2025',
        'Faculty of Natural Sciences',
        'Microbiology',
        'Graduated',
        'Digitized RUNSA secretariat archives and streamlined faculty senator reporting.',
        'Orderly documentation preserves institutional memory.',
        '',
        '',
        3,
      ],
      [
        'Daniel Adebayo',
        'President',
        'past',
        '2023/2024',
        'Faculty of Engineering & Technology',
        'Civil Engineering',
        'Graduated',
        'Spearheaded campus shuttle route expansion and the 15th Anniversary RUNSA Homecoming Symposium.',
        'Visionary service leaves footprints that endure.',
        '',
        '',
        1,
      ],
      [
        'Grace Ekpo',
        'Welfare Director',
        'past',
        '2023/2024',
        'Faculty of Basic Medical Sciences',
        'Medical Laboratory Science',
        'Graduated',
        'Established the annual campus health & blood donation drive in collaboration with the University Health Centre.',
        'Caring for student wellbeing is a sacred trust.',
        '',
        '',
        4,
      ],
    ];

    for (const row of executivesSeed) {
      insertExec.run(...row);
    }
  }

  const progCount = db.prepare('SELECT COUNT(*) as count FROM programmes').get() as { count: number };
  if (progCount.count === 0) {
    const insertProg = db.prepare(`
      INSERT INTO programmes (
        name, faculty, degree_type, duration, accreditation_status,
        utme_requirements, description, career_prospects, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    const programmesSeed = [
      [
        'LL.B. Law',
        'Faculty of Law',
        'Undergraduate',
        '5 Years',
        'NUC & Council of Legal Education Accredited',
        'English Language, Literature in English, CRS/IRS, and any other Arts or Social Science subject.',
        'Rigorous legal training combining Nigerian statutory law, jurisprudence, advocacy, and moot court practice rooted in ethical integrity.',
        'Legal Practitioner, Corporate Counsel, Judicial Officer, Policy Analyst, Arbitrator',
      ],
      [
        'B.Sc. Computer Science',
        'Faculty of Computing & Digital Technologies',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Mathematics, Physics, and Chemistry or Biology.',
        'Covers software engineering, artificial intelligence, algorithms, cybersecurity, cloud systems, and applied research.',
        'Software Engineer, AI/ML Engineer, Systems Architect, Data Scientist, Product Technologist',
      ],
      [
        'B.Sc. Cyber Security',
        'Faculty of Computing & Digital Technologies',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Mathematics, Physics, and Chemistry.',
        'Specialized training in network defense, digital forensics, cryptography, ethical hacking, and enterprise security governance.',
        'Security Analyst, Penetration Tester, Incident Responder, Security Architect',
      ],
      [
        'B.Sc. Information Technology',
        'Faculty of Computing & Digital Technologies',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Mathematics, Physics, and any other Science subject.',
        'Focuses on enterprise IT infrastructure, web & mobile systems, database administration, and digital transformation.',
        'IT Consultant, Cloud Administrator, Full Stack Developer, Systems Analyst',
      ],
      [
        'B.Eng. Civil Engineering',
        'Faculty of Engineering & Technology',
        'Undergraduate',
        '5 Years',
        'NUC & COREN Accredited',
        'English Language, Mathematics, Physics, and Chemistry.',
        'Structural design, geotechnical engineering, water resources, transportation systems, and sustainable infrastructure.',
        'Structural Engineer, Construction Manager, Infrastructure Consultant, Urban Engineer',
      ],
      [
        'B.Eng. Electrical & Electronics Engineering',
        'Faculty of Engineering & Technology',
        'Undergraduate',
        '5 Years',
        'NUC & COREN Accredited',
        'English Language, Mathematics, Physics, and Chemistry.',
        'Power systems, embedded electronics, telecommunications, control engineering, and renewable energy design.',
        'Power Systems Engineer, Embedded Systems Engineer, Telecom Engineer, Automation Lead',
      ],
      [
        'B.Eng. Mechanical Engineering',
        'Faculty of Engineering & Technology',
        'Undergraduate',
        '5 Years',
        'NUC & COREN Accredited',
        'English Language, Mathematics, Physics, and Chemistry.',
        'Thermodynamics, fluid mechanics, CAD/CAM manufacturing, robotics, and energy conversion systems.',
        'Mechanical Design Engineer, Energy Systems Engineer, Manufacturing Lead, Robotics Engineer',
      ],
      [
        'B.NSc. Nursing Science',
        'Faculty of Basic Medical Sciences',
        'Undergraduate',
        '5 Years',
        'NUC & NMCN Accredited',
        'English Language, Biology, Chemistry, and Physics.',
        'Comprehensive clinical nursing education combining anatomy, pharmacology, community health, and hospital rotations.',
        'Registered Nurse, Midwife, Public Health Nurse, Clinical Educator, Nurse Administrator',
      ],
      [
        'B.MLS. Medical Laboratory Science',
        'Faculty of Basic Medical Sciences',
        'Undergraduate',
        '5 Years',
        'NUC & MLSCN Accredited',
        'English Language, Biology, Chemistry, and Physics.',
        'Diagnostic training across clinical chemistry, haematology, medical microbiology, and histopathology.',
        'Medical Laboratory Scientist, Clinical Researcher, Diagnostic Lab Director',
      ],
      [
        'B.Sc. Physiotherapy',
        'Faculty of Basic Medical Sciences',
        'Undergraduate',
        '5 Years',
        'NUC Accredited',
        'English Language, Biology, Chemistry, and Physics.',
        'Rehabilitation sciences, musculoskeletal therapy, neuro rehabilitation, and sports physiotherapy.',
        'Clinical Physiotherapist, Sports Rehabilitation Specialist, Ergonomics Consultant',
      ],
      [
        'B.Sc. Biochemistry',
        'Faculty of Natural Sciences',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Biology, Chemistry, and Physics.',
        'Molecular biology, enzymology, nutritional biochemistry, and biotechnology research in well equipped laboratories.',
        'Biochemist, Pharmaceutical Researcher, Quality Control Analyst, Biotech Specialist',
      ],
      [
        'B.Sc. Microbiology',
        'Faculty of Natural Sciences',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Biology, Chemistry, and Physics.',
        'Home to globally recognized infectious disease & genomics research (ACEGID) alongside industrial and environmental microbiology.',
        'Microbiologist, Genomics Researcher, Public Health Specialist, Food Safety Scientist',
      ],
      [
        'B.Sc. Accounting',
        'Faculty of Management Sciences',
        'Undergraduate',
        '4 Years',
        'NUC & ICAN Accredited',
        'English Language, Mathematics, Economics, and any Management/Social Science subject.',
        'Financial reporting, auditing, taxation, forensic accounting, and corporate governance aligned with ICAN exemptions.',
        'Chartered Accountant, Auditor, Tax Consultant, Chief Financial Officer',
      ],
      [
        'B.Sc. Business Administration',
        'Faculty of Management Sciences',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Mathematics, Economics, and any Management/Social Science subject.',
        'Strategic management, entrepreneurship, operations, human resources, and modern organizational leadership.',
        'Business Strategist, Entrepreneur, Operations Manager, Management Consultant',
      ],
      [
        'B.Sc. Mass Communication',
        'Faculty of Social Sciences',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Literature in English, and two Social Science or Arts subjects.',
        'Journalism, broadcast production, digital media, public relations, and strategic corporate communication.',
        'Broadcast Journalist, PR Strategist, Digital Media Producer, Corporate Communications Lead',
      ],
      [
        'B.Sc. Economics',
        'Faculty of Social Sciences',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Mathematics, Economics, and one other Social Science subject.',
        'Microeconomics, macroeconomics, econometrics, development policy, and quantitative financial analysis.',
        'Economist, Policy Advisor, Investment Analyst, Development Researcher',
      ],
      [
        'B.Sc. Psychology',
        'Faculty of Social Sciences',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Biology, and any two Social Science/Arts subjects.',
        'Clinical, organizational, developmental, and cognitive psychology with strong empirical research methods.',
        'Clinical Psychologist, HR & Organizational Consultant, Counsellor, Behavioral Researcher',
      ],
      [
        'B.A. Theatre Arts & Film Studies',
        'Faculty of Humanities',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, Literature in English, and two Arts/Social Science subjects.',
        'Stage performance, directing, screenwriting, cinematography, and cultural media production.',
        'Film Director, Actor, Screenwriter, Stage Producer, Creative Director',
      ],
      [
        'B.A. History & International Studies',
        'Faculty of Humanities',
        'Undergraduate',
        '4 Years',
        'NUC Full Accreditation',
        'English Language, History/Government, and two Arts or Social Science subjects.',
        'Diplomacy, global affairs, African history, peace & conflict resolution, and international law foundations.',
        'Diplomat, Foreign Affairs Analyst, Archivist, NGO Program Officer',
      ],
      [
        'B.Sc. Architecture',
        'Faculty of Built Environment Studies',
        'Undergraduate',
        '4 Years',
        'NUC Accredited',
        'English Language, Mathematics, Physics, and Chemistry/Geography/Technical Drawing.',
        'Architectural studio design, sustainable tropical architecture, urban planning, and digital BIM modeling.',
        'Architect, Urban Designer, Sustainable Building Consultant, Project Manager',
      ],
      [
        'M.Sc. / Ph.D. Molecular Biology & Genomics',
        'Faculty of Natural Sciences',
        'Postgraduate',
        '2 to 4 Years',
        'NUC & World Bank ACEGID Supported',
        'Relevant Bachelor’s degree (minimum Second Class Lower) and transcript.',
        'Advanced postgraduate genomics, bioinformatics, and infectious disease diagnostics research at Redeemer’s University.',
        'Principal Investigator, Bioinformatics Scientist, University Lecturer, Global Health Lead',
      ],
    ];

    for (const row of programmesSeed) {
      insertProg.run(...row);
    }
  }

  const memoCount = db.prepare('SELECT COUNT(*) as count FROM memos').get() as { count: number };
  if (memoCount.count === 0) {
    const insertMemo = db.prepare(`
      INSERT INTO memos (
        title, category, reference_code, issued_by, summary, file_url, file_name,
        file_type, is_pinned, published_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertMemo.run(
      'RUNSA Week & Cultural Carnival 2026 Official Flyer',
      'Event Flyer',
      'RUNSA/SOC/2026/019',
      'Office of the Social & Cultural Director',
      'Official schedule and guidelines for the 2026 RUNSA Cultural & Arts Carnival, Inter Faculty Marathon, and Career Symposium across the Ede Campus.',
      '/uploads/samples/runsa-week-flyer.svg',
      'runsa-week-flyer.svg',
      'image',
      1,
      '2026-12-04'
    );

    insertMemo.run(
      'Second Semester Campus Shuttle Timetable & Hostel Curfew Reminder',
      'Official Memo',
      'RUNSA/GEN/2026/042',
      'Office of the General Secretary',
      'Students are notified of the updated campus shuttle dispatch intervals between the Main Gate, Academic Blocks, and Halls of Residence (6:45 AM to 9:30 PM daily).',
      '',
      '',
      'none',
      1,
      '2026-12-02'
    );

    insertMemo.run(
      'Call for Submissions: STUWES Mid Semester Hostel & Cafeteria Audit',
      'Welfare Notice',
      'RUNSA/WEL/2026/011',
      'RUNSA Welfare Directorate',
      'All Hall Representatives and students experiencing plumbing, electrical, or WiFi issues in hostels are encouraged to log tickets via the Complaints Portal for immediate escalation.',
      '',
      '',
      'none',
      0,
      '2026-11-26'
    );

    insertMemo.run(
      'SRC Plenary Sitting & Constitutional Review Public Hearing',
      'SRC Bulletin',
      'RUNSA/SRC/2026/008',
      'Clerk of the Student Representative Council',
      'Notice of open gallery plenary sitting at the Student Affairs Auditorium. Faculty senators will review the 2025/2026 mid year budget report and student club grants.',
      '',
      '',
      'none',
      0,
      '2026-11-18'
    );
  }

  const eventCount = db.prepare('SELECT COUNT(*) as count FROM events').get() as { count: number };
  if (eventCount.count === 0) {
    const insertEvent = db.prepare(`
      INSERT INTO events (
        title, category, event_date, start_time, end_time, venue, organizer,
        description, banner_url, is_featured, rsvp_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertEvent.run(
      'RUNSA Innovation & Leadership Summit 2026',
      'Career & Tech',
      '2026-12-18',
      '10:00 AM',
      '03:00 PM',
      'University Main Auditorium',
      'RUNSA Executive Council & Career Unit',
      'A flagship campus conference bringing together alumni founders, tech engineers, legal practitioners, and biomedical researchers to mentor Redeemer’s University undergraduates.',
      '/uploads/samples/leadership-summit-banner.svg',
      1,
      184
    );

    insertEvent.run(
      'RUNSA Cultural Heritage Parade & Arts Night',
      'Cultural',
      '2026-12-22',
      '04:00 PM',
      '08:00 PM',
      'University Main Auditorium Forecourt',
      'Office of the Social & Cultural Director',
      'Celebrating Nigeria’s rich cultural diversity through traditional attire showcases, drama presentations by Theatre Arts, spoken word, and acoustic praise.',
      '/uploads/samples/runsa-week-flyer.svg',
      1,
      246
    );

    insertEvent.run(
      'Vice Chancellor’s Cup Inter Faculty Football Final',
      'Sports',
      '2027-01-14',
      '03:30 PM',
      '06:00 PM',
      'RUN Sports Complex Main Pitch',
      'RUNSA Sports Directorate',
      'Championship match between Faculty of Engineering & Technology and Faculty of Social Sciences, preceded by the 4x100m inter hall relay.',
      '',
      0,
      132
    );

    insertEvent.run(
      'RUNSA Town Hall & Welfare Dialogue',
      'Town Hall',
      '2027-01-21',
      '02:00 PM',
      '04:30 PM',
      'Student Affairs Multipurpose Hall',
      'RUNSA President & SRC Leadership',
      'Open interactive Q&A session with the Executive Council, Hall Wardens, and Directorate of Student Affairs on hostel upgrades, ICT bandwidth, and exam prep.',
      '',
      0,
      97
    );
  }

  const complaintCount = db.prepare('SELECT COUNT(*) as count FROM complaints').get() as { count: number };
  if (complaintCount.count === 0) {
    const insertComplaint = db.prepare(`
      INSERT INTO complaints (
        tracking_code, student_name, matric_number, student_email, faculty,
        is_anonymous, category, priority, subject, description, location,
        status, admin_response, responded_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertComplaint.run(
      'RUNSA261042',
      'Anonymous',
      '',
      '',
      'Faculty of Natural Sciences',
      1,
      'Hostel & Accommodation',
      'High',
      'Streetlight outage along Male Hostel walkway',
      'Three solar lampposts along the walkway between the Male Hostel block and the Cafeteria have been flickering/off since Monday evening, making night movement dim.',
      'Male Hostel Walkway',
      'Resolved',
      'Works & Physical Planning unit replaced the solar inverter batteries on Dec 3. Lighting is now restored.',
      '2026-12-03 14:20:00',
      '2026-12-01 19:45:00'
    );

    insertComplaint.run(
      'RUNSA261089',
      'Toluwanimi Adeoye',
      'RUN/CMP/23/14502',
      'adeoye.t@run.edu.ng',
      'Faculty of Computing & Digital Technologies',
      0,
      'ICT & Student Portal',
      'Medium',
      'Eduroam WiFi drop offs in New Lecture Theatre',
      'Campus WiFi disconnects every 15 minutes during afternoon software engineering lectures in Lecture Theatre B.',
      'Faculty of Computing Lecture Theatre B',
      'In Review',
      'Escalated to the Directorate of ICT. Access point firmware inspection scheduled for this Friday.',
      '2026-12-07 11:10:00',
      '2026-12-06 15:30:00'
    );

    insertComplaint.run(
      'RUNSA261104',
      'Anonymous',
      '',
      '',
      'Faculty of Social Sciences',
      1,
      'Transport & Shuttle',
      'Medium',
      'Additional morning shuttle needed at 7:45 AM peak',
      'Students queued at the Hostel Bus Stop around 7:45 AM often wait 20+ minutes for a second shuttle ahead of 8:00 AM lectures.',
      'Hostel Bus Stop',
      'Pending',
      '',
      '',
      '2026-12-09 08:15:00'
    );
  }

  const landmarkCount = db.prepare('SELECT COUNT(*) as count FROM campus_landmarks').get() as { count: number };
  if (landmarkCount.count === 0) {
    const insertLandmark = db.prepare(`
      INSERT INTO campus_landmarks (name, category, latitude, longitude, description, hours)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const landmarks = [
      [
        "Redeemer's University Main Gate (Ede)",
        'Landmark',
        7.6762,
        4.4561,
        'Primary university entrance off Gbongan Oshogbo Road, Ede, Osun State. Campus security check and shuttle terminal.',
        'Open 24 Hours',
      ],
      [
        'University Senate Building',
        'Governance',
        7.6810,
        4.4581,
        'Central administrative hub housing the Vice Chancellor’s Office, Registry, Bursary, and Senate Chamber.',
        'Mon to Fri: 8:00 AM to 4:00 PM',
      ],
      [
        'RUNSA Secretariat & Student Affairs Complex',
        'Governance',
        7.6818,
        4.4572,
        'Official headquarters of the Redeemer’s University Students’ Association (RUNSA), SRC Chamber, and STUWES Welfare Desk.',
        'Mon to Fri: 8:30 AM to 4:30 PM',
      ],
      [
        'University Main Auditorium & Chapel',
        'Landmark',
        7.6802,
        4.4590,
        'Venue for Chapel services, Matriculation, Convocation, RUNSA Week, and major university conferences.',
        '6:00 AM to 9:00 PM',
      ],
      [
        'Tekena Tamuno University Library',
        'Academic',
        7.6814,
        4.4596,
        'Main academic library featuring quiet reading halls, digital library workstations, law reference wing, and postgraduate study rooms.',
        'Mon to Sat: 8:00 AM to 10:00 PM',
      ],
      [
        'Faculty of Natural Sciences & ACEGID Research Hub',
        'Academic',
        7.6826,
        4.4589,
        'Houses Biochemistry, Microbiology, and the African Centre of Excellence for Genomics of Infectious Diseases (ACEGID).',
        'Mon to Fri: 8:00 AM to 6:00 PM',
      ],
      [
        'Faculty of Computing, Law & Management Complex',
        'Academic',
        7.6806,
        4.4566,
        'Academic lecture theatres, Moot Courtroom, Computer Science labs, and Management Sciences faculty offices.',
        'Mon to Fri: 8:00 AM to 6:00 PM',
      ],
      [
        'University Health Centre',
        'Welfare & Health',
        7.6793,
        4.4573,
        '24/7 campus medical clinic providing outpatient consultations, emergency care, and student immunization services.',
        'Open 24 Hours',
      ],
      [
        'Student Halls of Residence & Cafeteria Zone',
        'Hostel',
        7.6834,
        4.4564,
        'Undergraduate residential halls, student cafeteria plaza, mini mart, and evening study gazebos.',
        'Curfew: 10:00 PM',
      ],
      [
        'RUN Sports Complex & Athletics Pitch',
        'Sports & Recreation',
        7.6788,
        4.4604,
        'Standard football pitch, athletics track, basketball and volleyball courts hosting RUNSA Cup and University Games.',
        '6:00 AM to 7:00 PM',
      ],
    ];

    for (const row of landmarks) {
      insertLandmark.run(...row);
    }
  }

  const galleryCount = db.prepare('SELECT COUNT(*) as count FROM gallery_items').get() as { count: number };
  if (galleryCount.count === 0) {
    const insertGallery = db.prepare(`
      INSERT INTO gallery_items (
        title, category, caption, event_date, photographer, image_url, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const gallerySeed: Array<[string, string, string, string, string, string, number]> = [
      [
        'Main Auditorium Assembly',
        'Campus Life',
        'Students and faculty gathered at the University Main Auditorium for the opening academic session convocation.',
        '2026-10-18',
        'RUNSA Press & Media',
        '/uploads/samples/gallery-auditorium.svg',
        1,
      ],
      [
        'RUNSA Cultural Heritage Parade',
        'RUNSA Week',
        'Colourful cultural procession across the Ede campus celebrating unity across all nine faculties.',
        '2026-11-14',
        'Office of the PRO',
        '/uploads/samples/gallery-carnival.svg',
        1,
      ],
      [
        'Innovation & Leadership Summit',
        'Leadership',
        'Alumni founders, student executives, and keynote speakers sharing practical insights on career and service.',
        '2026-12-01',
        'RUNSA Media Unit',
        '/uploads/samples/leadership-summit-banner.svg',
        1,
      ],
      [
        'Vice Chancellor’s Cup Finals',
        'Sports',
        'High energy football and athletics championship afternoon at the RUN Sports Complex main pitch.',
        '2026-11-28',
        'Sports Directorate',
        '/uploads/samples/gallery-sports.svg',
        0,
      ],
      [
        'ACEGID & Computing Research Showcase',
        'Academics & Research',
        'Undergraduate scholars presenting software engineering builds and molecular biology posters.',
        '2026-11-10',
        'Academic Unit',
        '/uploads/samples/gallery-research.svg',
        0,
      ],
      [
        'Student Wellbeing Week',
        'Campus Life',
        'Peer support circles and wellness outreach organised by the RUNSA Welfare Directorate.',
        '2026-10-25',
        'Welfare Directorate',
        '/uploads/samples/campus-wellbeing-flyer.svg',
        0,
      ],
    ];

    for (const row of gallerySeed) {
      insertGallery.run(...row);
    }
  }
}
