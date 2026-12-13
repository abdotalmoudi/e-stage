import { useEffect, useState } from "react";
import { Briefcase, Edit3, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  EDUCATION_LEVELS,
  INTERNSHIP_TYPES,
  MOROCCO_CITIES,
  SKILL_CATALOG,
  STUDY_FIELDS,
} from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { Badge, EmptyState, Modal } from "../../components/ui/Primitives";

const EMPTY_FORM = {
  title: "",
  description: "",
  internship_type: "pfe",
  study_field: STUDY_FIELDS[0],
  city: MOROCCO_CITIES[0],
  duration_months: 6,
  education_level: "Bac+5",
  required_skills: [],
  is_paid: false,
  status: "active",
};

export default function CompanyOffersPage() {
  const { companyProfile } = useAuth();
  const { t } = useLanguage();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadOffers = async () => {
    if (!supabase || !companyProfile?.id) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("internship_offers")
      .select("*")
      .eq("company_id", companyProfile.id)
      .order("created_at", { ascending: false });
    setOffers(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadOffers();
  }, [companyProfile?.id]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      city: companyProfile?.city || MOROCCO_CITIES[0],
    });
    setModalOpen(true);
  };

  const openEdit = (offer) => {
    setEditingId(offer.id);
    setForm({
      title: offer.title,
      description: offer.description,
      internship_type: offer.internship_type,
      study_field: offer.study_field,
      city: offer.city,
      duration_months: offer.duration_months,
      education_level: offer.education_level,
      required_skills: offer.required_skills || [],
      is_paid: Boolean(offer.is_paid),
      status: offer.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!supabase || !companyProfile?.id) return;
    setSaving(true);
    const payload = {
      ...form,
      company_id: companyProfile.id,
      duration_months: Number(form.duration_months),
    };
    if (editingId) {
      await supabase
        .from("internship_offers")
        .update(payload)
        .eq("id", editingId);
    } else {
      await supabase.from("internship_offers").insert(payload);
    }
    setSaving(false);
    setModalOpen(false);
    loadOffers();
  };

  const handleDelete = async (id) => {
    if (!supabase) return;
    await supabase.from("internship_offers").delete().eq("id", id);
    loadOffers();
  };

  const toggleSkill = (skill) => {
    setForm((prev) => ({
      ...prev,
      required_skills: prev.required_skills.includes(skill)
        ? prev.required_skills.filter((s) => s !== skill)
        : [...prev.required_skills, skill],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("company.offersTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("company.offersSubtitle")}
          </p>
        </div>
        <button type="button" onClick={openCreate} className="estage-btn-primary">
          <Plus className="h-4 w-4" />
          <span>{t("company.createOffer")}</span>
        </button>
      </div>

      {!loading && offers.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No internship offers yet"
          description="Publish your first PFE, Technical, Summer, or Observation internship offer to appear in student recommendations."
          action={
            <button type="button" onClick={openCreate} className="estage-btn-primary">
              <Plus className="h-4 w-4" /> Create First Offer
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {offers.map((offer) => (
            <div key={offer.id} className="estage-card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
                    {offer.title}
                  </h2>
                  <Badge
                    variant={
                      offer.status === "active"
                        ? "emerald"
                        : offer.status === "paused"
                        ? "amber"
                        : "rose"
                    }
                  >
                    {offer.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {INTERNSHIP_TYPES[offer.internship_type]?.label} · {offer.study_field} ·{" "}
                  {offer.city} · {offer.duration_months} months
                </p>
                <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {offer.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(offer.required_skills || []).map((s) => (
                    <Badge key={s} variant="violet">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-lavender-100 pt-3 dark:border-navy-800">
                <button
                  type="button"
                  onClick={() => openEdit(offer)}
                  className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(offer.id)}
                  className="estage-btn-ghost text-xs text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Internship Offer" : "Create Internship Offer"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Offer Title</label>
            <input
              required
              placeholder="e.g. PFE Full-Stack React / Node.js Developer"
              className="estage-input"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Internship Type</label>
              <select
                className="estage-input"
                value={form.internship_type}
                onChange={(e) =>
                  setForm({ ...form, internship_type: e.target.value })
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
              <label className="mb-1 block text-xs font-semibold">Study Field</label>
              <select
                className="estage-input"
                value={form.study_field}
                onChange={(e) =>
                  setForm({ ...form, study_field: e.target.value })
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
              <label className="mb-1 block text-xs font-semibold">City</label>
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
            <div>
              <label className="mb-1 block text-xs font-semibold">Education Level</label>
              <select
                className="estage-input"
                value={form.education_level}
                onChange={(e) =>
                  setForm({ ...form, education_level: e.target.value })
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
              <label className="mb-1 block text-xs font-semibold">Duration (Months)</label>
              <input
                type="number"
                min={1}
                max={12}
                className="estage-input"
                value={form.duration_months}
                onChange={(e) =>
                  setForm({ ...form, duration_months: e.target.value })
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Status</label>
              <select
                className="estage-input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Description</label>
            <textarea
              required
              rows={3}
              className="estage-input"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Required Skills
            </label>
            <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
              {SKILL_CATALOG.map((s) => {
                const on = form.required_skills.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => toggleSkill(s)}
                    className={`rounded-full border px-2.5 py-0.5 text-xs ${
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

          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.is_paid}
              onChange={(e) => setForm({ ...form, is_paid: e.target.checked })}
              className="h-4 w-4 rounded accent-violet-600"
            />
            <span>Paid internship / stipend provided</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="estage-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="estage-btn-primary">
              {saving ? "Saving..." : "Save Offer"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
