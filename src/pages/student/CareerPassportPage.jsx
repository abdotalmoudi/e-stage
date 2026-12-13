import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderGit2,
  GraduationCap,
  HelpCircle,
  RefreshCw,
  Sparkles,
  Target,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  fetchInterviewSessions,
  fetchSkillLearningProgress,
  fetchSkillsAndCareerPaths,
  saveCareerPassport,
} from "../../services/dataService";
import { calculateCareerPassport } from "../../utils/careerIntelligence";
import { Badge, ProgressRing } from "../../components/ui/Primitives";

export default function CareerPassportPage() {
  const { user, profile, studentProfile, latestCv } = useAuth();
  const { lang, t } = useLanguage();

  const [careerPaths, setCareerPaths] = useState([]);
  const [skillProgress, setSkillProgress] = useState([]);
  const [interviewSessions, setInterviewSessions] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState("");
  const [showFormula, setShowFormula] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchSkillsAndCareerPaths(),
      fetchSkillLearningProgress(user?.id),
      fetchInterviewSessions(user?.id),
    ]).then(([tax, progress, sessions]) => {
      if (!active) return;
      setCareerPaths(tax.careerPaths || []);
      setSkillProgress(progress);
      setInterviewSessions(sessions);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const passport = useMemo(
    () =>
      calculateCareerPassport({
        profile,
        studentProfile,
        latestCv,
        careerPaths,
        skillProgress,
        interviewSessions,
      }),
    [profile, studentProfile, latestCv, careerPaths, skillProgress, interviewSessions]
  );

  const handleSyncPassport = async () => {
    if (!user?.id) return;
    setSyncing(true);
    const { error } = await saveCareerPassport(user.id, {
      profile_completion_score: passport.profileCompletionScore,
      cv_quality_score: passport.cvQualityScore,
      skill_alignment_score: passport.skillAlignmentScore,
      interview_readiness_score: passport.interviewReadinessScore,
      career_readiness_score: passport.careerReadinessScore,
      score_breakdown: passport.breakdown,
      recommended_paths: passport.rankedPaths.slice(0, 4).map((p) => ({
        slug: p.slug,
        title: p.title_en,
        fitScore: p.fitScore,
        coverage: p.coverage,
      })),
      action_items: passport.actionItems,
    });
    setSyncing(false);
    if (!error) {
      setSyncedAt(new Date().toLocaleTimeString());
    }
  };

  const pathTitle = (p) =>
    lang === "ar" ? p.title_ar : lang === "fr" ? p.title_fr : p.title_en;

  const scoreMeters = [
    {
      label: t("passport.profileCompletion"),
      score: passport.profileCompletionScore,
      weight: "30%",
      hint: `Bio ${passport.breakdown.bio}/15 · Edu ${passport.breakdown.education}/20 · Skills ${passport.breakdown.skills}/20 · Exp ${passport.breakdown.experienceProjects}/20 · CV ${passport.breakdown.cv}/15 · Interests ${passport.breakdown.interests}/10`,
    },
    {
      label: t("passport.cvQuality"),
      score: passport.cvQualityScore,
      weight: "25%",
      hint: latestCv?.is_valid_cv
        ? `${latestCv.file_name} (${latestCv.extracted_skills?.length || 0} skills detected)`
        : "Upload a valid PDF CV in CV Scanner",
    },
    {
      label: t("passport.skillAlignment"),
      score: passport.skillAlignmentScore,
      weight: "25%",
      hint: passport.bestPath
        ? `${passport.bestPath.matched.length}/${passport.bestPath.totalRequired} skills matched for ${pathTitle(passport.bestPath)}`
        : "Select a career path in Skill Gap Analyzer",
    },
    {
      label: t("passport.interviewReadiness"),
      score: passport.interviewReadinessScore,
      weight: "20%",
      hint: `${interviewSessions.filter((s) => s.status === "completed").length} evaluated interview session(s)`,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("passport.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("passport.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            className="estage-btn-secondary"
          >
            <HelpCircle className="h-4 w-4" />
            <span>Score Formula</span>
          </button>
          <button
            type="button"
            onClick={handleSyncPassport}
            disabled={syncing}
            className="estage-btn-primary"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            <span>{t("passport.recalculate")}</span>
          </button>
        </div>
      </div>

      {syncedAt && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-200">
          Career Passport snapshot synced to Supabase at {syncedAt}.
        </div>
      )}

      {showFormula && (
        <div className="rounded-2xl border border-violet-200 bg-violet-50/80 p-4 text-xs text-violet-900 dark:border-violet-800/40 dark:bg-violet-950/30 dark:text-violet-200">
          <strong>Transparent Calculation:</strong> {t("passport.formulaTooltip")}
        </div>
      )}

      {/* Hero Readiness Card + 4 Subscores */}
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="estage-card flex flex-col items-center justify-center bg-gradient-to-br from-violet-700 via-violet-600 to-blue-600 p-7 text-center text-white shadow-glow">
          <div className="rounded-full bg-white/15 p-3 backdrop-blur">
            <ProgressRing score={passport.careerReadinessScore} size={112} strokeWidth={9} />
          </div>
          <h2 className="mt-4 font-display text-lg font-extrabold">
            {t("passport.careerReadiness")}
          </h2>
          <p className="mt-1 text-xs text-lavender-100/90">
            {profile?.full_name || user?.email}
          </p>
          <p className="mt-2 text-xs text-lavender-100/80">
            {studentProfile?.education_level || "Bac+5"} · {studentProfile?.study_field || "Computer Science"}
          </p>
        </div>

        <div className="estage-card grid gap-4 p-6 sm:grid-cols-2">
          {scoreMeters.map((m) => (
            <div
              key={m.label}
              className="rounded-2xl border border-lavender-200/80 bg-lavender-50/70 p-4 dark:border-navy-700 dark:bg-navy-850"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-navy-950 dark:text-white">
                  {m.label}
                </span>
                <Badge variant="violet">Weight {m.weight}</Badge>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-lavender-200 dark:bg-navy-700">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500 transition-all duration-500"
                    style={{ width: `${m.score}%` }}
                  />
                </div>
                <span className="font-display text-sm font-extrabold text-violet-700 dark:text-violet-300">
                  {m.score}%
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                {m.hint}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Skills & Background Overview */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="estage-card p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
            <Sparkles className="h-4 w-4 text-violet-600" />
            {t("passport.technicalSkills")}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {passport.studentSkills.length > 0 ? (
              passport.studentSkills.map((s) => (
                <Badge key={s} variant="violet">
                  {s}
                </Badge>
              ))
            ) : (
              <p className="text-xs text-slate-500">No skills recorded yet.</p>
            )}
          </div>

          <div className="border-t border-lavender-100 pt-4 dark:border-navy-800">
            <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              {t("passport.softSkills")} & {t("passport.careerInterests")}
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {(studentProfile?.soft_skills || []).map((s) => (
                <Badge key={s} variant="blue">
                  {s}
                </Badge>
              ))}
              {(studentProfile?.career_interests || []).map((i) => (
                <Badge key={i} variant="emerald">
                  {i}
                </Badge>
              ))}
              {(studentProfile?.soft_skills?.length || 0) === 0 &&
                (studentProfile?.career_interests?.length || 0) === 0 && (
                  <Link
                    to="/student/profile"
                    className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    Add soft skills & interests in My Profile →
                  </Link>
                )}
            </div>
          </div>
        </div>

        <div className="estage-card p-6 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
            <GraduationCap className="h-4 w-4 text-blue-600" />
            {t("passport.educationSummary")}
          </h3>
          <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <p>
              <strong>University:</strong> {studentProfile?.university || "Not specified"}
            </p>
            <p>
              <strong>Degree:</strong> {studentProfile?.degree || "Not specified"} (
              {studentProfile?.education_level || "Bac+5"})
            </p>
            <p>
              <strong>Study Field:</strong> {studentProfile?.study_field || "Not specified"}
            </p>
            <p>
              <strong>City:</strong> {studentProfile?.city || "Casablanca"}
            </p>
          </div>

          <div className="border-t border-lavender-100 pt-4 dark:border-navy-800">
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-navy-950 dark:text-white">
              <FolderGit2 className="h-3.5 w-3.5 text-violet-600" />
              {t("passport.experienceProjects")}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {(studentProfile?.experiences || []).length} experience(s) ·{" "}
              {(studentProfile?.projects || []).length} project(s) ·{" "}
              {(studentProfile?.certifications || []).length} certification(s)
            </p>
          </div>
        </div>

        <div className="estage-card p-6 space-y-3">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
            <Target className="h-4 w-4 text-emerald-600" />
            {t("passport.actionPlan")}
          </h3>
          {passport.actionItems.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Your Career Passport essentials are complete!</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {passport.actionItems.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={item.link}
                  className="block rounded-xl border border-lavender-200 p-3 text-xs transition hover:border-violet-300 hover:bg-lavender-50 dark:border-navy-700 dark:hover:bg-navy-850"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-navy-950 dark:text-white">
                      {item.title}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                  </div>
                  <p className="mt-1 text-[11px] text-violet-600 dark:text-violet-300">
                    {item.impact}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommended Career Paths */}
      <div className="estage-card p-6">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 font-display text-lg font-bold text-navy-950 dark:text-white">
            <Compass className="h-5 w-5 text-violet-600" />
            {t("passport.recommendedPaths")}
          </h3>
          <Link
            to="/student/skill-gap"
            className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
          >
            Open Skill Gap Analyzer →
          </Link>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {passport.rankedPaths.slice(0, 6).map((p) => (
            <div
              key={p.slug}
              className="rounded-2xl border border-lavender-200 p-4 dark:border-navy-700"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-bold text-navy-950 dark:text-white">
                    {pathTitle(p)}
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {p.matched.length}/{p.totalRequired} skills matched
                  </p>
                </div>
                <Badge variant={p.fitScore >= 65 ? "emerald" : "blue"}>
                  {p.fitScore}% fit
                </Badge>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-lavender-100 dark:bg-navy-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500"
                  style={{ width: `${p.coverage}%` }}
                />
              </div>
              {p.missing.length > 0 && (
                <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Missing: {p.missing.slice(0, 3).join(", ")}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
