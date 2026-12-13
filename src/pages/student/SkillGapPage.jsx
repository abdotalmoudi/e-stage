import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Sparkles,
  Target,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { supabase } from "../../lib/supabase";
import {
  fetchSkillLearningProgress,
  fetchSkillsAndCareerPaths,
  upsertSkillLearningProgress,
} from "../../services/dataService";
import {
  analyzePathSkillGap,
  collectStudentSkills,
  FALLBACK_CAREER_PATHS,
} from "../../utils/careerIntelligence";
import { Badge, ProgressRing } from "../../components/ui/Primitives";

export default function SkillGapPage() {
  const { user, studentProfile, latestCv, refreshAccountData } = useAuth();
  const { lang, t } = useLanguage();

  const [skillsCatalog, setSkillsCatalog] = useState([]);
  const [careerPaths, setCareerPaths] = useState(FALLBACK_CAREER_PATHS);
  const [selectedSlug, setSelectedSlug] = useState("");
  const [progressRows, setProgressRows] = useState([]);
  const [savingSkill, setSavingSkill] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchSkillsAndCareerPaths(),
      fetchSkillLearningProgress(user?.id),
    ]).then(([tax, prog]) => {
      if (!active) return;
      if (tax.skills?.length) setSkillsCatalog(tax.skills);
      const paths = tax.careerPaths?.length ? tax.careerPaths : FALLBACK_CAREER_PATHS;
      setCareerPaths(paths);
      setProgressRows(prog);

      const savedTarget = paths.find(
        (p) => p.id === studentProfile?.target_career_path_id
      );
      setSelectedSlug(savedTarget?.slug || paths[0]?.slug || "");
    });
    return () => {
      active = false;
    };
  }, [user?.id, studentProfile?.target_career_path_id]);

  const activePath = useMemo(
    () => careerPaths.find((p) => p.slug === selectedSlug) || careerPaths[0],
    [careerPaths, selectedSlug]
  );

  const studentSkills = useMemo(
    () => collectStudentSkills(studentProfile, latestCv, progressRows),
    [studentProfile, latestCv, progressRows]
  );

  const gap = useMemo(
    () => analyzePathSkillGap(studentSkills, activePath),
    [studentSkills, activePath]
  );

  const progressMap = useMemo(() => {
    const map = {};
    progressRows.forEach((r) => {
      map[r.skill_name.toLowerCase()] = r;
    });
    return map;
  }, [progressRows]);

  const getSkillResources = (skillName) => {
    const match = skillsCatalog.find(
      (s) => s.name.toLowerCase() === skillName.toLowerCase()
    );
    if (match?.learning_resources?.length) return match.learning_resources;
    return [
      {
        title: `${skillName} — MDN / Official Documentation Search`,
        url: `https://www.freecodecamp.org/news/search/?query=${encodeURIComponent(
          skillName
        )}`,
        provider: "freeCodeCamp",
      },
    ];
  };

  const handleStatusChange = async (skillName, status) => {
    if (!user?.id) return;
    setSavingSkill(skillName);
    const resources = getSkillResources(skillName);
    const { data } = await upsertSkillLearningProgress(user.id, {
      skill_name: skillName,
      career_path_id:
        activePath?.id && !String(activePath.id).startsWith("path-")
          ? activePath.id
          : null,
      status,
      resource_url: resources[0]?.url || "",
    });
    if (data) {
      setProgressRows((prev) => {
        const filtered = prev.filter(
          (r) => r.skill_name.toLowerCase() !== skillName.toLowerCase()
        );
        return [...filtered, data];
      });
    }
    setSavingSkill("");
  };

  const handleSetTargetPath = async () => {
    if (!supabase || !user?.id || !activePath?.id || String(activePath.id).startsWith("path-")) {
      return;
    }
    await supabase
      .from("student_profiles")
      .update({ target_career_path_id: activePath.id })
      .eq("id", user.id);
    await refreshAccountData();
  };

  const pathTitle = (p) =>
    !p ? "" : lang === "ar" ? p.title_ar : lang === "fr" ? p.title_fr : p.title_en;

  const pathDesc = (p) =>
    !p ? "" : lang === "ar" ? p.description_ar : lang === "fr" ? p.description_fr : p.description_en;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("skillGap.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("skillGap.subtitle")}
          </p>
        </div>
      </div>

      {/* Career Path Selector & Coverage Summary */}
      <div className="estage-card p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex-1 space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              {t("skillGap.selectPath")}
            </label>
            <div className="flex flex-wrap gap-2">
              {careerPaths.map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => setSelectedSlug(p.slug)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    activePath?.slug === p.slug
                      ? "bg-violet-600 text-white shadow-sm"
                      : "border border-lavender-200 bg-white text-slate-700 hover:border-violet-300 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-200"
                  }`}
                >
                  {pathTitle(p)}
                </button>
              ))}
            </div>
            {activePath && (
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {pathDesc(activePath)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-lavender-200 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
            <ProgressRing score={gap.coverage} size={72} />
            <div className="text-xs">
              <p className="font-display text-sm font-bold text-navy-950 dark:text-white">
                {gap.matched.length} / {gap.totalRequired} Skills Ready
              </p>
              <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                {t("skillGap.readinessGain")}
              </p>
              {activePath?.id && !String(activePath.id).startsWith("path-") && (
                <button
                  type="button"
                  onClick={handleSetTargetPath}
                  className="mt-2 inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
                >
                  <Target className="h-3.5 w-3.5" />
                  {studentProfile?.target_career_path_id === activePath.id
                    ? "Active Target Path"
                    : "Pin as Target Path"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Matched vs Missing */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Matched Skills */}
        <section className="estage-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              {t("skillGap.matchedSkills")} ({gap.matched.length})
            </h2>
            <Badge variant="emerald">Verified from Profile / CV / Learning</Badge>
          </div>

          {gap.matched.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No matched skills for this path yet. Add skills in My Profile or complete learning items below.
            </p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              {gap.matched.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {sk}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Missing Priority Skills + Progress Tracking */}
        <section className="estage-card p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
            <Sparkles className="h-5 w-5 text-violet-600" />
            {t("skillGap.missingSkills")} ({gap.missing.length})
          </h2>

          {gap.missing.length === 0 ? (
            <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-xs font-medium text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
              You have acquired all core skills required for {pathTitle(activePath)}!
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {gap.missing.map((skillName) => {
                const prog = progressMap[skillName.toLowerCase()];
                const currentStatus = prog?.status || "not_started";
                const resources = getSkillResources(skillName);

                return (
                  <div
                    key={skillName}
                    className="rounded-2xl border border-lavender-200 p-4 dark:border-navy-700"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {currentStatus === "completed" ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : currentStatus === "in_progress" ? (
                          <Clock className="h-4 w-4 text-amber-500" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-400" />
                        )}
                        <span className="font-display text-sm font-bold text-navy-950 dark:text-white">
                          {skillName}
                        </span>
                      </div>

                      <select
                        disabled={savingSkill === skillName}
                        value={currentStatus}
                        onChange={(e) => handleStatusChange(skillName, e.target.value)}
                        className="estage-input !w-auto !py-1 text-xs"
                      >
                        <option value="not_started">{t("skillGap.notStarted")}</option>
                        <option value="in_progress">{t("skillGap.inProgress")}</option>
                        <option value="completed">{t("skillGap.completed")}</option>
                      </select>
                    </div>

                    <div className="mt-2.5 space-y-1">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        <BookOpen className="h-3.5 w-3.5" />
                        {t("skillGap.resources")}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {resources.map((res) => (
                          <a
                            key={res.url}
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-lavender-100 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100 dark:bg-navy-800 dark:text-violet-300"
                          >
                            <span>{res.title}</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
