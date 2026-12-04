import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  EDUCATION_LEVELS,
  LANGUAGE_OPTIONS,
  MOROCCO_CITIES,
  SKILL_CATALOG,
  STUDY_FIELDS,
} from "../data/constants";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export const MAX_CV_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const INVALID_CV_MESSAGE =
  "This document does not appear to be a CV. Please upload a valid CV in PDF format.";

const SECTION_RULES = [
  {
    key: "personal_info",
    label: "Personal Information",
    patterns: [
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
      /(?:\+212|0[5-7])[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}[\s.-]?\d{2}/,
      /linkedin\.com|github\.com/i,
    ],
    requireAll: false,
  },
  {
    key: "summary",
    label: "Professional Summary",
    patterns: [
      /\b(professional\s+summary|summary|about\s+me|profile|profil|à\s+propos|a\s+propos|objectif|objective|career\s+objective|présentation)\b/i,
    ],
  },
  {
    key: "education",
    label: "Education",
    patterns: [
      /\b(education|formation|formations|academic\s+background|parcours\s+académique|études|etudes|diplôme|diplome|university|université|universite|école|ecole|ingénieur|ingenieur|licence|master|bac\s*\+\s*[2-5]|bachelor|ensias|ensa|encg|emi|inpt|ehtp|fst|iscae|um6p|ofppt)\b/i,
    ],
  },
  {
    key: "skills",
    label: "Skills",
    patterns: [
      /\b(skills|technical\s+skills|core\s+competencies|compétences|competences|technologies|tech\s+stack|outils|savoir[-\s]faire|frameworks|programming\s+languages)\b/i,
    ],
  },
  {
    key: "experience_or_projects",
    label: "Experience or Projects",
    patterns: [
      /\b(experience|experiences|expérience|expériences|work\s+experience|professional\s+experience|internships?|stages?|projects?|projets?|réalisations|realisations|academic\s+projects)\b/i,
    ],
  },
  {
    key: "languages",
    label: "Languages",
    patterns: [
      /\b(languages|langues|linguistic|arabic|arabe|french|français|francais|english|anglais|spanish|espagnol)\b/i,
    ],
  },
  {
    key: "certifications",
    label: "Certifications",
    patterns: [
      /\b(certifications?|certificates?|certificats?|coursera|udemy|aws\s+certified|cisco|ccna|oracle|scrum)\b/i,
    ],
  },
];

