import { useEffect, useState } from "react";
import {
  AlertCircle,
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  FolderGit2,
  GraduationCap,
  Languages,
  Plus,
  Save,
  Trash2,
  User,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  COMPANY_SECTORS,
  EDUCATION_LEVELS,
  GRADUATION_YEARS,
  INTERNSHIP_TYPES,
  LANGUAGE_LEVELS,
  LANGUAGE_OPTIONS,
  MOROCCO_CITIES,
  MOROCCO_UNIVERSITIES,
  SKILL_CATALOG,
  SOFT_SKILLS_CATALOG,
  STUDY_FIELDS,
} from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { uploadPublicImage } from "../../services/dataService";
import { calculateStudentCompletion } from "../../utils/profileCompletion";
import { Badge, ProgressRing } from "../../components/ui/Primitives";

export default function StudentProfile() {
  const { user, profile, studentProfile, latestCv, refreshAccountData } = useAuth();
  const { lang, t } = useLanguage();

  const [personal, setPersonal] = useState({
    full_name: "",
    phone: "",
    city: "Casablanca",
    avatar_url: "",
  });

  const [academic, setAcademic] = useState({
    university: "",
    degree: "",
    study_field: "Computer Science",
    education_level: "Bac+5",
    graduation_year: 2026,
    internship_type: "pfe",
  });

  const [professional, setProfessional] = useState({
    bio: "",
    skills: [],
    soft_skills: [],
    career_interests: [],
    preferred_cities: ["Casablanca"],
    languages: [{ name: "Arabic", level: "Native" }],
    experiences: [],
    projects: [],
    certifications: [],
  });

  const [customSkill, setCustomSkill] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    if (profile) {
      setPersonal({
        full_name: profile.full_name || "",
        phone: profile.phone || "",
        city: studentProfile?.city || "Casablanca",
        avatar_url: profile.avatar_url || "",
      });
    }
    if (studentProfile) {
      setAcademic({
        university: studentProfile.university || "",
        degree: studentProfile.degree || "",
        study_field: studentProfile.study_field || "Computer Science",
        education_level: studentProfile.education_level || "Bac+5",
        graduation_year: studentProfile.graduation_year || 2026,
        internship_type: studentProfile.internship_type || "pfe",
      });
      setProfessional({
        bio: studentProfile.bio || "",
        skills: studentProfile.skills || [],
        soft_skills: studentProfile.soft_skills || [],
        career_interests: studentProfile.career_interests || [],
        preferred_cities: studentProfile.preferred_cities || [
          studentProfile.city || "Casablanca",
        ],
        languages: studentProfile.languages || [
          { name: "Arabic", level: "Native" },
          { name: "French", level: "Fluent (C1/C2)" },
        ],
        experiences: studentProfile.experiences || [],
        projects: studentProfile.projects || [],
        certifications: studentProfile.certifications || [],
      });
    }
  }, [profile, studentProfile]);

  const previewCompletion = calculateStudentCompletion(
    { ...profile, ...personal },
    { ...studentProfile, ...academic, ...professional, city: personal.city },
    latestCv
  );

  const handleAvatarChange = async (file) => {
    if (!file || !user) return;
    if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
      return setFeedback({
        type: "error",
        text: "Please upload a PNG, JPG, or WEBP image.",
      });
    }
    if (file.size > 2 * 1024 * 1024) {
      return setFeedback({
        type: "error",
        text: "Profile picture must be under 2 MB.",
      });
    }
    setUploadingAvatar(true);
    try {
      const publicUrl = await uploadPublicImage("avatars", user.id, file);
      setPersonal((p) => ({ ...p, avatar_url: publicUrl }));
      await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("id", user.id);
      await refreshAccountData();
      setFeedback({ type: "success", text: "Profile picture updated." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const toggleSkill = (skill) => {
    setProfessional((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill],
    }));
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!professional.skills.includes(trimmed)) {
      setProfessional((prev) => ({
        ...prev,
        skills: [...prev.skills, trimmed],
      }));
    }
    setCustomSkill("");
  };

  const toggleCityPref = (city) => {
    setProfessional((prev) => ({
      ...prev,
      preferred_cities: prev.preferred_cities.includes(city)
        ? prev.preferred_cities.filter((c) => c !== city)
        : [...prev.preferred_cities, city],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    if (!supabase || !user) {
      return setFeedback({
        type: "error",
        text: "Supabase connection is required to save profile.",
      });
    }
    if (!personal.full_name.trim()) {
      return setFeedback({ type: "error", text: "Full Name is required." });
    }

    setSaving(true);
    try {
      const { error: profErr } = await supabase
        .from("profiles")
        .update({
          full_name: personal.full_name.trim(),
          phone: personal.phone.trim(),
          avatar_url: personal.avatar_url,
        })
        .eq("id", user.id);
      if (profErr) throw profErr;

      const { error: spErr } = await supabase
        .from("student_profiles")
        .upsert({
          id: user.id,
          city: personal.city,
          preferred_cities: professional.preferred_cities.length
            ? professional.preferred_cities
            : [personal.city],
          university: academic.university.trim(),
          degree: academic.degree.trim(),
          study_field: academic.study_field,
          education_level: academic.education_level,
          graduation_year: Number(academic.graduation_year),
          internship_type: academic.internship_type,
          skills: professional.skills,
          soft_skills: professional.soft_skills,
          career_interests: professional.career_interests,
          languages: professional.languages,
          experiences: professional.experiences,
          projects: professional.projects,
          certifications: professional.certifications,
          bio: professional.bio.trim(),
        });
      if (spErr) throw spErr;

      await refreshAccountData();
      setFeedback({
        type: "success",
        text: "Your student profile has been saved and your match scores are updated!",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.message || "Failed to save profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("profile.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("profile.subtitle")}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5 rounded-2xl border border-lavender-200 bg-white px-4 py-2 dark:border-navy-700 dark:bg-navy-900">
            <ProgressRing score={previewCompletion.percentage} size={44} strokeWidth={4} />
            <div className="text-xs">
              <p className="font-bold text-navy-950 dark:text-white">{t("profile.completion")}</p>
              <p className="text-slate-500 dark:text-slate-400">
                {previewCompletion.completedCount}/{previewCompletion.totalCount}
              </p>
            </div>
          </div>
          <button type="submit" disabled={saving} className="estage-btn-primary">
            <Save className="h-4 w-4" />
            <span>{saving ? t("common.saving") : t("profile.saveProfile")}</span>
          </button>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border p-4 text-sm ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 1. PERSONAL INFORMATION */}
      <section className="estage-card p-6">
        <div className="flex items-center gap-2 border-b border-lavender-100 pb-4 dark:border-navy-800">
          <User className="h-5 w-5 text-violet-600" />
          <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
            {t("profile.personalInfo")}
          </h2>
        </div>

        <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative h-20 w-20 shrink-0">
            {personal.avatar_url ? (
              <img
                src={personal.avatar_url}
                alt={personal.full_name}
                className="h-20 w-20 rounded-2xl border border-lavender-200 object-cover dark:border-navy-700"
              />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 font-display text-xl font-bold text-white">
                {(personal.full_name || "ST").slice(0, 2).toUpperCase()}
              </div>
            )}
            <label
              title="Upload profile picture"
              className="absolute -bottom-2 -right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-violet-600 text-white shadow transition hover:bg-violet-700"
            >
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => handleAvatarChange(e.target.files?.[0])}
              />
            </label>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-navy-950 dark:text-white">
              Profile Picture
            </p>
            <p className="mt-1">
              {uploadingAvatar
                ? "Uploading image..."
                : "Upload a professional headshot (PNG or JPG, max 2 MB)."}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">{t("auth.fullNameLabel")}</label>
            <input
              required
              className="estage-input"
              value={personal.full_name}
              onChange={(e) =>
                setPersonal({ ...personal, full_name: e.target.value })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">{t("common.email")}</label>
            <input
              disabled
              className="estage-input cursor-not-allowed opacity-70"
              value={profile?.email || user?.email || ""}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">{t("common.phone")}</label>
            <input
              className="estage-input"
              placeholder="+212 6 00 00 00 00"
              value={personal.phone}
              onChange={(e) =>
                setPersonal({ ...personal, phone: e.target.value })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">{t("common.city")}</label>
            <select
              className="estage-input"
              value={personal.city}
              onChange={(e) =>
                setPersonal({ ...personal, city: e.target.value })
              }
            >
              {MOROCCO_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 2. ACADEMIC INFORMATION */}
      <section className="estage-card p-6">
        <div className="flex items-center gap-2 border-b border-lavender-100 pb-4 dark:border-navy-800">
          <GraduationCap className="h-5 w-5 text-violet-600" />
          <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
            {t("profile.academicInfo")}
          </h2>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2 lg:col-span-1">
            <label className="mb-1 block text-xs font-semibold">
              {t("profile.university")}
            </label>
            <input
              list="morocco-universities"
              className="estage-input"
              placeholder="e.g. ENSIAS, ENSA, UIR, FST..."
              value={academic.university}
              onChange={(e) =>
                setAcademic({ ...academic, university: e.target.value })
              }
            />
            <datalist id="morocco-universities">
              {MOROCCO_UNIVERSITIES.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">{t("profile.degree")}</label>
            <input
              className="estage-input"
              placeholder="e.g. State Engineer, Master, Licence"
              value={academic.degree}
              onChange={(e) =>
                setAcademic({ ...academic, degree: e.target.value })
              }
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Study Field</label>
            <select
              className="estage-input"
              value={academic.study_field}
              onChange={(e) =>
                setAcademic({ ...academic, study_field: e.target.value })
              }
            >
              {STUDY_FIELDS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Education Level
            </label>
            <select
              className="estage-input"
              value={academic.education_level}
              onChange={(e) =>
                setAcademic({ ...academic, education_level: e.target.value })
              }
            >
              {EDUCATION_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Graduation Year
            </label>
            <select
              className="estage-input"
              value={academic.graduation_year}
              onChange={(e) =>
                setAcademic({ ...academic, graduation_year: Number(e.target.value) })
              }
            >
              {GRADUATION_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Internship Type
            </label>
            <select
              className="estage-input"
              value={academic.internship_type}
              onChange={(e) =>
                setAcademic({ ...academic, internship_type: e.target.value })
              }
            >
              {Object.values(INTERNSHIP_TYPES).map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* 3. PROFESSIONAL INFORMATION */}
      <section className="estage-card p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-lavender-100 pb-4 dark:border-navy-800">
          <Briefcase className="h-5 w-5 text-violet-600" />
          <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
            {t("profile.professionalInfo")}
          </h2>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">
            {t("profile.bio")}
          </label>
          <textarea
            rows={3}
            className="estage-input"
            placeholder="Final-year Software Engineering student passionate about cloud architecture and React..."
            value={professional.bio}
            onChange={(e) =>
              setProfessional({ ...professional, bio: e.target.value })
            }
          />
        </div>

        {/* Skills */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold">
              Skills ({professional.skills.length} selected)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add custom skill..."
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomSkill();
                  }
                }}
                className="estage-input !w-44 !py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={addCustomSkill}
                className="estage-btn-secondary !px-3 !py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from(new Set([...SKILL_CATALOG, ...professional.skills])).map(
              (skill) => {
                const active = professional.skills.includes(skill);
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "border-violet-600 bg-violet-600 text-white"
                        : "border-lavender-200 bg-lavender-50 text-slate-600 hover:border-violet-300 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
                    }`}
                  >
                    {skill}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* Soft Skills */}
        <div>
          <label className="mb-2 block text-xs font-semibold">
            {t("profile.softSkills")} ({professional.soft_skills.length})
          </label>
          <div className="flex flex-wrap gap-2">
            {SOFT_SKILLS_CATALOG.map((skill) => {
              const active = professional.soft_skills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() =>
                    setProfessional((prev) => ({
                      ...prev,
                      soft_skills: active
                        ? prev.soft_skills.filter((s) => s !== skill)
                        : [...prev.soft_skills, skill],
                    }))
                  }
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-lavender-200 bg-white text-slate-600 hover:border-emerald-300 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
                  }`}
                >
                  {skill}
                </button>
              );
            })}
          </div>
        </div>

        {/* Career Interests */}
        <div>
          <label className="mb-2 block text-xs font-semibold">
            {t("profile.careerInterests")} ({professional.career_interests.length})
          </label>
          <div className="flex flex-wrap gap-2">
            {COMPANY_SECTORS.map((sec) => {
              const active = professional.career_interests.includes(sec.en);
              return (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() =>
                    setProfessional((prev) => ({
                      ...prev,
                      career_interests: active
                        ? prev.career_interests.filter((x) => x !== sec.en)
                        : [...prev.career_interests, sec.en],
                    }))
                  }
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-lavender-200 bg-white text-slate-600 hover:border-violet-300 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
                  }`}
                >
                  {lang === "ar" ? sec.ar : lang === "fr" ? sec.fr : sec.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Preferred Cities */}
        <div>
          <label className="mb-2 block text-xs font-semibold">
            {t("profile.preferredCities")}
          </label>
          <div className="flex flex-wrap gap-2">
            {MOROCCO_CITIES.map((city) => {
              const active = professional.preferred_cities.includes(city);
              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => toggleCityPref(city)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-lavender-200 bg-white text-slate-600 hover:border-blue-300 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>
        </div>

        {/* Languages */}
        <div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs font-semibold">
              <Languages className="h-4 w-4 text-violet-600" />
              {t("profile.languages")}
            </label>
            <button
              type="button"
              onClick={() =>
                setProfessional((p) => ({
                  ...p,
                  languages: [
                    ...p.languages,
                    { name: "English", level: "Intermediate (B1/B2)" },
                  ],
                }))
              }
              className="estage-btn-secondary !px-3 !py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Language
            </button>
          </div>
          <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
            {professional.languages.map((lang, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 rounded-xl border border-lavender-200 p-2.5 dark:border-navy-700"
              >
                <select
                  className="estage-input !py-1.5 text-xs"
                  value={lang.name}
                  onChange={(e) => {
                    const next = [...professional.languages];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setProfessional({ ...professional, languages: next });
                  }}
                >
                  {LANGUAGE_OPTIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <select
                  className="estage-input !py-1.5 text-xs"
                  value={lang.level}
                  onChange={(e) => {
                    const next = [...professional.languages];
                    next[idx] = { ...next[idx], level: e.target.value };
                    setProfessional({ ...professional, languages: next });
                  }}
                >
                  {LANGUAGE_LEVELS.map((lv) => (
                    <option key={lv} value={lv}>
                      {lv}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setProfessional((p) => ({
                      ...p,
                      languages: p.languages.filter((_, i) => i !== idx),
                    }))
                  }
                  aria-label="Remove language"
                  className="p-1.5 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Experiences */}
        <div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs font-semibold">
              <Briefcase className="h-4 w-4 text-violet-600" />
              Experience
            </label>
            <button
              type="button"
              onClick={() =>
                setProfessional((p) => ({
                  ...p,
                  experiences: [
                    ...p.experiences,
                    { role: "", company: "", duration: "", summary: "" },
                  ],
                }))
              }
              className="estage-btn-secondary !px-3 !py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Experience
            </button>
          </div>
          <div className="mt-2.5 space-y-3">
            {professional.experiences.map((exp, idx) => (
              <div
                key={idx}
                className="grid gap-2.5 rounded-xl border border-lavender-200 p-3.5 sm:grid-cols-3 dark:border-navy-700"
              >
                <input
                  placeholder="Role (e.g. Web Intern)"
                  className="estage-input !py-2 text-xs"
                  value={exp.role}
                  onChange={(e) => {
                    const next = [...professional.experiences];
                    next[idx] = { ...next[idx], role: e.target.value };
                    setProfessional({ ...professional, experiences: next });
                  }}
                />
                <input
                  placeholder="Organization"
                  className="estage-input !py-2 text-xs"
                  value={exp.company}
                  onChange={(e) => {
                    const next = [...professional.experiences];
                    next[idx] = { ...next[idx], company: e.target.value };
                    setProfessional({ ...professional, experiences: next });
                  }}
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Duration (e.g. Jul–Aug 2025)"
                    className="estage-input !py-2 text-xs"
                    value={exp.duration}
                    onChange={(e) => {
                      const next = [...professional.experiences];
                      next[idx] = { ...next[idx], duration: e.target.value };
                      setProfessional({ ...professional, experiences: next });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProfessional((p) => ({
                        ...p,
                        experiences: p.experiences.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-2 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  placeholder="Key responsibilities & outcomes"
                  className="estage-input !py-2 text-xs sm:col-span-3"
                  value={exp.summary}
                  onChange={(e) => {
                    const next = [...professional.experiences];
                    next[idx] = { ...next[idx], summary: e.target.value };
                    setProfessional({ ...professional, experiences: next });
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Projects */}
        <div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs font-semibold">
              <FolderGit2 className="h-4 w-4 text-violet-600" />
              Academic & Personal Projects
            </label>
            <button
              type="button"
              onClick={() =>
                setProfessional((p) => ({
                  ...p,
                  projects: [...p.projects, { title: "", stack: "", summary: "" }],
                }))
              }
              className="estage-btn-secondary !px-3 !py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Project
            </button>
          </div>
          <div className="mt-2.5 space-y-3">
            {professional.projects.map((proj, idx) => (
              <div
                key={idx}
                className="grid gap-2.5 rounded-xl border border-lavender-200 p-3.5 sm:grid-cols-2 dark:border-navy-700"
              >
                <input
                  placeholder="Project Title"
                  className="estage-input !py-2 text-xs"
                  value={proj.title}
                  onChange={(e) => {
                    const next = [...professional.projects];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setProfessional({ ...professional, projects: next });
                  }}
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Tools / Tech Stack"
                    className="estage-input !py-2 text-xs"
                    value={proj.stack}
                    onChange={(e) => {
                      const next = [...professional.projects];
                      next[idx] = { ...next[idx], stack: e.target.value };
                      setProfessional({ ...professional, projects: next });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProfessional((p) => ({
                        ...p,
                        projects: p.projects.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-2 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  placeholder="Brief description & impact"
                  className="estage-input !py-2 text-xs sm:col-span-2"
                  value={proj.summary}
                  onChange={(e) => {
                    const next = [...professional.projects];
                    next[idx] = { ...next[idx], summary: e.target.value };
                    setProfessional({ ...professional, projects: next });
                  }}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Certifications */}
        <div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-1.5 text-xs font-semibold">
              <Award className="h-4 w-4 text-violet-600" />
              Certifications (Optional)
            </label>
            <button
              type="button"
              onClick={() =>
                setProfessional((p) => ({
                  ...p,
                  certifications: [
                    ...p.certifications,
                    { name: "", issuer: "", year: "2026" },
                  ],
                }))
              }
              className="estage-btn-secondary !px-3 !py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Certification
            </button>
          </div>
          <div className="mt-2.5 space-y-2.5">
            {professional.certifications.map((cert, idx) => (
              <div
                key={idx}
                className="grid gap-2.5 rounded-xl border border-lavender-200 p-3 sm:grid-cols-3 dark:border-navy-700"
              >
                <input
                  placeholder="Certification Name"
                  className="estage-input !py-2 text-xs"
                  value={cert.name}
                  onChange={(e) => {
                    const next = [...professional.certifications];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setProfessional({ ...professional, certifications: next });
                  }}
                />
                <input
                  placeholder="Issuer (AWS, Cisco, Coursera)"
                  className="estage-input !py-2 text-xs"
                  value={cert.issuer}
                  onChange={(e) => {
                    const next = [...professional.certifications];
                    next[idx] = { ...next[idx], issuer: e.target.value };
                    setProfessional({ ...professional, certifications: next });
                  }}
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Year"
                    className="estage-input !py-2 text-xs"
                    value={cert.year}
                    onChange={(e) => {
                      const next = [...professional.certifications];
                      next[idx] = { ...next[idx], year: e.target.value };
                      setProfessional({ ...professional, certifications: next });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setProfessional((p) => ({
                        ...p,
                        certifications: p.certifications.filter(
                          (_, i) => i !== idx
                        ),
                      }))
                    }
                    className="p-2 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button type="submit" disabled={saving} className="estage-btn-primary px-8 py-3">
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving Changes..." : "Save Complete Profile"}</span>
        </button>
      </div>
    </form>
  );
}
