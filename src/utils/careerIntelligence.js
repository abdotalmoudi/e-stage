import { calculateStudentCompletion } from "./profileCompletion.js";

function norm(s) {
  return (s || "").trim().toLowerCase();
}

export const FALLBACK_CAREER_PATHS = [
  {
    id: "path-fullstack",
    slug: "fullstack-software-engineer",
    title_en: "Full-Stack Software Engineer",
    title_fr: "Ingénieur Développement Full-Stack",
    title_ar: "مهندس تطوير البرمجيات المتكاملة",
    sector_slug: "it-software",
    description_en: "Design and build modern web platforms, APIs, and scalable databases across Moroccan tech hubs.",
    description_fr: "Concevoir et développer des applications web modernes, APIs et bases de données évolutives.",
    description_ar: "تصميم وبناء تطبيقات الويب الحديثة وواجهات البرمجة وقواعد البيانات.",
    required_skills: ["JavaScript", "TypeScript", "React", "Node.js", "SQL", "Git", "Docker"],
    recommended_soft_skills: ["Communication", "Agile", "Teamwork"],
    study_fields: ["Computer Science", "Software Engineering"],
  },
  {
    id: "path-data-ai",
    slug: "data-ai-engineer",
    title_en: "Data & AI Analyst / Engineer",
    title_fr: "Analyste / Ingénieur Data & IA",
    title_ar: "محلل ومهندس البيانات والذكاء الاصطناعي",
    sector_slug: "digital-transformation",
    description_en: "Transform enterprise data into predictive models, BI dashboards, and automated pipelines.",
    description_fr: "Transformer les données d'entreprise en modèles prédictifs et tableaux de bord BI.",
    description_ar: "تحويل بيانات المؤسسات إلى نماذج تنبؤية ولوحات قيادة ذكية.",
    required_skills: ["Python", "SQL", "Data Analysis", "Machine Learning", "Power BI", "Git"],
    recommended_soft_skills: ["Communication", "Project Management"],
    study_fields: ["Data & AI", "Computer Science", "Finance & Audit"],
  },
  {
    id: "path-cloud-cyber",
    slug: "cloud-devops-cyber",
    title_en: "Cloud, DevOps & Cybersecurity Engineer",
    title_fr: "Ingénieur Cloud, DevOps & Cybersécurité",
    title_ar: "مهندس السحابة والأمن السيبراني",
    sector_slug: "telecommunications",
    description_en: "Secure, automate, and scale cloud infrastructure and enterprise networks.",
    description_fr: "Sécuriser, automatiser et administrer les infrastructures cloud et réseaux.",
    description_ar: "تأمين وأتمتة البنية التحتية السحابية وشبكات المؤسسات.",
    required_skills: ["Linux", "Docker", "Cloud", "Networking", "Cybersecurity", "Git"],
    recommended_soft_skills: ["Communication", "Teamwork"],
    study_fields: ["Computer Science", "Telecommunications", "Software Engineering"],
  },
  {
    id: "path-finance",
    slug: "finance-audit-analyst",
    title_en: "Financial Audit & Risk Analyst",
    title_fr: "Analyste Audit, Finance & Risques",
    title_ar: "محلل التدقيق والمالية والمخاطر",
    sector_slug: "banking-finance",
    description_en: "Support corporate banking, financial modeling, internal audit, and compliance reporting.",
    description_fr: "Accompagner la banque d'entreprise, la modélisation financière et l'audit interne.",
    description_ar: "دعم الخدمات المصرفية للشركات والنمذجة المالية والتدقيق الداخلي.",
    required_skills: ["Excel", "Financial Analysis", "Accounting", "Power BI", "SQL"],
    recommended_soft_skills: ["Communication", "Project Management"],
    study_fields: ["Finance & Audit", "Business & Management"],
  },
  {
    id: "path-industrial",
    slug: "industrial-supply-chain",
    title_en: "Industrial & Supply Chain Engineer",
    title_fr: "Ingénieur Industriel & Supply Chain",
    title_ar: "مهندس الصناعة وسلسلة الإمداد",
    sector_slug: "industry-manufacturing",
    description_en: "Optimize manufacturing flows, quality assurance, and port/plant logistics across Morocco.",
    description_fr: "Optimiser les flux industriels, la qualité et la logistique dans les pôles industriels.",
    description_ar: "تحسين التدفقات الصناعية وضبط الجودة واللوجستيك في الأقطاب الصناعية.",
    required_skills: ["Supply Chain", "AutoCAD", "Data Analysis", "Excel", "Project Management"],
    recommended_soft_skills: ["Teamwork", "Communication"],
    study_fields: ["Industrial & Logistics", "Civil Engineering", "Electrical Engineering"],
  },
  {
    id: "path-marketing",
    slug: "digital-marketing-product",
    title_en: "Digital Marketing & Product Specialist",
    title_fr: "Spécialiste Marketing Digital & Produit",
    title_ar: "أخصائي التسويق الرقمي وإدارة المنتجات",
    sector_slug: "marketing-communication",
    description_en: "Drive user acquisition, UX research, SEO, and digital brand campaigns.",
    description_fr: "Piloter l'acquisition digitale, la recherche UX, le SEO et les campagnes digitales.",
    description_ar: "قيادة الاستقطاب الرقمي وتجربة المستخدم وتحسين محركات البحث.",
    required_skills: ["Marketing", "SEO", "Figma", "Data Analysis", "Communication"],
    recommended_soft_skills: ["Teamwork", "Agile"],
    study_fields: ["Marketing & Communication", "Design & UX", "Business & Management"],
  },
];

