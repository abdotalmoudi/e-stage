import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileText,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Upload,
  XCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { CV_GOOD_SECTIONS } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { uploadCvToStorage } from "../../services/dataService";
import { analyzeCvFile } from "../../utils/cvAnalyzer";
import { Badge, Modal, ProgressRing } from "../../components/ui/Primitives";

export default function CVScannerPage() {
  const { user, studentProfile, latestCv, refreshAccountData } = useAuth();
  const { t } = useLanguage();

  const [dragOver, setDragOver] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncedMsg, setSyncedMsg] = useState("");
  const [showSampleModal, setShowSampleModal] = useState(false);

  const activeResult = analysis || (latestCv?.is_valid_cv ? {
    fileName: latestCv.file_name,
    qualityScore: latestCv.quality_score,
    readabilityScore: latestCv.readability_score,
    detectedSections: latestCv.detected_sections || [],
    missingSections: latestCv.missing_sections || [],
    extractedSkills: latestCv.extracted_skills || [],
    extractedProfile: latestCv.extracted_profile || {},
    suggestions: latestCv.suggestions || [],
    savedInCloud: true,
  } : null);

  const handleFile = async (file) => {
    if (!file) return;
    setErrorMsg("");
    setSyncedMsg("");
    setAnalysis(null);
    setAnalyzing(true);

    const result = await analyzeCvFile(file);

    if (!result.ok) {
      setAnalyzing(false);
      setErrorMsg(result.error);
      return;
    }

    // Upload validated CV PDF to Supabase Storage and persist analysis
    let savedInCloud = false;
    if (supabase && user) {
      try {
        const cvPath = await uploadCvToStorage(user.id, file);
        const { error: dbErr } = await supabase.from("cv_analyses").insert({
          student_id: user.id,
          file_name: result.fileName,
          file_path: cvPath,
          file_size: result.fileSize,
          is_valid_cv: true,
          quality_score: result.qualityScore,
          readability_score: result.readabilityScore,
          extracted_skills: result.extractedSkills,
          detected_sections: result.detectedSections,
          missing_sections: result.missingSections,
          suggestions: result.suggestions,
          extracted_profile: result.extractedProfile,
          raw_text_preview: result.rawTextPreview,
        });
        if (dbErr) throw dbErr;
        await refreshAccountData();
        savedInCloud = true;
      } catch (err) {
        setAnalyzing(false);
        setErrorMsg(
          `Your CV was parsed locally, but cloud saving failed: ${err.message}`
        );
        setAnalysis({ ...result, savedInCloud: false });
        return;
      }
    }

    setAnalyzing(false);
    setAnalysis({ ...result, savedInCloud });
  };

  const syncExtractedToProfile = async () => {
    if (!supabase || !user || !activeResult) return;
    setSyncing(true);
    setSyncedMsg("");
    try {
      const mergedSkills = Array.from(
        new Set([
          ...(studentProfile?.skills || []),
          ...(activeResult.extractedSkills || []),
        ])
      );

      const updates = {
        id: user.id,
        skills: mergedSkills,
      };
      if (!studentProfile?.study_field && activeResult.extractedProfile?.studyField) {
        updates.study_field = activeResult.extractedProfile.studyField;
      }
      if (activeResult.extractedProfile?.city) {
        updates.city = activeResult.extractedProfile.city;
      }
      if (activeResult.extractedProfile?.educationLevel) {
        updates.education_level = activeResult.extractedProfile.educationLevel;
      }

      const { error } = await supabase
        .from("student_profiles")
        .upsert(updates);
      if (error) throw error;

      await refreshAccountData();
      setSyncedMsg(
        `Synced ${activeResult.extractedSkills.length} extracted skills and profile hints to your Student Profile!`
      );
    } catch (err) {
      setErrorMsg(err.message || "Could not sync to profile.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            CV Scanner & Analyzer
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Review the Moroccan internship CV guide below, then upload your PDF CV for real text extraction and skill analysis.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowSampleModal(true)}
          className="estage-btn-secondary shrink-0"
        >
          <Eye className="h-4 w-4" />
          <span>{t("cvScanner.guideBtn")}</span>
        </button>
      </div>

      {/* BEFORE UPLOADING: GUIDE & EXAMPLE STRUCTURE */}
      <section className="estage-card p-6">
        <div className="flex flex-col justify-between gap-4 border-b border-lavender-100 pb-4 sm:flex-row sm:items-center dark:border-navy-800">
          <div>
            <Badge variant="violet">Before You Upload</Badge>
            <h2 className="mt-2 font-display text-lg font-bold text-navy-950 dark:text-white">
              What a Professionally Structured CV Should Contain
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowSampleModal(true)}
            className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
          >
            Preview sample layout →
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CV_GOOD_SECTIONS.map((sec, idx) => (
            <div
              key={sec.key}
              className="rounded-xl border border-lavender-200 bg-lavender-50/70 p-3.5 dark:border-navy-700 dark:bg-navy-850"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">
                  0{idx + 1}. {sec.required ? "Essential" : "Optional"}
                </span>
              </div>
              <h3 className="mt-1 font-display text-sm font-bold text-navy-950 dark:text-white">
                {sec.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {sec.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* UPLOAD ZONE */}
      <section className="estage-card p-6">
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition ${
            dragOver
              ? "border-violet-600 bg-violet-50 dark:border-violet-400 dark:bg-violet-950/30"
              : "border-lavender-300 bg-lavender-50/50 hover:border-violet-400 dark:border-navy-700 dark:bg-navy-850/60"
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">
            {analyzing ? (
              <RefreshCw className="h-7 w-7 animate-spin" />
            ) : (
              <Upload className="h-7 w-7" />
            )}
          </div>
          <p className="mt-3 font-display text-base font-bold text-navy-950 dark:text-white">
            {analyzing
              ? t("cvScanner.analyzing")
              : t("cvScanner.dropTitle")}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {t("cvScanner.dropHint")}
          </p>
          <input
            type="file"
            accept=".pdf,application/pdf"
            disabled={analyzing}
            className="hidden"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">CV Validation Failed</p>
              <p className="mt-0.5 text-xs">{errorMsg}</p>
            </div>
          </div>
        )}

        {syncedMsg && (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{syncedMsg}</span>
          </div>
        )}
      </section>

      {/* ANALYSIS RESULTS */}
      {activeResult && (
        <section className="space-y-6">
          <div className="estage-card p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-lavender-100 pb-5 sm:flex-row sm:items-center dark:border-navy-800">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <FileCheck2 className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
                      {activeResult.fileName}
                    </h2>
                    <Badge variant="emerald">Valid CV Verified</Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Real PDF text extraction completed ·{" "}
                    {activeResult.savedInCloud
                      ? "Stored securely in Supabase Storage"
                      : "Analyzed"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-5">
                <div className="text-center">
                  <ProgressRing score={activeResult.qualityScore} size={62} />
                  <p className="mt-1 text-[11px] font-semibold text-slate-500">
                    {t("cvScanner.qualityScore")}
                  </p>
                </div>
                <div className="text-center">
                  <ProgressRing score={activeResult.readabilityScore} size={62} />
                  <p className="mt-1 text-[11px] font-semibold text-slate-500">
                    {t("cvScanner.readabilityScore")}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              {/* Detected & Missing Sections */}
              <div>
                <h3 className="font-display text-sm font-bold text-navy-950 dark:text-white">
                  Section Detection
                </h3>
                <div className="mt-3 space-y-2">
                  {CV_GOOD_SECTIONS.map((sec) => {
                    const found = activeResult.detectedSections.includes(sec.key);
                    return (
                      <div
                        key={sec.key}
                        className="flex items-center justify-between rounded-xl border border-lavender-200 px-3.5 py-2.5 text-xs dark:border-navy-700"
                      >
                        <span className="font-medium text-navy-950 dark:text-white">
                          {sec.title}
                        </span>
                        {found ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" /> Detected
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                            <XCircle className="h-4 w-4" />{" "}
                            {sec.required ? "Missing" : "Optional"}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Extracted Skills & Profile Hints */}
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-navy-950 dark:text-white">
                      Extracted Skills ({activeResult.extractedSkills.length})
                    </h3>
                    {activeResult.extractedSkills.length > 0 && (
                      <button
                        type="button"
                        disabled={syncing}
                        onClick={syncExtractedToProfile}
                        className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                        <span>{syncing ? "Syncing..." : "Sync to Profile"}</span>
                      </button>
                    )}
                  </div>
                  {activeResult.extractedSkills.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeResult.extractedSkills.map((skill) => (
                        <Badge key={skill} variant="violet">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      No catalogued skills detected automatically. Add your skills manually in My Profile.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-lavender-200 bg-lavender-50 p-4 text-xs dark:border-navy-700 dark:bg-navy-850">
                  <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Profile Info Extracted from CV
                  </h4>
                  <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                    <p>
                      <strong>Email:</strong>{" "}
                      {activeResult.extractedProfile?.email || "Not detected"}
                    </p>
                    <p>
                      <strong>Phone:</strong>{" "}
                      {activeResult.extractedProfile?.phone || "Not detected"}
                    </p>
                    <p>
                      <strong>City:</strong>{" "}
                      {activeResult.extractedProfile?.city || "Not detected"}
                    </p>
                    <p>
                      <strong>Level:</strong>{" "}
                      {activeResult.extractedProfile?.educationLevel ||
                        "Not detected"}
                    </p>
                    <p className="sm:col-span-2">
                      <strong>Languages:</strong>{" "}
                      {activeResult.extractedProfile?.languages?.length
                        ? activeResult.extractedProfile.languages.join(", ")
                        : "Not detected"}
                    </p>
                  </div>
                </div>

                {activeResult.suggestions?.length > 0 && (
                  <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-800/50 dark:bg-blue-950/25">
                    <h4 className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                      <Lightbulb className="h-4 w-4" />
                      CV Quality Suggestions
                    </h4>
                    <ul className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                      {activeResult.suggestions.map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t border-lavender-100 pt-4 dark:border-navy-800">
              <Link to="/student/matches" className="estage-btn-primary">
                <span>View Personalized Company Matches</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Professional CV Sample Modal */}
      <Modal
        open={showSampleModal}
        onClose={() => setShowSampleModal(false)}
        maxWidth="max-w-2xl"
        title="Example of a Professionally Structured Moroccan CV"
        subtitle="Use this clean 1-page layout as a reference before uploading your PDF."
      >
        <div className="rounded-2xl border border-lavender-200 bg-white p-6 text-xs text-slate-700 shadow-inner dark:border-navy-700 dark:bg-navy-950 dark:text-slate-200">
          <div className="border-b border-lavender-200 pb-3 dark:border-navy-800">
            <h3 className="font-display text-lg font-extrabold text-violet-700 dark:text-violet-300">
              YASSINE BENALI
            </h3>
            <p className="font-semibold text-navy-950 dark:text-white">
              Final-Year Software Engineering Student — Seeking 6-Month PFE Internship
            </p>
            <p className="mt-1 text-slate-500">
              Casablanca, Morocco · +212 6 12 34 56 78 · yassine.benali@email.ma · github.com/ybenali
            </p>
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <p className="font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Professional Summary
              </p>
              <p className="mt-0.5">
                Bac+5 Computer Science student specializing in full-stack React/Node.js applications and PostgreSQL data modeling, seeking a PFE internship starting February 2027.
              </p>
            </div>
            <div>
              <p className="font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Education
              </p>
              <p className="mt-0.5 font-semibold">
                ENSA — State Engineering Degree in Computer Science (2022–2027)
              </p>
            </div>
            <div>
              <p className="font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Technical Skills
              </p>
              <p className="mt-0.5">
                React, JavaScript, TypeScript, Python, SQL, PostgreSQL, Docker, Git, Agile/Scrum
              </p>
            </div>
            <div>
              <p className="font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Experience & Projects
              </p>
              <p className="mt-0.5 font-semibold">
                Technical Intern — Digital Platform Team (Jul–Aug 2026)
              </p>
              <p>• Built REST endpoints and automated test coverage, cutting manual QA time by 35%.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <p className="font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  Languages
                </p>
                <p>Arabic (Native), French (Fluent C1), English (Fluent B2)</p>
              </div>
              <div>
                <p className="font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  Certifications
                </p>
                <p>AWS Cloud Practitioner · Meta Front-End Developer</p>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3.5 w-3.5" /> Export as a selectable-text PDF (not a scanned photo).
          </span>
          <button
            type="button"
            onClick={() => setShowSampleModal(false)}
            className="estage-btn-primary text-xs"
          >
            Got it
          </button>
        </div>
      </Modal>
    </div>
  );
}