const EXTRA_SKILL_ALIASES = {
  "C++": [/\bc\+\+\b/i],
  "C#": [/\bc#\b/i, /\bcsharp\b/i],
  ".NET": [/(?:^|\s)\.net\b/i, /\basp\.net\b/i],
  "Node.js": [/\bnode\.?js\b/i],
  "Next.js": [/\bnext\.?js\b/i],
  "Spring Boot": [/\bspring\s*boot\b/i],
  "Tailwind CSS": [/\btailwind\b/i],
  "UI/UX Design": [/\bui\s*\/\s*ux\b/i, /\bux\s*design\b/i, /\bui\s*design\b/i],
  "Machine Learning": [/\bmachine\s+learning\b/i, /\bdeep\s+learning\b/i],
  "Data Analysis": [/\bdata\s+analysis\b/i, /\banalyse\s+de\s+données\b/i, /\bpandas\b/i],
  "Power BI": [/\bpower\s*bi\b/i],
  "Project Management": [/\bproject\s+management\b/i, /\bgestion\s+de\s+projet\b/i],
  "Financial Analysis": [/\bfinancial\s+analysis\b/i, /\banalyse\s+financière\b/i],
  "Supply Chain": [/\bsupply\s+chain\b/i, /\blogistique\b/i],
  "PLC / Automation": [/\bplc\b/i, /\bautomatisme\b/i],
};

const NON_CV_STRONG_PATTERNS = [
  /\b(invoice\s+number|facture\s+n°|numéro\s+de\s+facture|total\s+ttc|total\s+ht|montant\s+tva|rib\s*:|iban\s*:|bon\s+de\s+commande)\b/i,
  /\b(table\s+of\s+contents|chapter\s+1|chapitre\s+1|abstract\s+acknowledgements|bibliography)\b/i,
  /\b(terms\s+and\s+conditions|privacy\s+policy|contrat\s+de\s+bail|article\s+1\s*:)\b/i,
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function validatePdfFile(file) {
  if (!file) {
    return { valid: false, error: "Please select a PDF file to analyze." };
  }

  const isPdfName = /\.pdf$/i.test(file.name);
  const isPdfType = !file.type || file.type === "application/pdf";

  if (!isPdfName || !isPdfType) {
    return {
      valid: false,
      error: "Only PDF files are accepted. Please upload your CV in PDF format.",
    };
  }

  if (file.size < 1024) {
    return {
      valid: false,
      error: "This PDF file appears empty or incomplete.",
    };
  }

  if (file.size > MAX_CV_SIZE_BYTES) {
    return {
      valid: false,
      error: "File size exceeds the 5 MB limit. Please upload a compressed PDF.",
    };
  }

  try {
    const headerBuf = await file.slice(0, 5).arrayBuffer();
    const headerText = new TextDecoder("ascii").decode(headerBuf);
    if (!headerText.startsWith("%PDF-")) {
      return {
        valid: false,
        error: "Invalid PDF signature. Please export a genuine PDF document.",
      };
    }
  } catch {
    return {
      valid: false,
      error: "Unable to read the uploaded file. Please try again.",
    };
  }

  return { valid: true };
}

export async function extractTextFromPdf(file) {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  if (pdf.numPages === 0) {
    throw new Error("The PDF contains zero pages.");
  }

  const maxPages = Math.min(pdf.numPages, 12);
  const pageTexts = [];

  for (let i = 1; i <= maxPages; i += 1) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const lines = [];
    let lastY = null;

    for (const item of textContent.items) {
      if (!item.str) continue;
      const y = item.transform?.[5];
      if (lastY !== null && typeof y === "number" && Math.abs(y - lastY) > 4) {
        lines.push("\n");
      }
      lines.push(item.str);
      lastY = y;
    }

    pageTexts.push(lines.join(" ").replace(/[ \t]+/g, " ").trim());
  }

  const fullText = pageTexts.join("\n\n").trim();
  return {
    text: fullText,
    pageCount: pdf.numPages,
  };
}

function extractSkillsFromText(text) {
  const found = new Set();

  for (const skill of SKILL_CATALOG) {
    if (EXTRA_SKILL_ALIASES[skill]) {
      if (EXTRA_SKILL_ALIASES[skill].some((rx) => rx.test(text))) {
        found.add(skill);
      }
      continue;
    }
    const rx = new RegExp(`\\b${escapeRegex(skill)}\\b`, "i");
    if (rx.test(text)) {
      found.add(skill);
    }
  }

  // Extra aliases that map into catalog or common skills
  for (const [label, patterns] of Object.entries(EXTRA_SKILL_ALIASES)) {
    if (patterns.some((rx) => rx.test(text))) {
      found.add(label);
    }
  }

  return Array.from(found);
}

function extractProfileHints(text) {
  const emailMatch = text.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i);
  const phoneMatch = text.match(
    /(?:\+212[\s.-]?\d(?:[\s.-]?\d){8}|0[5-7](?:[\s.-]?\d){8})/
  );

  const detectedCity = MOROCCO_CITIES.find((city) =>
    new RegExp(`\\b${escapeRegex(city.replace(" (Morocco)", ""))}\\b`, "i").test(
      text
    )
  );

  const detectedLanguages = LANGUAGE_OPTIONS.filter((lang) =>
    new RegExp(`\\b${escapeRegex(lang)}\\b`, "i").test(text)
  );

  const detectedLevel = EDUCATION_LEVELS.find((lvl) =>
    new RegExp(escapeRegex(lvl), "i").test(text)
  );

  const studyFieldHints = {
    "Computer Science": /\b(computer\s+science|informatique|génie\s+informatique)\b/i,
    "Software Engineering": /\b(software\s+engineering|génie\s+logiciel|full[\s-]stack)\b/i,
    "Data & AI": /\b(data\s+science|data\s+engineering|machine\s+learning|intelligence\s+artificielle|big\s+data)\b/i,
    "Telecommunications": /\b(telecommunications?|télécommunications?|réseaux\s+et\s+télécoms)\b/i,
    "Business & Management": /\b(business|management|commerce|gestion\s+d['’]entreprise)\b/i,
    "Finance & Audit": /\b(finance|audit|comptabilité|accounting|contrôle\s+de\s+gestion)\b/i,
    "Marketing & Communication": /\b(marketing|communication|digital\s+marketing)\b/i,
    "Industrial & Logistics": /\b(industrial|génie\s+industriel|supply\s+chain|logistique)\b/i,
    "Civil Engineering": /\b(civil\s+engineering|génie\s+civil|btp)\b/i,
    "Electrical Engineering": /\b(electrical\s+engineering|génie\s+électrique|automatique)\b/i,
    "Design & UX": /\b(ui\/ux|graphic\s+design|product\s+design|design\s+graphique)\b/i,
  };

  const detectedStudyField =
    STUDY_FIELDS.find((f) => studyFieldHints[f]?.test(text)) || null;

  return {
    email: emailMatch?.[0] || "",
    phone: phoneMatch?.[0] || "",
    city: detectedCity || "",
    languages: detectedLanguages,
    educationLevel: detectedLevel || "",
    studyField: detectedStudyField || "",
  };
}

export async function analyzeCvFile(file) {
  const fileCheck = await validatePdfFile(file);
  if (!fileCheck.valid) {
    return { ok: false, isValidCv: false, error: fileCheck.error };
  }

  let extracted;
  try {
    extracted = await extractTextFromPdf(file);
  } catch (err) {
    return {
      ok: false,
      isValidCv: false,
      error:
        "Failed to process this PDF file. Please verify it is a valid, unencrypted PDF.",
      technicalError: err?.message,
    };
  }

  const text = extracted.text || "";
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  if (wordCount < 25 || text.length < 120) {
    return {
      ok: false,
      isValidCv: false,
      error:
        "No readable CV text could be extracted from this PDF. Please upload a text-selectable PDF CV (not a blank or image-only scan).",
    };
  }

  // Detect sections
  const detectedSections = [];
  const missingSections = [];

  for (const rule of SECTION_RULES) {
    const matched = rule.patterns.some((rx) => rx.test(text));
    if (matched) {
      detectedSections.push(rule.key);
    } else {
      missingSections.push(rule.key);
    }
  }

  const extractedSkills = extractSkillsFromText(text);
  const extractedProfile = extractProfileHints(text);

  // Check if document is genuinely a CV
  const hasEmailOrPhone = Boolean(
    extractedProfile.email || extractedProfile.phone
  );
  const coreSections = ["education", "skills", "experience_or_projects"];
  const coreHits = coreSections.filter((k) =>
    detectedSections.includes(k)
  ).length;
  const nonCvHits = NON_CV_STRONG_PATTERNS.filter((rx) =>
    rx.test(text)
  ).length;

  const isLikelyCv =
    extracted.pageCount <= 10 &&
    nonCvHits === 0 &&
    ((coreHits >= 2 && (hasEmailOrPhone || detectedSections.length >= 3)) ||
      (coreHits >= 1 &&
        detectedSections.length >= 3 &&
        hasEmailOrPhone &&
        extractedSkills.length >= 2));

  if (!isLikelyCv) {
    return {
      ok: false,
      isValidCv: false,
      error: INVALID_CV_MESSAGE,
    };
  }

  // Evaluate quality & readability deterministically
  let qualityScore = 0;
  if (detectedSections.includes("personal_info")) qualityScore += 16;
  if (detectedSections.includes("summary")) qualityScore += 12;
  if (detectedSections.includes("education")) qualityScore += 18;
  if (detectedSections.includes("skills")) qualityScore += 16;
  if (detectedSections.includes("experience_or_projects")) qualityScore += 18;
  if (detectedSections.includes("languages")) qualityScore += 10;
  if (detectedSections.includes("certifications")) qualityScore += 5;
  if (extractedSkills.length >= 4) qualityScore += 5;

  // Readability evaluation
  let readabilityScore = 60;
  if (wordCount >= 140 && wordCount <= 850) readabilityScore += 20;
  else if (wordCount >= 80 && wordCount <= 1200) readabilityScore += 10;
  if (extracted.pageCount <= 2) readabilityScore += 12;
  else if (extracted.pageCount === 3) readabilityScore += 5;
  if (/[•\-▪●]/.test(text)) readabilityScore += 8;

  qualityScore = Math.min(100, qualityScore);
  readabilityScore = Math.min(100, readabilityScore);

  const suggestions = [];
  if (missingSections.includes("summary")) {
    suggestions.push(
      "Add a 2–4 line Professional Summary at the top specifying your target internship (e.g., PFE) and core strengths."
    );
  }
  if (missingSections.includes("education")) {
    suggestions.push(
      "Include a clear Education section with your university/school, degree, study field, and expected graduation year."
    );
  }
  if (missingSections.includes("experience_or_projects")) {
    suggestions.push(
      "Highlight at least 2 academic projects or previous internships with concrete outcomes and tools used."
    );
  }
  if (missingSections.includes("languages")) {
    suggestions.push(
      "List your spoken languages with proficiency levels (e.g., Arabic — Native, French — Fluent, English — B2/C1)."
    );
  }
  if (missingSections.includes("certifications")) {
    suggestions.push(
      "Optional: Add relevant certifications (Coursera, AWS, Cisco, Scrum, etc.) to strengthen your profile."
    );
  }
  if (extractedSkills.length < 4) {
    suggestions.push(
      "Include a dedicated Skills section with specific technical tools, frameworks, or domain keywords."
    );
  }
  if (extracted.pageCount > 2) {
    suggestions.push(
      "Consider condensing your CV to 1–2 pages for maximum recruiter readability."
    );
  }
  if (!extractedProfile.email || !extractedProfile.phone) {
    suggestions.push(
      "Ensure both a professional email address and reachable phone number appear clearly in the header."
    );
  }

  return {
    ok: true,
    isValidCv: true,
    fileName: file.name,
    fileSize: file.size,
    pageCount: extracted.pageCount,
    wordCount,
    qualityScore,
    readabilityScore,
    detectedSections,
    missingSections,
    extractedSkills,
    extractedProfile,
    suggestions,
    rawTextPreview: text.slice(0, 1200),
  };
}
