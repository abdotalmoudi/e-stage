export const MOROCCO_CITIES = [
  "Casablanca",
  "Rabat",
  "Tangier",
  "Marrakech",
  "Fes",
  "Agadir",
  "Kenitra",
  "Tetouan",
  "Oujda",
  "Meknes",
  "Benguerir",
  "El Jadida",
  "Mohammedia",
  "Settat",
  "Remote (Morocco)",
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
  // Tech & Data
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
  // Engineering
  "AutoCAD",
  "MATLAB",
  "SolidWorks",
  "Supply Chain",
  "Lean Six Sigma",
  "PLC / Automation",
  // Business, Finance & Design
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

export const SUPPORT_WHATSAPP_RAW = "0775235444";
export const SUPPORT_WHATSAPP_INTL = "212775235444";
export const SUPPORT_WHATSAPP_URL = `https://wa.me/${SUPPORT_WHATSAPP_INTL}?text=${encodeURIComponent(
  "Hello E-Stage Support, I need assistance with my account or internship application."
)}`;
export const SUPPORT_AGENT_NAME = "Salma Bennani";
export const SUPPORT_WELCOME_MESSAGE = `Hello! Welcome to E-Stage Support. My name is ${SUPPORT_AGENT_NAME}. How can I help you today?\n\nYou can also contact our support team through WhatsApp.`;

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
