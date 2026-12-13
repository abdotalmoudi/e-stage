import { useEffect, useMemo, useState } from "react";
import {
  Crown,
  ExternalLink,
  FileText,
  Mail,
  Phone,
  Search,
  Star,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { APPLICATION_STATUS_META, INTERNSHIP_TYPES } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { getCvSignedUrl } from "../../services/dataService";
import { Badge, EmptyState, Modal } from "../../components/ui/Primitives";

export default function CompanyApplicationsPage() {
  const { companyProfile } = useAuth();
  const { t } = useLanguage();
  const [applications, setApplications] = useState([]);
  const [studentProfilesMap, setStudentProfilesMap] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [onlyShortlisted, setOnlyShortlisted] = useState(false);

  const [selected, setSelected] = useState(null);
  const [cvUrl, setCvUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [updating, setUpdating] = useState(false);

  const loadApplications = async () => {
    if (!supabase || !companyProfile?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: apps } = await supabase
      .from("applications")
      .select("*, offer:internship_offers(title)")
      .eq("company_id", companyProfile.id)
      .order("created_at", { ascending: false });

    const list = apps || [];
    setApplications(list);

    const studentIds = Array.from(new Set(list.map((a) => a.student_id)));
    if (studentIds.length > 0) {
      const { data: spRows } = await supabase
        .from("student_profiles")
        .select("*")
        .in("id", studentIds);
      const map = {};
      (spRows || []).forEach((r) => {
        map[r.id] = r;
      });
      setStudentProfilesMap(map);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadApplications();
  }, [companyProfile?.id]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sk = skillFilter.trim().toLowerCase();
    return applications.filter((a) => {
      const sp = studentProfilesMap[a.student_id];
      const skills = sp?.skills || [];
      if (
        q &&
        !`${a.applicant_name} ${a.applicant_email} ${sp?.university || ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (sk && !skills.some((s) => s.toLowerCase().includes(sk))) {
        return false;
      }
      if (statusFilter !== "all" && a.status !== statusFilter) {
        return false;
      }
      if (onlyShortlisted && !a.is_shortlisted) {
        return false;
      }
      return true;
    });
  }, [applications, studentProfilesMap, search, skillFilter, statusFilter, onlyShortlisted]);

  const openCandidate = async (app) => {
    setSelected(app);
    setNotes(app.recruiter_notes || "");
    setCvUrl("");
    if (app.cv_path) {
      try {
        const url = await getCvSignedUrl(app.cv_path);
        setCvUrl(url || "");
      } catch {
        setCvUrl("");
      }
    }
  };

  const toggleShortlist = async (app) => {
    if (!supabase) return;
    const next = !app.is_shortlisted;
    await supabase
      .from("applications")
      .update({ is_shortlisted: next })
      .eq("id", app.id);
    setApplications((prev) =>
      prev.map((item) =>
        item.id === app.id ? { ...item, is_shortlisted: next } : item
      )
    );
    if (selected?.id === app.id) {
      setSelected((s) => ({ ...s, is_shortlisted: next }));
    }
  };

  const updateStatus = async (app, newStatus) => {
    if (!supabase) return;
    setUpdating(true);
    const { error } = await supabase
      .from("applications")
      .update({ status: newStatus, recruiter_notes: notes.trim() })
      .eq("id", app.id);

    if (!error) {
      await supabase.from("notifications").insert({
        user_id: app.student_id,
        title: `Application update from ${companyProfile?.name}`,
        message: `Your application status is now ${
          APPLICATION_STATUS_META[newStatus]?.label || newStatus
        }.`,
        type: "application_status",
        link: "/student/applications",
      });
      setApplications((prev) =>
        prev.map((item) =>
          item.id === app.id
            ? { ...item, status: newStatus, recruiter_notes: notes.trim() }
            : item
        )
      );
      setSelected((s) =>
        s ? { ...s, status: newStatus, recruiter_notes: notes.trim() } : null
      );
    }
    setUpdating(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
          {t("company.appsTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t("company.appsSubtitle")}
        </p>
      </div>

      {/* Filters */}
      <div className="estage-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            placeholder="Search candidate or university..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="estage-input pl-9"
          />
        </div>
        <input
          placeholder="Filter by skill (e.g. React, Python)"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          className="estage-input"
        />
        <select
          className="estage-input"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Statuses</option>
          {Object.entries(APPLICATION_STATUS_META).map(([k, m]) => (
            <option key={k} value={k}>
              {m.label}
            </option>
          ))}
        </select>
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-lavender-200 px-3.5 py-2 text-xs font-semibold dark:border-navy-700">
          <input
            type="checkbox"
            checked={onlyShortlisted}
            onChange={(e) => setOnlyShortlisted(e.target.checked)}
            className="h-4 w-4 rounded accent-violet-600"
          />
          <span>Shortlisted Only</span>
        </label>
      </div>

      {!loading && filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No candidate applications match your filters"
          description="Only applications belonging to your organization appear here."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const sp = studentProfilesMap[app.student_id];
            const meta =
              APPLICATION_STATUS_META[app.status] ||
              APPLICATION_STATUS_META.pending;
            return (
              <div
                key={app.id}
                className="estage-card-hover flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
                      {app.applicant_name}
                    </h2>
                    <Badge variant={meta.color}>{meta.label}</Badge>
                    {app.application_type === "premium" && (
                      <Badge variant="violet">
                        <Crown className="h-3 w-3" /> Premium
                      </Badge>
                    )}
                    {app.is_shortlisted && (
                      <Badge variant="amber">Shortlisted</Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {sp?.university || "Moroccan University"} ·{" "}
                    {sp?.study_field || "Student"} ·{" "}
                    {INTERNSHIP_TYPES[app.internship_type]?.shortLabel}
                    {app.offer?.title ? ` · ${app.offer.title}` : ""}
                  </p>
                  {sp?.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {sp.skills.slice(0, 6).map((s) => (
                        <Badge key={s} variant="neutral">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleShortlist(app)}
                    className={`rounded-xl border p-2 transition ${
                      app.is_shortlisted
                        ? "border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-700 dark:bg-amber-950/30"
                        : "border-lavender-200 text-slate-400 hover:text-amber-500 dark:border-navy-700"
                    }`}
                    title="Shortlist candidate"
                  >
                    <Star
                      className={`h-4 w-4 ${
                        app.is_shortlisted ? "fill-current" : ""
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => openCandidate(app)}
                    className="estage-btn-primary !px-4 !py-2 text-xs"
                  >
                    Review Candidate & CV
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Review Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        maxWidth="max-w-3xl"
        title={selected?.applicant_name || "Candidate Review"}
        subtitle={
          selected
            ? `${selected.applicant_email} · ${selected.applicant_phone}`
            : ""
        }
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <a
                  href={`mailto:${selected.applicant_email}?subject=${encodeURIComponent(
                    `Internship Application - ${companyProfile?.name}`
                  )}`}
                  className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                >
                  <Mail className="h-3.5 w-3.5" /> Email Candidate
                </a>
                <a
                  href={`tel:${selected.applicant_phone}`}
                  className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                >
                  <Phone className="h-3.5 w-3.5" /> Call
                </a>
              </div>
              <button
                type="button"
                onClick={() => toggleShortlist(selected)}
                className="estage-btn-secondary !px-3 !py-1.5 text-xs"
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    selected.is_shortlisted ? "fill-amber-400 text-amber-500" : ""
                  }`}
                />
                <span>
                  {selected.is_shortlisted ? "Shortlisted" : "Add to Shortlist"}
                </span>
              </button>
            </div>

            <div className="rounded-xl bg-lavender-50 p-4 dark:bg-navy-850">
              <p className="font-bold text-navy-950 dark:text-white">
                Cover Letter
              </p>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-slate-600 dark:text-slate-300">
                {selected.cover_letter}
              </p>
            </div>

            <div>
              <p className="mb-1.5 font-bold text-navy-950 dark:text-white">
                Candidate CV ({selected.cv_name})
              </p>
              {cvUrl ? (
                <div className="space-y-2">
                  <iframe
                    src={cvUrl}
                    title="Student CV"
                    className="h-64 w-full rounded-xl border border-lavender-200 bg-white dark:border-navy-700"
                  />
                  <a
                    href={cvUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    Open / Download CV PDF <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                <p className="text-slate-500">
                  CV file preview unavailable or signed URL loading...
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 block font-bold">
                Recruiter Note (visible to student)
              </label>
              <textarea
                rows={2}
                className="estage-input"
                placeholder="Optional interview scheduling or feedback note..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-lavender-200 pt-3 dark:border-navy-700">
              <span className="font-semibold">Update Application Status:</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(APPLICATION_STATUS_META).map(([k, m]) => (
                  <button
                    key={k}
                    type="button"
                    disabled={updating}
                    onClick={() => updateStatus(selected, k)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      selected.status === k
                        ? "bg-violet-600 text-white"
                        : "border border-lavender-200 hover:border-violet-400 dark:border-navy-700"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
