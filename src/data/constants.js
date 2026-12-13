export const OFFICIAL_SUPPORT_EMAIL = "yourfuturewithestage@gmail.com";
export const OFFICIAL_SUPPORT_MAILTO = `mailto:${OFFICIAL_SUPPORT_EMAIL}`;

export const MOROCCO_REGIONS = [
  { code: "MA-01", en: "Tanger-Tétouan-Al Hoceïma", fr: "Tanger-Tétouan-Al Hoceïma", ar: "طنجة-تطوان-الحسيمة" },
  { code: "MA-02", en: "L'Oriental", fr: "L'Oriental", ar: "الشرق" },
  { code: "MA-03", en: "Fès-Meknès", fr: "Fès-Meknès", ar: "فاس-مكناس" },
  { code: "MA-04", en: "Rabat-Salé-Kénitra", fr: "Rabat-Salé-Kénitra", ar: "الرباط-سلا-القنيطرة" },
  { code: "MA-05", en: "Béni Mellal-Khénifra", fr: "Béni Mellal-Khénifra", ar: "بني ملال-خنيفرة" },
  { code: "MA-06", en: "Casablanca-Settat", fr: "Casablanca-Settat", ar: "الدار البيضاء-سطات" },
  { code: "MA-07", en: "Marrakech-Safi", fr: "Marrakech-Safi", ar: "مراكش-آسفي" },
  { code: "MA-08", en: "Drâa-Tafilalet", fr: "Drâa-Tafilalet", ar: "درعة-تافيلالت" },
  { code: "MA-09", en: "Souss-Massa", fr: "Souss-Massa", ar: "سوس-ماسة" },
  { code: "MA-10", en: "Guelmim-Oued Noun", fr: "Guelmim-Oued Noun", ar: "كلميم-واد نون" },
  { code: "MA-11", en: "Laâyoune-Sakia El Hamra", fr: "Laâyoune-Sakia El Hamra", ar: "العيون-الساقية الحمراء" },
  { code: "MA-12", en: "Dakhla-Oued Ed-Dahab", fr: "Dakhla-Oued Ed-Dahab", ar: "الداخلة-وادي الذهب" },
];

export const MOROCCO_CITIES = [
  "Casablanca",
  "Rabat",
  "Salé",
  "Marrakech",
  "Fès",
  "Tanger",
  "Agadir",
  "Oujda",
  "Meknès",
  "Tétouan",
  "Kénitra",
  "El Jadida",
  "Safi",
  "Laâyoune",
  "Dakhla",
  "Beni Mellal",
  "Errachidia",
  "Benguerir",
  "Mohammedia",
  "Settat",
  "Khouribga",
  "Nador",
  "Ouarzazate",
  "Guelmim",
  "Al Hoceïma",
  "Ifrane",
  "Remote (Morocco)",
];

export const COMPANY_SECTORS = [
  { slug: "it-software", en: "IT & Software Development", fr: "IT & Développement Logiciel", ar: "تكنولوجيا المعلومات وتطوير البرمجيات", color: "#6D28D9" },
  { slug: "digital-transformation", en: "Digital Transformation", fr: "Transformation Digitale", ar: "التحول الرقمي", color: "#4F46E5" },
  { slug: "telecommunications", en: "Telecommunications", fr: "Télécommunications", ar: "الاتصالات", color: "#0284C7" },
  { slug: "banking-finance", en: "Banking & Finance", fr: "Banque & Finance", ar: "البنوك والمالية", color: "#059669" },
  { slug: "engineering", en: "Engineering", fr: "Ingénierie", ar: "الهندسة", color: "#2563EB" },
  { slug: "automotive-aerospace", en: "Automotive & Aerospace", fr: "Automobile & Aéronautique", ar: "السيارات والطيران", color: "#DC2626" },
  { slug: "industry-manufacturing", en: "Industry & Manufacturing", fr: "Industrie & Production", ar: "الصناعة والتصنيع", color: "#D97706" },
  { slug: "energy-renewable", en: "Energy & Renewable Energy", fr: "Énergie & Énergies Renouvelables", ar: "الطاقة والطاقات المتجددة", color: "#16A34A" },
  { slug: "consulting", en: "Consulting", fr: "Conseil & Audit", ar: "الاستشارات والتدقيق", color: "#7C3AED" },
  { slug: "marketing-communication", en: "Marketing & Communication", fr: "Marketing & Communication", ar: "التسويق والتواصل", color: "#DB2777" },
  { slug: "logistics-transport", en: "Logistics & Transport", fr: "Logistique & Transport", ar: "اللوجستيك والنقل", color: "#0D9488" },
  { slug: "healthcare", en: "Healthcare", fr: "Santé & Pharmaceutique", ar: "الصحة والصيدلة", color: "#E11D48" },
  { slug: "other", en: "Other Professional Sectors", fr: "Autres Secteurs Professionnels", ar: "قطاعات مهنية أخرى", color: "#64748B" },
];

export const STUDY_FIELDS = [
  "Computer Science",
  "Software Engineering",
  "Data & AI",
  "Telecommunications",
  "Business & Management",
  "Finance & Audit",
  "Marketing & Communication",
  "Industrial & Logistics",
  "Civil Engineering",
  "Electrical Engineering",
  "Design & UX",
];

export const EDUCATION_LEVELS = [
  "Bac+2",
  "Bac+3",
  "Bac+4",
  "Bac+5",
  "Doctorate",
];

export const GRADUATION_YEARS = [2025, 2026, 2027, 2028, 2029, 2030];