export function collectStudentSkills(studentProfile, latestCv, skillProgress = []) {
  const completedFromLearning = skillProgress
    .filter((p) => p.status === "completed")
    .map((p) => p.skill_name);

  return Array.from(
    new Set([
      ...(studentProfile?.skills || []),
      ...(studentProfile?.soft_skills || []),
      ...(latestCv?.extracted_skills || []),
      ...completedFromLearning,
    ])
  ).filter(Boolean);
}

export function analyzePathSkillGap(studentSkills = [], path) {
  const lowerSet = new Set(studentSkills.map(norm));
  const required = path?.required_skills || [];
  const soft = path?.recommended_soft_skills || [];
  const allTarget = Array.from(new Set([...required, ...soft]));

  const matched = allTarget.filter((s) => lowerSet.has(norm(s)));
  const missing = allTarget.filter((s) => !lowerSet.has(norm(s)));
  const coverage = allTarget.length
    ? Math.round((matched.length / allTarget.length) * 100)
    : 0;

  return { matched, missing, coverage, totalRequired: allTarget.length };
}

export function calculateCareerPassport({
  profile,
  studentProfile,
  latestCv,
  careerPaths = [],
  skillProgress = [],
  interviewSessions = [],
}) {
  const paths = careerPaths.length > 0 ? careerPaths : FALLBACK_CAREER_PATHS;
  const studentSkills = collectStudentSkills(studentProfile, latestCv, skillProgress);
  const basicCompletion = calculateStudentCompletion(profile, studentProfile, latestCv);

  // Weighted Profile Completion Score (0-100)
  const bioDone = (studentProfile?.bio || "").trim().length >= 30;
  const eduDone = Boolean(
    studentProfile?.university?.trim() &&
      studentProfile?.degree?.trim() &&
      studentProfile?.study_field?.trim()
  );
  const skillsCount = studentSkills.length;
  const skillsWeightScore = Math.min(20, Math.round((Math.min(skillsCount, 6) / 6) * 20));
  const expProjDone =
    (studentProfile?.experiences?.length || 0) > 0 ||
    (studentProfile?.projects?.length || 0) > 0;
  const cvDone = Boolean(latestCv?.is_valid_cv);
  const interestsDone =
    (studentProfile?.career_interests?.length || 0) > 0 ||
    (studentProfile?.preferred_cities?.length || 0) > 0;

  const profileCompletionScore = Math.min(
    100,
    (bioDone ? 15 : 0) +
      (eduDone ? 20 : studentProfile?.study_field ? 10 : 0) +
      skillsWeightScore +
      (expProjDone ? 20 : 0) +
      (cvDone ? 15 : 0) +
      (interestsDone ? 10 : 0)
  );

  // CV Quality Score (from actual CV analyzer)
  const cvQualityScore = latestCv?.is_valid_cv
    ? Math.max(0, Math.min(100, Number(latestCv.quality_score || 0)))
    : 0;

  // Rank Career Paths deterministically
  const studentFieldNorm = norm(studentProfile?.study_field);
  const rankedPaths = paths
    .map((p) => {
      const gap = analyzePathSkillGap(studentSkills, p);
      const fieldFit = (p.study_fields || []).some((f) => norm(f) === studentFieldNorm)
        ? 20
        : 0;
      const isTarget = studentProfile?.target_career_path_id === p.id;
      const fitScore = Math.min(100, Math.round(gap.coverage * 0.8 + fieldFit));
      return {
        ...p,
        ...gap,
        fitScore,
        isTarget,
      };
    })
    .sort((a, b) => {
      if (a.isTarget && !b.isTarget) return -1;
      if (!a.isTarget && b.isTarget) return 1;
      return b.fitScore - a.fitScore;
    });

  const bestPath = rankedPaths[0] || null;
  const skillAlignmentScore = bestPath ? bestPath.coverage : 0;

  // Interview Readiness Score from real evaluated sessions
  const scoredSessions = interviewSessions.filter(
    (s) => typeof s.overall_score === "number" && s.status === "completed"
  );
  const interviewReadinessScore = scoredSessions.length
    ? Math.round(
        scoredSessions.reduce((acc, s) => acc + s.overall_score, 0) /
          scoredSessions.length
      )
    : 0;

  // Composite Career Readiness Score
  const careerReadinessScore = Math.round(
    profileCompletionScore * 0.3 +
      cvQualityScore * 0.25 +
      skillAlignmentScore * 0.25 +
      interviewReadinessScore * 0.2
  );

  // Actionable improvement items tied directly to real gaps
  const actionItems = [];
  if (!bioDone) {
    actionItems.push({
      id: "bio",
      priority: "high",
      title: "Add a professional bio (30+ characters)",
      impact: "+15% Profile Score",
      link: "/student/profile",
    });
  }
  if (!eduDone) {
    actionItems.push({
      id: "edu",
      priority: "high",
      title: "Complete your university, degree, and study field",
      impact: "+20% Profile Score",
      link: "/student/profile",
    });
  }
  if (!cvDone) {
    actionItems.push({
      id: "cv",
      priority: "high",
      title: "Upload and validate your PDF CV in CV Scanner",
      impact: "+15% Profile & +25% CV Weight",
      link: "/student/cv-scanner",
    });
  }
  if (!expProjDone) {
    actionItems.push({
      id: "exp",
      priority: "medium",
      title: "Add at least one internship or academic project",
      impact: "+20% Profile Score",
      link: "/student/profile",
    });
  }
  if (skillsCount < 5) {
    actionItems.push({
      id: "skills",
      priority: "medium",
      title: "Add at least 5 technical or soft skills",
      impact: "Improves matching & Skill Alignment",
      link: "/student/profile",
    });
  }
  if (bestPath && bestPath.missing.length > 0) {
    actionItems.push({
      id: "skill-gap",
      priority: "medium",
      title: `Acquire missing skills for ${bestPath.title_en}: ${bestPath.missing.slice(0, 3).join(", ")}`,
      impact: "Boosts Skill Alignment",
      link: "/student/skill-gap",
    });
  }
  if (scoredSessions.length === 0) {
    actionItems.push({
      id: "interview",
      priority: "low",
      title: "Complete an evaluated Technical or HR Interview simulation",
      impact: "+20% Readiness Weight",
      link: "/student/interview-simulator",
    });
  }

  return {
    profileCompletionScore,
    cvQualityScore,
    skillAlignmentScore,
    interviewReadinessScore,
    careerReadinessScore,
    studentSkills,
    rankedPaths,
    bestPath,
    actionItems,
    basicCompletion,
    breakdown: {
      bio: bioDone ? 15 : 0,
      education: eduDone ? 20 : studentProfile?.study_field ? 10 : 0,
      skills: skillsWeightScore,
      experienceProjects: expProjDone ? 20 : 0,
      cv: cvDone ? 15 : 0,
      interests: interestsDone ? 10 : 0,
    },
  };
}
