import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  FileCheck2,
  Send,
  Upload,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { INTERNSHIP_TYPES } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import {
  fetchActiveOffers,
  fetchAllCompanies,
  uploadCvToStorage,
} from "../../services/dataService";
import { analyzeCvFile } from "../../utils/cvAnalyzer";
import { calculateCompanyMatch } from "../../utils/matching";
import { Badge } from "../../components/ui/Primitives";
import SubscriptionModal from "../../components/premium/SubscriptionModal";
import PremiumApplyDetailsModal from "../../components/premium/PremiumApplyDetailsModal";
import PremiumApplyWizardModal from "../../components/premium/PremiumApplyWizardModal";
import Support24x7Drawer from "../../components/premium/Support24x7Drawer";

export default function ApplyPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, studentProfile, latestCv, refreshAccountData } = useAuth();
  const { isPremium } = useSubscription();

  const [companies, setCompanies] = useState([]);
  const [offers, setOffers] = useState([]);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    companyId: searchParams.get("companyId") || "",
    offerId: searchParams.get("offerId") || "",
    internshipType: "pfe",
    coverLetter: "",
    additionalMessage: "",
  });

  const [cvMode, setCvMode] = useState("existing");
  const [cvFile, setCvFile] = useState(null);
  const [cvResult, setCvResult] = useState(null);
  const [checkingCv, setCheckingCv] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // Premium modals
  const [showSub, setShowSub] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  useEffect(() => {
    Promise.all([fetchAllCompanies(), fetchActiveOffers()]).then(
      ([compList, offerList]) => {
        setCompanies(compList);
        setOffers(offerList);
        setForm((prev) => ({
          ...prev,
          companyId: prev.companyId || compList[0]?.id || "",
        }));
      }
    );
  }, []);

  useEffect(() => {
    setCvMode(latestCv?.is_valid_cv ? "existing" : "upload");
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || profile?.full_name || "",
      email: prev.email || profile?.email || user?.email || "",
      phone: prev.phone || profile?.phone || "",
      internshipType: studentProfile?.internship_type || prev.internshipType,
    }));
  }, [profile, studentProfile, latestCv, user]);

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === form.companyId) || null,
    [companies, form.companyId]
  );

  const companyOffers = useMemo(
    () => offers.filter((o) => o.company_id === form.companyId),
    [offers, form.companyId]
  );

  const selectedOffer = useMemo(
    () => companyOffers.find((o) => o.id === form.offerId) || null,
    [companyOffers, form.offerId]
  );

  const matchScore = useMemo(() => {
    if (!selectedCompany) return 0;
    return calculateCompanyMatch(
      studentProfile,
      selectedCompany,
      latestCv,
      companyOffers
    ).score;
  }, [studentProfile, selectedCompany, latestCv, companyOffers]);

  const handleCvFile = async (file) => {
    if (!file) return;
    setError("");
    setCheckingCv(true);
    const res = await analyzeCvFile(file);
    setCheckingCv(false);
    if (!res.ok) {
      setCvFile(null);
      setCvResult(null);
      return setError(res.error);
    }
    setCvFile(file);
    setCvResult(res);
  };

  const handleStandardSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.fullName.trim() || !/^\S+@\S+\.\S+$/.test(form.email)) {
      return setError("Enter a valid full name and email address.");
    }
    if (form.phone.replace(/\D/g, "").length < 8) {
      return setError("Enter a valid phone number.");
    }
    if (!selectedCompany) {
      return setError("Please select a company.");
    }
    if (selectedCompany.id.startsWith("ref-")) {
      return setError(
        "Database companies are not seeded yet. Run supabase/migrations/002_seed_reference_companies.sql in Supabase first."
      );
    }
    if (form.coverLetter.trim().length < 30) {
      return setError("Please write a brief cover letter (at least 30 characters).");
    }
    if (cvMode === "existing" && !latestCv?.file_path) {
      return setError("No verified CV found on your profile. Upload a PDF CV below.");
    }
    if (cvMode === "upload" && (!cvFile || !cvResult?.isValidCv)) {
      return setError("Please upload a valid PDF CV.");
    }
    if (!supabase || !user) {
      return setError("Authentication is required to submit an application.");
    }

    setSubmitting(true);
    try {
      let cvPath = latestCv?.file_path;
      let cvName = latestCv?.file_name;

      if (cvMode === "upload" && cvFile && cvResult) {
        cvPath = await uploadCvToStorage(user.id, cvFile);
        cvName = cvFile.name;
        await supabase.from("cv_analyses").insert({
          student_id: user.id,
          file_name: cvFile.name,
          file_path: cvPath,
          file_size: cvFile.size,
          is_valid_cv: true,
          quality_score: cvResult.qualityScore,
          readability_score: cvResult.readabilityScore,
          extracted_skills: cvResult.extractedSkills,
          detected_sections: cvResult.detectedSections,
          missing_sections: cvResult.missingSections,
          suggestions: cvResult.suggestions,
          extracted_profile: cvResult.extractedProfile,
          raw_text_preview: cvResult.rawTextPreview,
        });
      }

      const { error: insertErr } = await supabase.from("applications").insert({
        student_id: user.id,
        company_id: selectedCompany.id,
        offer_id: selectedOffer?.id || null,
        application_type: "standard",
        applicant_name: form.fullName.trim(),
        applicant_email: form.email.trim(),
        applicant_phone: form.phone.trim(),
        internship_type: form.internshipType,
        cv_path: cvPath,
        cv_name: cvName,
        cover_letter: form.coverLetter.trim(),
        additional_message: form.additionalMessage.trim(),
        match_score: matchScore,
        status: "pending",
      });
      if (insertErr) throw insertErr;

      await supabase.from("notifications").insert({
        user_id: user.id,
        title: `Application submitted to ${selectedCompany.name}`,
        message: "Your Standard Application is now Pending review.",
        type: "application",
        link: "/student/applications",
      });

      await refreshAccountData();
      setSuccess(true);
    } catch (err) {
      setError(err.message || "Failed to submit application.");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="estage-card mx-auto max-w-xl p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-950 dark:text-white">
          Standard Application Sent!
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Your application to <strong>{selectedCompany?.name}</strong> is saved
          with status <Badge variant="amber">Pending</Badge>.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/student/applications")}
            className="estage-btn-primary"
          >
            Track My Applications
          </button>
          <button
            type="button"
            onClick={() => setSuccess(false)}
            className="estage-btn-secondary"
          >
            Apply to Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            Apply for an Internship
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Submit a Standard Application or launch the multi-step Premium Application workflow.
          </p>
        </div>
        <button
          type="button"
          disabled={!selectedCompany}
          onClick={() => {
            if (isPremium) setShowDetails(true);
            else setShowSub(true);
          }}
          className="estage-btn-primary shrink-0"
        >
          <Crown className="h-4 w-4" />
          <span>{isPremium ? "Launch Premium Apply" : "Upgrade to Premium Apply"}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* STANDARD APPLICATION FORM */}
        <form onSubmit={handleStandardSubmit} className="estage-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-lavender-100 pb-3 dark:border-navy-800">
            <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
              Standard Application Form
            </h2>
            <Badge variant="neutral">Standard Tier</Badge>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input
                required
                className="estage-input"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email</label>
              <input
                required
                type="email"
                className="estage-input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Phone Number
              </label>
              <input
                required
                type="tel"
                className="estage-input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Internship Type
              </label>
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
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Selected Company
              </label>
              <select
                className="estage-input"
                value={form.companyId}
                onChange={(e) =>
                  setForm({ ...form, companyId: e.target.value, offerId: "" })
                }
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Internship Offer (Optional)
              </label>
              <select
                className="estage-input"
                value={form.offerId}
                onChange={(e) => setForm({ ...form, offerId: e.target.value })}
              >
                <option value="">General / Spontaneous Application</option>
                {companyOffers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* CV Upload / Reuse */}
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold">CV Upload (PDF)</label>
            <div className="flex flex-wrap gap-2">
              {latestCv?.is_valid_cv && (
                <button
                  type="button"
                  onClick={() => setCvMode("existing")}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    cvMode === "existing"
                      ? "border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-950/40 dark:text-violet-300"
                      : "border-lavender-200 dark:border-navy-700"
                  }`}
                >
                  Use Verified CV: {latestCv.file_name}
                </button>
              )}
              <button
                type="button"
                onClick={() => setCvMode("upload")}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  cvMode === "upload"
                    ? "border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-950/40 dark:text-violet-300"
                    : "border-lavender-200 dark:border-navy-700"
                }`}
              >
                Upload New PDF CV
              </button>
            </div>

            {cvMode === "upload" ? (
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-lavender-300 bg-lavender-50 p-4 text-xs hover:border-violet-500 dark:border-navy-700 dark:bg-navy-850">
                <Upload className="h-5 w-5 text-violet-600" />
                <span>
                  {checkingCv
                    ? "Validating PDF CV..."
                    : cvFile
                    ? `${cvFile.name} (Verified CV)`
                    : "Click to upload your PDF CV (max 5 MB)"}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  className="hidden"
                  onChange={(e) => handleCvFile(e.target.files?.[0])}
                />
              </label>
            ) : (
              latestCv && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <FileCheck2 className="h-4 w-4" />
                  <span>
                    Attached: {latestCv.file_name} (Quality {latestCv.quality_score}%)
                  </span>
                </div>
              )
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Cover Letter</label>
            <textarea
              required
              rows={5}
              placeholder="Explain why you are a strong fit for this company and what you hope to contribute during your internship..."
              className="estage-input"
              value={form.coverLetter}
              onChange={(e) =>
                setForm({ ...form, coverLetter: e.target.value })
              }
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Additional Message (Optional)
            </label>
            <input
              className="estage-input"
              placeholder="Preferred start date, duration, or portfolio link"
              value={form.additionalMessage}
              onChange={(e) =>
                setForm({ ...form, additionalMessage: e.target.value })
              }
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="estage-btn-primary w-full py-3"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? "Submitting..." : "Submit Standard Application"}</span>
          </button>
        </form>

        {/* PREMIUM APPLY CARD */}
        <aside className="space-y-4">
          <div className="estage-card border-violet-300 bg-gradient-to-br from-violet-50 to-white p-6 dark:border-violet-700/60 dark:from-violet-950/35 dark:to-navy-900">
            <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300">
              <Crown className="h-5 w-5" />
              <h3 className="font-display text-lg font-bold">
                E-Stage Premium Apply
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Want full CV PDF preview, application summary confirmation,
              verified HR contact access (when published), and priority support?
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li>• Multi-step guided dossier preview</li>
              <li>• Side-by-side PDF CV verification</li>
              <li>• Verified recruitment email & direct mailto</li>
              <li>• Priority Support with E-Stage team</li>
            </ul>
            <button
              type="button"
              disabled={!selectedCompany}
              onClick={() => {
                if (isPremium) setShowDetails(true);
                else setShowSub(true);
              }}
              className="estage-btn-primary mt-5 w-full"
            >
              <Crown className="h-4 w-4" />
              <span>
                {isPremium ? "Open Premium Apply" : "Unlock Premium Apply"}
              </span>
            </button>
          </div>
        </aside>
      </div>

      <SubscriptionModal
        open={showSub}
        onClose={() => setShowSub(false)}
        onSubscribed={() => setShowDetails(true)}
      />
      <PremiumApplyDetailsModal
        open={showDetails}
        company={selectedCompany}
        onClose={() => setShowDetails(false)}
        onSupport={() => setShowSupport(true)}
        onStartWizard={() => setShowWizard(true)}
      />
      <PremiumApplyWizardModal
        open={showWizard}
        company={selectedCompany}
        offer={selectedOffer}
        matchScore={matchScore}
        onClose={() => setShowWizard(false)}
        onSubmitted={() => {
          setShowWizard(false);
          navigate("/student/applications");
        }}
      />
      <Support24x7Drawer
        open={showSupport}
        onClose={() => setShowSupport(false)}
      />
    </div>
  );
}