export const INTERNSHIP_TYPES = {
  pfe: {
    key: "pfe",
    label: "PFE (Graduation Internship)",
    shortLabel: "PFE",
    duration: "4–6 months",
    description: "Final-year graduation project often leading to full-time hiring.",
  },
  technical: {
    key: "technical",
    label: "Technical Internship",
    shortLabel: "Technical",
    duration: "1–3 months",
    description: "Hands-on engineering or business practice with team mentorship.",
  },
  summer: {
    key: "summer",
    label: "Summer Internship",
    shortLabel: "Summer",
    duration: "1–2 months",
    description: "Flexible summer placement between academic years.",
  },
  observation: {
    key: "observation",
    label: "Observation Internship",
    shortLabel: "Observation",
    duration: "2–4 weeks",
    description: "First-year discovery internship to understand company workflows.",
  },
};

export const MOROCCO_UNIVERSITIES = [
  "ENSIAS — Rabat",
  "EMI — Mohammadia School of Engineers",
  "INPT — Rabat",
  "EHTP — Casablanca",
  "ENSEM — Casablanca",
  "ENSA (National School of Applied Sciences)",
  "ENCG (National School of Business and Management)",
  "FST (Faculty of Science and Technology)",
  "ISCAE — Casablanca / Rabat",
  "UIR — International University of Rabat",
  "UM6P — Mohammed VI Polytechnic University",
  "Al Akhawayn University (AUI)",
  "HEM Business School",
  "1337 Coding School",
  "OFPPT / ISTA",
];

export const SKILL_CATALOG = [
  "JavaScript",
  "TypeScript",
  "React",
  "Node.js",
  "Python",
  "Java",
  "Spring Boot",
  "PHP",
  "Laravel",
  "C#",
  ".NET",
  "SQL",
  "PostgreSQL",
  "MongoDB",
  "Docker",
  "Kubernetes",
  "Git",
  "Cloud",
  "AWS",
  "Azure",
  "Linux",
  "Cybersecurity",
  "Networking",
  "Machine Learning",
  "Data Analysis",
  "Power BI",
  "DevOps",
  "AutoCAD",
  "MATLAB",
  "SolidWorks",
  "Supply Chain",
  "Lean Six Sigma",
  "PLC / Automation",
  "Excel",
  "Accounting",
  "Financial Analysis",
  "Audit",
  "Project Management",
  "Agile",
  "Scrum",
  "Marketing",
  "SEO",
  "Figma",
  "UI/UX Design",
  "Communication",
  "Teamwork",
];

export const SOFT_SKILLS_CATALOG = [
  "Communication",
  "Teamwork",
  "Problem Solving",
  "Project Management",
  "Agile",
  "Leadership",
  "Adaptability",
  "Time Management",
  "Critical Thinking",
  "Presentation",
];

export const LANGUAGE_OPTIONS = [
  "Arabic",
  "French",
  "English",
  "Spanish",
  "Amazigh",
  "German",
];

export const LANGUAGE_LEVELS = [
  "Native",
  "Fluent (C1/C2)",
  "Intermediate (B1/B2)",
  "Basic (A1/A2)",
];

export const APPLICATION_STATUS_META = {
  pending: {
    label: "Pending",
    color: "amber",
    description: "Submitted and waiting for recruiter review.",
  },
  under_review: {
    label: "Under Review",
    color: "blue",
    description: "The recruitment team is evaluating your application.",
  },
  accepted: {
    label: "Accepted",
    color: "emerald",
    description: "Congratulations! The company accepted your application.",
  },
  rejected: {
    label: "Rejected",
    color: "rose",
    description: "This position was not selected for your profile.",
  },
};

export const ATS_TRACKING_STATUSES = [
  { key: "interested", label: "Interested", color: "neutral" },
  { key: "contacted", label: "Contacted", color: "blue" },
  { key: "application_sent", label: "Application Sent", color: "violet" },
  { key: "interview", label: "Interview", color: "amber" },
  { key: "accepted", label: "Accepted", color: "emerald" },
  { key: "rejected", label: "Rejected", color: "rose" },
];

export const VERIFICATION_STATUS_META = {
  verified: { label: "Verified", variant: "emerald" },
  pending_verification: { label: "Pending Verification", variant: "amber" },
  unverified: { label: "Unverified", variant: "neutral" },
};

export const CV_GOOD_SECTIONS = [
  {
    key: "personal_info",
    title: "Personal Information",
    required: true,
    description: "Full name, professional email, Moroccan phone number, city, and LinkedIn/GitHub link.",
  },
  {
    key: "summary",
    title: "Professional Summary",
    required: true,
    description: "2–4 concise lines highlighting your academic track, target internship (e.g. PFE), and core strengths.",
  },
  {
    key: "education",
    title: "Education",
    required: true,
    description: "School or university, degree, study field, city, and expected graduation year.",
  },
  {
    key: "skills",
    title: "Skills",
    required: true,
    description: "Grouped technical tools, software, frameworks, and domain competencies.",
  },
  {
    key: "experience_or_projects",
    title: "Experience or Projects",
    required: true,
    description: "Previous internships, academic capstone projects, or club leadership with concrete outcomes.",
  },
  {
    key: "languages",
    title: "Languages",
    required: true,
    description: "Proficiency levels (e.g. Arabic — Native, French — Fluent, English — B2/C1).",
  },
  {
    key: "certifications",
    title: "Certifications",
    required: false,
    description: "Optional verified credentials (AWS, Cisco, Coursera, Oracle, Scrum, etc.).",
  },
];
