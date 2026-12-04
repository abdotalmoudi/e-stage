import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  ExternalLink,
  FileCheck2,
  FileText,
  Send,
  Upload,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { INTERNSHIP_TYPES } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { getCvSignedUrl, uploadCvToStorage } from "../../services/dataService";
import { analyzeCvFile } from "../../utils/cvAnalyzer";
import { Badge, CompanyAvatar, Modal } from "../ui/Primitives";

const STEP_LABELS = [
  "Premium Details",
  "Application Form",
  "CV Preview",
  "Review & Confirm",
];

export default function PremiumApplyWizardModal({
  open,
  company,
  offer = null,
  matchScore = 0,
  onClose,
  onSubmitted,
}) {
  const { user, profile, studentProfile, latestCv, refreshAccountData } = useAuth();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    applicantName: "",
    applicantEmail: "",
    applicantPhone: "",
    internshipType: "pfe",
    portfolioUrl: "",
    coverLetter: "",
    additionalMessage: "",
  });

  const [cvMode, setCvMode] = useState("existing"); // existing | upload
  const [newCvFile, setNewCvFile] = useState(null);
  const [newCvAnalysis, setNewCvAnalysis] = useState(null);
  const [cvChecking, setCvChecking] = useState(false);
  const [cvPreviewUrl, setCvPreviewUrl] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedApp, setSubmittedApp] = useState(null);

  useEffect(() => {
    if (!open || !company) return;
    setStep(1);
    setConfirmed(false);
    setError("");
    setSubmittedApp(null);
    setNewCvFile(null);
    setNewCvAnalysis(null);
    setCvMode(latestCv?.is_valid_cv ? "existing" : "upload");

    const name = profile?.full_name || "";
    const type = offer?.internship_type || studentProfile?.internship_type || "pfe";
    const field = studentProfile?.study_field || "Engineering";

    setForm({
      applicantName: name,
      applicantEmail: profile?.email || user?.email || "",
      applicantPhone: profile?.phone || "",
      internshipType: type,
      portfolioUrl: "",
      coverLetter: `Dear ${company.hr_contact_name || "Recruitment Team"},\n\nI am writing to express my strong interest in a ${INTERNSHIP_TYPES[type]?.label || "internship"} opportunity at ${company.name}${offer ? ` for the "${offer.title}" position` : ""}. Currently pursuing ${studentProfile?.education_level || "higher education"} in ${field}${studentProfile?.university ? ` at ${studentProfile.university}` : ""}, I have developed solid skills in ${(studentProfile?.skills || []).slice(0, 5).join(", ") || "my academic field"}.\n\nThank you for considering my application.\n\nSincerely,\n${name}`,
      additionalMessage: "",
    });
  }, [open, company, offer, profile, studentProfile, latestCv, user]);

  useEffect(() => {
    if (!open) return;
    if (cvMode === "existing" && latestCv?.file_path) {
      getCvSignedUrl(latestCv.file_path)
        .then(setCvPreviewUrl)
        .catch(() => setCvPreviewUrl(null));
    } else if (cvMode === "upload" && newCvFile) {
      const url = URL.createObjectURL(newCvFile);
      setCvPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setCvPreviewUrl(null);
    }
  }, [open, cvMode, latestCv, newCvFile]);

  if (!company) return null;

  const handleCvUploadSelect = async (file) => {
    if (!file) return;
    setError("");
    setCvChecking(true);
    const result = await analyzeCvFile(file);
    setCvChecking(false);
    if (!result.ok) {
      setNewCvFile(null);
      setNewCvAnalysis(null);
      return setError(result.error);
    }
    setNewCvFile(file);
    setNewCvAnalysis(result);
  };

  const validateStep = () => {
    setError("");
    if (step === 2) {
      if (!form.applicantName.trim() || !/^\S+@\S+\.\S+$/.test(form.applicantEmail)) {
        setError("Please provide a valid full name and email address.");
        return false;
      }
      if (form.applicantPhone.replace(/\D/g, "").length < 8) {
        setError("Please provide a valid phone number.");
        return false;
      }
      if (form.coverLetter.trim().length < 40) {
        setError("Please write a meaningful cover letter (at least 40 characters).");
        return false;
      }
    }
    if (step === 3) {
      if (cvMode === "existing" && !latestCv?.file_path) {
        setError("No valid CV found on your profile. Please upload a PDF CV.");
        return false;
      }
      if (cvMode === "upload" && (!newCvFile || !newCvAnalysis?.isValidCv)) {
        setError("Please upload and validate a PDF CV before continuing.");
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!confirmed) {
      return setError("Please confirm that your application details are accurate.");
    }
    if (!supabase || !user) {
      return setError("Authentication and Supabase connection are required.");
    }
    if (company.id.startsWith("ref-")) {
      return setError(
        "This is a local fallback reference company. Run supabase/migrations/002_seed_reference_companies.sql to store applications in Supabase."
      );
    }

    setError("");
    setSubmitting(true);

    try {
      let cvPath = latestCv?.file_path;
      let cvName = latestCv?.file_name;

      if (cvMode === "upload" && newCvFile && newCvAnalysis) {
        cvPath = await uploadCvToStorage(user.id, newCvFile);
        cvName = newCvFile.name;

        await supabase.from("cv_analyses").insert({
          student_id: user.id,
          file_name: newCvFile.name,
          file_path: cvPath,
          file_size: newCvFile.size,
          is_valid_cv: true,
          quality_score: newCvAnalysis.qualityScore,
          readability_score: newCvAnalysis.readabilityScore,
          extracted_skills: newCvAnalysis.extractedSkills,
          detected_sections: newCvAnalysis.detectedSections,
          missing_sections: newCvAnalysis.missingSections,
          suggestions: newCvAnalysis.suggestions,
          extracted_profile: newCvAnalysis.extractedProfile,
          raw_text_preview: newCvAnalysis.rawTextPreview,
        });
      }

      const { data, error: insertErr } = await supabase
        .from("applications")
        .insert({
          student_id: user.id,
          company_id: company.id,
          offer_id: offer?.id || null,
          application_type: "premium",
          applicant_name: form.applicantName.trim(),
          applicant_email: form.applicantEmail.trim(),
          applicant_phone: form.applicantPhone.trim(),
          internship_type: form.internshipType,
          cv_path: cvPath,
          cv_name: cvName,
          cover_letter: form.coverLetter.trim(),
          additional_message: form.additionalMessage.trim(),
          portfolio_url: form.portfolioUrl.trim(),
          match_score: matchScore || 0,
          status: "pending",
        })
        .select("*")
        .single();

      if (insertErr) throw insertErr;

      await supabase.from("notifications").insert({
        user_id: user.id,
        title: `Premium Application sent to ${company.name}`,
        message: "Your Premium Application is now Pending review. Track updates in My Applications.",
        type: "application",
        link: "/student/applications",
      });

      await refreshAccountData();
      setSubmittedApp(data);
      onSubmitted?.(data);
    } catch (err) {
      setError(err.message || "Failed to submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      title={submittedApp ? "Premium Application Submitted" : `Premium Apply — ${company.name}`}
      subtitle={
        submittedApp
          ? "Your dossier has been recorded and is ready for tracking."
          : `Step ${step} of 4: ${STEP_LABELS[step - 1]}`
      }
    >
      {submittedApp ? (
        <div className="space-y-5 text-center py-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-navy-950 dark:text-white">
              Application Sent Successfully!
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Your Premium Application to <strong>{company.name}</strong> is now{" "}
              <Badge variant="amber">Pending</Badge>.
            </p>
          </div>
          <div className="mx-auto max-w-md rounded-2xl border border-lavender-200 bg-lavender-50 p-4 text-left text-xs dark:border-navy-700 dark:bg-navy-850">
            <p><strong>Company:</strong> {company.name}</p>
            <p className="mt-1"><strong>Type:</strong> {INTERNSHIP_TYPES[form.internshipType]?.label}</p>
            <p className="mt-1"><strong>CV Attached:</strong> {submittedApp.cv_name}</p>
            <p className="mt-1"><strong>Application Tier:</strong> Premium</p>
          </div>
          <button type="button" onClick={onClose} className="estage-btn-primary">
            Done & Track Applications
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Progress stepper */}
          <div className="grid grid-cols-4 gap-2">
            {STEP_LABELS.map((label, idx) => {
              const sNum = idx + 1;
              const active = step === sNum;
              const done = step > sNum;
              return (
                <div key={label} className="space-y-1.5">
                  <div
                    className={`h-1.5 rounded-full transition ${
                      done || active
                        ? "bg-violet-600"
                        : "bg-lavender-200 dark:bg-navy-700"
                    }`}
                  />
                  <p
                    className={`truncate text-[11px] font-semibold ${
                      active
                        ? "text-violet-700 dark:text-violet-300"
                        : "text-slate-400"
                    }`}
                  >
                    {sNum}. {label}
                  </p>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: PREMIUM DETAILS & COMPANY SUMMARY */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-2xl border border-lavender-200 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
                <CompanyAvatar company={company} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-navy-950 dark:text-white">
                      {company.name}
                    </h3>
                    <Badge variant="violet">
                      <Crown className="h-3 w-3" />
                      Premium Workflow
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {company.industry} · {company.city}
                  </p>
                  {offer && (
                    <p className="mt-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
                      Position: {offer.title}
                    </p>
                  )}
                </div>
                {matchScore > 0 && (
                  <div className="text-right">
                    <p className="font-display text-xl font-extrabold text-violet-600 dark:text-violet-300">
                      {matchScore}%
                    </p>
                    <p className="text-[11px] text-slate-400">Match Score</p>
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    title: "Structured Dossier",
                    desc: "Highlights your CV quality score, skills, and portfolio cleanly.",
                  },
                  {
                    title: "Full CV & App Preview",
                    desc: "Inspect your PDF CV and cover letter side-by-side before sending.",
                  },
                  {
                    title: "Real-Time Tracking",
                    desc: "Monitor Pending, Under Review, Accepted, or Rejected status updates.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-lavender-200 p-3.5 dark:border-navy-700"
                  >
                    <p className="text-xs font-bold text-navy-950 dark:text-white">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: PROFESSIONAL APPLICATION FORM */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Full Name</label>
                  <input
                    className="estage-input"
                    value={form.applicantName}
                    onChange={(e) =>
                      setForm({ ...form, applicantName: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Email</label>
                  <input
                    type="email"
                    className="estage-input"
                    value={form.applicantEmail}
                    onChange={(e) =>
                      setForm({ ...form, applicantEmail: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Phone Number</label>
                  <input
                    type="tel"
                    className="estage-input"
                    value={form.applicantPhone}
                    onChange={(e) =>
                      setForm({ ...form, applicantPhone: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Internship Type</label>
                  <select
                    className="estage-input"
                    value={form.internshipType}
                    onChange={(e) =>
                      setForm({ ...form, internshipType: e.target.value })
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

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Portfolio / LinkedIn / GitHub (Optional)
                </label>
                <input
                  type="url"
                  placeholder="https://linkedin.com/in/your-profile"
                  className="estage-input"
                  value={form.portfolioUrl}
                  onChange={(e) =>
                    setForm({ ...form, portfolioUrl: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">Cover Letter</label>
                <textarea
                  rows={5}
                  className="estage-input"
                  value={form.coverLetter}
                  onChange={(e) =>
                    setForm({ ...form, coverLetter: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Additional Note for Recruiter (Optional)
                </label>
                <input
                  className="estage-input"
                  placeholder="Availability dates, relocation readiness, etc."
                  value={form.additionalMessage}
                  onChange={(e) =>
                    setForm({ ...form, additionalMessage: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          {/* STEP 3: CV PREVIEW */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {latestCv?.is_valid_cv && (
                  <button
                    type="button"
                    onClick={() => setCvMode("existing")}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                      cvMode === "existing"
                        ? "border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-950/40 dark:text-violet-300"
                        : "border-lavender-200 dark:border-navy-700"
                    }`}
                  >
                    Use Verified Profile CV ({latestCv.file_name})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCvMode("upload")}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    cvMode === "upload"
                      ? "border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-950/40 dark:text-violet-300"
                      : "border-lavender-200 dark:border-navy-700"
                  }`}
                >
                  Upload Another PDF CV
                </button>
              </div>

              {cvMode === "upload" && (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-300 bg-lavender-50/60 p-6 text-center transition hover:border-violet-500 dark:border-navy-700 dark:bg-navy-850">
                  <Upload className="h-7 w-7 text-violet-600 dark:text-violet-300" />
                  <p className="mt-2 text-sm font-semibold">
                    {cvChecking
                      ? "Validating & scanning PDF..."
                      : newCvFile
                      ? `${newCvFile.name} (Verified CV)`
                      : "Click to upload a valid PDF CV"}
                  </p>
                  <p className="text-xs text-slate-400">PDF only · Max 5 MB</p>
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    className="hidden"
                    onChange={(e) => handleCvUploadSelect(e.target.files?.[0])}
                  />
                </label>
              )}

              {(cvMode === "existing" ? latestCv : newCvAnalysis) && (
                <div className="rounded-2xl border border-lavender-200 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold text-navy-950 dark:text-white">
                      <FileCheck2 className="h-4 w-4 text-emerald-600" />
                      <span>
                        {cvMode === "existing"
                          ? latestCv.file_name
                          : newCvAnalysis.fileName}
                      </span>
                    </div>
                    <Badge variant="emerald">
                      Quality:{" "}
                      {cvMode === "existing"
                        ? latestCv.quality_score
                        : newCvAnalysis.qualityScore}
                      %
                    </Badge>
                  </div>
                  {cvPreviewUrl && (
                    <div className="mt-3">
                      <iframe
                        src={cvPreviewUrl}
                        title="CV PDF Preview"
                        className="h-64 w-full rounded-xl border border-lavender-200 bg-white dark:border-navy-700"
                      />
                      <a
                        href={cvPreviewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
                      >
                        Open PDF in new tab <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: APPLICATION PREVIEW & CONFIRMATION */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-lavender-200 bg-lavender-50 p-5 text-sm dark:border-navy-700 dark:bg-navy-850">
                <div className="flex items-center justify-between border-b border-lavender-200 pb-3 dark:border-navy-700">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-slate-400">
                      Application Preview
                    </p>
                    <h4 className="font-display text-base font-bold text-navy-950 dark:text-white">
                      {company.name} — {INTERNSHIP_TYPES[form.internshipType]?.shortLabel}
                    </h4>
                  </div>
                  <Badge variant="violet">Premium</Badge>
                </div>

                <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <p><strong>Applicant:</strong> {form.applicantName}</p>
                  <p><strong>Email:</strong> {form.applicantEmail}</p>
                  <p><strong>Phone:</strong> {form.applicantPhone}</p>
                  <p>
                    <strong>CV:</strong>{" "}
                    {cvMode === "existing" ? latestCv?.file_name : newCvFile?.name}
                  </p>
                </div>

                <div className="mt-3 rounded-xl bg-white p-3 text-xs leading-relaxed text-slate-600 dark:bg-navy-900 dark:text-slate-300">
                  <p className="mb-1 font-semibold text-navy-950 dark:text-white flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-violet-600" />
                    Cover Letter Preview
                  </p>
                  <p className="whitespace-pre-line">{form.coverLetter}</p>
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-violet-600"
                />
                <span>
                  I confirm that all profile details, cover letter text, and
                  attached PDF CV are accurate and ready for submission to{" "}
                  <strong>{company.name}</strong>.
                </span>
              </label>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between border-t border-lavender-200 pt-4 dark:border-navy-700">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => {
                setError("");
                setStep((s) => Math.max(1, s - 1));
              }}
              className="estage-btn-secondary"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => {
                  if (validateStep()) setStep((s) => s + 1);
                }}
                className="estage-btn-primary"
              >
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="estage-btn-primary"
              >
                <Send className="h-4 w-4" />
                <span>{submitting ? "Submitting..." : "Submit Premium Application"}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
