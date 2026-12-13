import { useEffect, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Save,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  COMPANY_SECTORS,
  INTERNSHIP_TYPES,
  MOROCCO_CITIES,
  MOROCCO_REGIONS,
  SKILL_CATALOG,
  STUDY_FIELDS,
} from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { uploadPublicImage } from "../../services/dataService";
import { Badge, CompanyAvatar } from "../../components/ui/Primitives";

export default function CompanyProfilePage() {
  const { user, companyProfile, refreshAccountData } = useAuth();
  const { t } = useLanguage();
  const [form, setForm] = useState({
    name: "",
    logo_url: "",
    industry: "IT & Software Development",
    city: "Casablanca",
    region: "Casablanca-Settat",
    cities: ["Casablanca"],
    address: "",
    description: "",
    website: "",
    careers_url: "",
    official_email: "",
    official_phone: "",
    hr_contact_name: "",
    department: "Human Resources",
    study_fields: [],
    internship_types: ["pfe", "technical"],
    required_skills: [],
  });

  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!companyProfile) return;
    setForm({
      name: companyProfile.name || "",
      logo_url: companyProfile.logo_url || "",
      industry: companyProfile.industry || "Technology & Consulting",
      city: companyProfile.city || "Casablanca",
      region: companyProfile.region || "Casablanca-Settat",
      cities: companyProfile.cities || [companyProfile.city || "Casablanca"],
      address: companyProfile.address || "",
      description: companyProfile.description || "",
      website: companyProfile.website || "",
      careers_url: companyProfile.careers_url || "",
      official_email: companyProfile.official_email || "",
      official_phone: companyProfile.official_phone || "",
      hr_contact_name: companyProfile.hr_contact_name || "",
      department: companyProfile.department || "Human Resources",
      study_fields: companyProfile.study_fields || [],
      internship_types: companyProfile.internship_types || ["pfe"],
      required_skills: companyProfile.required_skills || [],
    });
  }, [companyProfile]);

  const toggleItem = (key, val) => {
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(val)
        ? prev[key].filter((x) => x !== val)
        : [...prev[key], val],
    }));
  };

  const handleLogoUpload = async (file) => {
    if (!file || !user || !companyProfile) return;
    if (!/^image\/(png|jpeg|webp|svg\+xml)$/i.test(file.type)) {
      return setFeedback({
        type: "error",
        text: "Upload a PNG, JPG, WEBP, or SVG logo.",
      });
    }
    setUploadingLogo(true);
    try {
      const url = await uploadPublicImage("logos", user.id, file);
      setForm((f) => ({ ...f, logo_url: url }));
      await supabase
        .from("companies")
        .update({ logo_url: url })
        .eq("id", companyProfile.id);
      await refreshAccountData();
      setFeedback({ type: "success", text: "Company logo updated." });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!supabase || !companyProfile?.id) return;
    setFeedback({ type: "", text: "" });
    setSaving(true);
    try {
      const { error } = await supabase
        .from("companies")
        .update({
          name: form.name.trim(),
          logo_url: form.logo_url,
          industry: form.industry.trim(),
          city: form.city,
          region: form.region,
          cities: form.cities.length ? form.cities : [form.city],
          address: form.address.trim() || null,
          description: form.description.trim(),
          website: form.website.trim(),
          careers_url: form.careers_url.trim() || null,
          official_email: form.official_email.trim() || null,
          official_phone: form.official_phone.trim() || null,
          hr_contact_name: form.hr_contact_name.trim(),
          verification_status:
            companyProfile.verification_status === "verified"
              ? "verified"
              : "pending_verification",
          department: form.department.trim(),
          study_fields: form.study_fields,
          internship_types: form.internship_types,
          required_skills: form.required_skills,
        })
        .eq("id", companyProfile.id);

      if (error) throw error;
      await refreshAccountData();
      setFeedback({
        type: "success",
        text: "Company profile saved successfully.",
      });
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("company.profileTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("company.profileSubtitle")}
          </p>
        </div>
        <button type="submit" disabled={saving} className="estage-btn-primary">
          <Save className="h-4 w-4" />
          <span>{saving ? t("common.saving") : t("company.saveCompanyProfile")}</span>
        </button>
      </div>

      {feedback.text && (
        <div
          className={`flex items-center gap-2 rounded-2xl border p-4 text-xs font-medium ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-200"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="estage-card p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-5">
          <div className="relative">
            <CompanyAvatar company={{ ...companyProfile, ...form }} size="lg" />
            <label className="absolute -bottom-2 -right-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-violet-600 text-white shadow hover:bg-violet-700">
              <Camera className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleLogoUpload(e.target.files?.[0])}
              />
            </label>
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-display text-base font-bold text-navy-950 dark:text-white">
                {form.name || "Your Company"}
              </p>
              {companyProfile?.is_verified ? (
                <Badge variant="emerald">
                  <ShieldCheck className="h-3 w-3" /> Verified Organization
                </Badge>
              ) : (
                <Badge variant="amber">
                  <ShieldAlert className="h-3 w-3" /> Awaiting Admin Verification
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {uploadingLogo ? "Uploading logo..." : "Click camera icon to upload company logo"}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold">Company Name</label>
            <input
              required
              className="estage-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Industry</label>
            <input
              required
              className="estage-input"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Region (Morocco)</label>
            <select
              className="estage-input"
              value={form.region}
              onChange={(e) => setForm({ ...form, region: e.target.value })}
            >
              {MOROCCO_REGIONS.map((r) => (
                <option key={r.code} value={r.en}>
                  {r.en}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Headquarters / Primary City</label>
            <select
              className="estage-input"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
            >
              {MOROCCO_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold">Street Address (Publicly Verifiable)</label>
            <input
              placeholder="e.g. Casanearshore, Boulevard Al Qods, Casablanca"
              className="estage-input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Official Website</label>
            <input
              type="url"
              placeholder="https://www.company.ma"
              className="estage-input"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Careers / Internship Portal URL</label>
            <input
              type="url"
              placeholder="https://www.company.ma/careers"
              className="estage-input"
              value={form.careers_url}
              onChange={(e) => setForm({ ...form, careers_url: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Official Phone (Optional)</label>
            <input
              placeholder="+212 5 ..."
              className="estage-input"
              value={form.official_phone}
              onChange={(e) => setForm({ ...form, official_phone: e.target.value })}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              Recruitment Email{" "}
              {companyProfile?.official_email_verified ? (
                <span className="text-emerald-600">(Verified)</span>
              ) : (
                <span className="text-amber-600">(Unverified until admin review)</span>
              )}
            </label>
            <input
              type="email"
              placeholder="careers@company.ma"
              className="estage-input"
              value={form.official_email}
              onChange={(e) =>
                setForm({ ...form, official_email: e.target.value })
              }
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">HR Contact Name</label>
            <input
              className="estage-input"
              value={form.hr_contact_name}
              onChange={(e) =>
                setForm({ ...form, hr_contact_name: e.target.value })
              }
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold">Company Description</label>
          <textarea
            rows={4}
            className="estage-input"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold">
            Internship Types Offered
          </label>
          <div className="flex flex-wrap gap-2">
            {Object.values(INTERNSHIP_TYPES).map((t) => {
              const on = form.internship_types.includes(t.key);
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => toggleItem("internship_types", t.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    on
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-lavender-200 dark:border-navy-700"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold">
            Target Study Fields
          </label>
          <div className="flex flex-wrap gap-2">
            {STUDY_FIELDS.map((f) => {
              const on = form.study_fields.includes(f);
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => toggleItem("study_fields", f)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    on
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-lavender-200 dark:border-navy-700"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-xs font-semibold">
            Desired Skills
          </label>
          <div className="flex flex-wrap gap-2">
            {SKILL_CATALOG.map((s) => {
              const on = form.required_skills.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleItem("required_skills", s)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    on
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-lavender-200 dark:border-navy-700"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </form>
  );
}
