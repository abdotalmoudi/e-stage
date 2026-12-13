import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Clock,
  Crown,
  ExternalLink,
  FileText,
  History,
  Info,
  LayoutGrid,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  APPLICATION_STATUS_META,
  ATS_TRACKING_STATUSES,
  COMPANY_SECTORS,
  INTERNSHIP_TYPES,
  MOROCCO_CITIES,
} from "../../data/constants";
import {
  createTrackedApplication,
  deleteTrackedApplication,
  fetchAllCompanies,
  fetchApplicationHistory,
  fetchStudentApplications,
  updateTrackedApplication,
} from "../../services/dataService";
import {
  Badge,
  CompanyAvatar,
  EmptyState,
  Modal,
  SkeletonCard,
  StatCard,
} from "../../components/ui/Primitives";

export default function ApplicationsPage() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState([]);
  const [companies, setCompanies] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("");
  const [sectorFilter, setSectorFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [viewMode, setViewMode] = useState("cards"); // cards | timeline

  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [editNotes, setEditNotes] = useState("");
  const [editTrackingStatus, setEditTrackingStatus] = useState("application_sent");
  const [editInterviewDate, setEditInterviewDate] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  const [showAddExternal, setShowAddExternal] = useState(false);
  const [externalForm, setExternalForm] = useState({
    companyId: "",
    externalCompanyName: "",
    externalCompanyUrl: "",
    externalCity: "Casablanca",
    externalSector: COMPANY_SECTORS[0].en,
    trackingStatus: "application_sent",
    appliedAt: new Date().toISOString().slice(0, 10),
    interviewDate: "",
    personalNotes: "",
  });
  const [extError, setExtError] = useState("");
  const [creatingExt, setCreatingExt] = useState(false);

  const loadData = async () => {
    if (!user?.id) return;
    setLoading(true);
    const [appRows, compRows] = await Promise.all([
      fetchStudentApplications(user.id),
      fetchAllCompanies(),
    ]);
    setApps(appRows);
    setCompanies(compRows);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [user?.id]);

  const activeApps = useMemo(
    () => apps.filter((a) => (showArchived ? a.is_archived : !a.is_archived)),
    [apps, showArchived]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeApps.filter((a) => {
      const name = a.company?.name || a.external_company_name || "";
      const city = a.company?.city || a.external_city || "";
      const sector = a.company?.industry || a.external_sector || "";
      const st = a.tracking_status || "application_sent";

      if (q && !`${name} ${city} ${sector} ${a.personal_notes || ""}`.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (cityFilter && city !== cityFilter) return false;
      if (sectorFilter && !sector.toLowerCase().includes(sectorFilter.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [activeApps, search, statusFilter, cityFilter, sectorFilter]);

  const kpis = useMemo(() => {
    const nonArchived = apps.filter((a) => !a.is_archived);
    return {
      total: nonArchived.length,
      sent: nonArchived.filter((a) => (a.tracking_status || "application_sent") === "application_sent").length,
      interviews: nonArchived.filter((a) => a.tracking_status === "interview").length,
      accepted: nonArchived.filter((a) => a.tracking_status === "accepted").length,
    };
  }, [apps]);

  const openDetail = async (app) => {
    setSelected(app);
    setEditNotes(app.personal_notes || "");
    setEditTrackingStatus(app.tracking_status || "application_sent");
    setEditInterviewDate(app.interview_date ? app.interview_date.slice(0, 16) : "");
    const hist = await fetchApplicationHistory(app.id);
    setHistory(hist);
  };

  const handleSaveDetail = async () => {
    if (!selected) return;
    setSavingEdit(true);
    const patch = {
      tracking_status: editTrackingStatus,
      personal_notes: editNotes,
      interview_date: editInterviewDate ? new Date(editInterviewDate).toISOString() : null,
    };
    const { data, error } = await updateTrackedApplication(selected.id, patch);
    setSavingEdit(false);
    if (!error && data) {
      setApps((prev) => prev.map((a) => (a.id === selected.id ? { ...a, ...data } : a)));
      setSelected((s) => (s ? { ...s, ...data } : null));
      const hist = await fetchApplicationHistory(selected.id);
      setHistory(hist);
    }
  };

  const handleToggleArchive = async (app) => {
    const { data, error } = await updateTrackedApplication(app.id, {
      is_archived: !app.is_archived,
    });
    if (!error && data) {
      setApps((prev) => prev.map((a) => (a.id === app.id ? { ...a, ...data } : a)));
      if (selected?.id === app.id) setSelected(null);
    }
  };

  const handleDelete = async (app) => {
    const { error } = await deleteTrackedApplication(app.id);
    if (!error) {
      setApps((prev) => prev.filter((a) => a.id !== app.id));
      if (selected?.id === app.id) setSelected(null);
    }
  };

  const handleCreateExternal = async (e) => {
    e.preventDefault();
    setExtError("");
    const linkedComp = companies.find((c) => c.id === externalForm.companyId && !c.id.startsWith("ref-"));
    const companyName = linkedComp?.name || externalForm.externalCompanyName.trim();
    if (!companyName) {
      return setExtError("Select a company or enter the external company name.");
    }

    setCreatingExt(true);
    const { data, error } = await createTrackedApplication({
      student_id: user.id,
      company_id: linkedComp?.id || null,
      is_external: true,
      external_company_name: companyName,
      external_company_url: externalForm.externalCompanyUrl.trim() || linkedComp?.website || "",
      external_city: externalForm.externalCity,
      external_sector: externalForm.externalSector,
      applicant_name: profile?.full_name || "",
      applicant_email: profile?.email || user?.email || "",
      tracking_status: externalForm.trackingStatus,
      applied_at: externalForm.appliedAt || null,
      interview_date: externalForm.interviewDate
        ? new Date(externalForm.interviewDate).toISOString()
        : null,
      personal_notes: externalForm.personalNotes.trim(),
      source_channel: "external_portal",
    });
    setCreatingExt(false);

    if (error) {
      return setExtError(error.message);
    }
    if (data) {
      await loadData();
      setShowAddExternal(false);
      setExternalForm({
        companyId: "",
        externalCompanyName: "",
        externalCompanyUrl: "",
        externalCity: "Casablanca",
        externalSector: COMPANY_SECTORS[0].en,
        trackingStatus: "application_sent",
        appliedAt: new Date().toISOString().slice(0, 10),
        interviewDate: "",
        personalNotes: "",
      });
    }
  };

  const getStatusMeta = (key) =>
    ATS_TRACKING_STATUSES.find((s) => s.key === key) || ATS_TRACKING_STATUSES[2];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("ats.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("ats.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowAddExternal(true)}
            className="estage-btn-secondary"
          >
            <Plus className="h-4 w-4" />
            <span>{t("ats.logExternal")}</span>
          </button>
          <Link to="/student/apply" className="estage-btn-primary">
            <Send className="h-4 w-4" />
            <span>In-Platform Apply</span>
          </Link>
        </div>
      </div>

      {/* Honest Tracking Notice */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900 dark:border-blue-800/40 dark:bg-blue-950/25 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <span>{t("ats.exportNotice")}</span>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={FileText} label="Active Tracked" value={kpis.total} accent="violet" />
        <StatCard icon={Send} label="Application Sent" value={kpis.sent} accent="blue" />
        <StatCard icon={Calendar} label="Interviews" value={kpis.interviews} accent="amber" />
        <StatCard icon={Crown} label="Accepted" value={kpis.accepted} accent="emerald" />
      </div>

      {/* Pipeline Progress Bar */}
      <div className="estage-card p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
          {ATS_TRACKING_STATUSES.map((st) => {
            const count = apps.filter(
              (a) => !a.is_archived && (a.tracking_status || "application_sent") === st.key
            ).length;
            return (
              <button
                key={st.key}
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === st.key ? "all" : st.key))
                }
                className={`rounded-xl border p-2.5 text-left transition ${
                  statusFilter === st.key
                    ? "border-violet-600 bg-violet-50 dark:border-violet-400 dark:bg-violet-950/35"
                    : "border-lavender-200 hover:border-violet-300 dark:border-navy-700"
                }`}
              >
                <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {st.label}
                </p>
                <p className="mt-1 font-display text-lg font-extrabold text-navy-950 dark:text-white">
                  {count}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filters & View Switcher */}
      <div className="estage-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`${t("common.search")}...`}
              className="estage-input w-56 ps-9"
            />
          </div>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="estage-input !w-auto"
          >
            <option value="">{t("directory.allCities")}</option>
            {MOROCCO_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="estage-input !w-auto"
          >
            <option value="">{t("directory.allSectors")}</option>
            {COMPANY_SECTORS.map((s) => (
              <option key={s.slug} value={s.en}>
                {s.en}
              </option>
            ))}
          </select>

          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-lavender-300 text-violet-600"
            />
            {t("ats.showArchived")}
          </label>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-lavender-200 p-1 dark:border-navy-700">
          <button
            type="button"
            onClick={() => setViewMode("cards")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === "cards"
                ? "bg-violet-600 text-white"
                : "text-slate-500 hover:text-navy-950 dark:text-slate-300"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {t("ats.pipelineView")}
          </button>
          <button
            type="button"
            onClick={() => setViewMode("timeline")}
            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold ${
              viewMode === "timeline"
                ? "bg-violet-600 text-white"
                : "text-slate-500 hover:text-navy-950 dark:text-slate-300"
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            {t("ats.timelineView")}
          </button>
        </div>
      </div>

      {/* Applications List / Timeline */}
      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No tracked applications match your filters"
          description="Log an external application submitted on a company portal, or apply through E-STAGE to begin tracking your pipeline."
          action={
            <button
              type="button"
              onClick={() => setShowAddExternal(true)}
              className="estage-btn-primary"
            >
              <Plus className="h-4 w-4" />
              {t("ats.logExternal")}
            </button>
          }
        />
      ) : viewMode === "timeline" ? (
        <div className="estage-card p-6">
          <div className="space-y-4 border-s-2 border-violet-200 ps-5 dark:border-navy-700">
            {filtered.map((app) => {
              const name = app.company?.name || app.external_company_name || "Company";
              const meta = getStatusMeta(app.tracking_status || "application_sent");
              return (
                <div key={app.id} className="relative rounded-2xl border border-lavender-200 p-4 dark:border-navy-700">
                  <span className="absolute -start-[27px] top-5 h-3 w-3 rounded-full border-2 border-white bg-violet-600" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-bold text-navy-950 dark:text-white">
                        {name}
                      </span>
                      <Badge variant={meta.color}>{meta.label}</Badge>
                      {app.is_external && <Badge variant="neutral">External</Badge>}
                    </div>
                    <span className="text-xs text-slate-400">
                      {app.applied_at || new Date(app.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {app.interview_date && (
                    <p className="mt-1.5 text-xs font-medium text-amber-600">
                      Interview: {new Date(app.interview_date).toLocaleString()}
                    </p>
                  )}
                  {app.personal_notes && (
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                      {app.personal_notes}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => openDetail(app)}
                    className="mt-2 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    Inspect & Update →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const companyDisplay = app.company || {
              name: app.external_company_name || "External Company",
              city: app.external_city,
              industry: app.external_sector,
            };
            const stMeta = getStatusMeta(app.tracking_status || "application_sent");
            const recMeta = APPLICATION_STATUS_META[app.status];

            return (
              <div
                key={app.id}
                className="estage-card-hover flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <CompanyAvatar company={companyDisplay} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
                        {companyDisplay.name}
                      </h2>
                      <Badge variant={stMeta.color}>{stMeta.label}</Badge>
                      {!app.is_external && recMeta && (
                        <Badge variant={recMeta.color}>Recruiter: {recMeta.label}</Badge>
                      )}
                      {app.is_external && <Badge variant="neutral">External Log</Badge>}
                      {app.application_type === "premium" && (
                        <Badge variant="violet">
                          <Crown className="h-3 w-3" />
                          Premium
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {companyDisplay.city || "Morocco"} · {companyDisplay.industry || "Professional"} ·{" "}
                      Applied {app.applied_at || new Date(app.created_at).toLocaleDateString()}
                    </p>
                    {app.interview_date && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                        <Calendar className="h-3.5 w-3.5" />
                        Interview: {new Date(app.interview_date).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openDetail(app)}
                    className="estage-btn-secondary !px-3.5 !py-2 text-xs"
                  >
                    Manage / History
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArchive(app)}
                    title={app.is_archived ? t("common.unarchive") : t("common.archive")}
                    className="estage-btn-ghost !px-2.5 !py-2 text-xs"
                  >
                    {app.is_archived ? (
                      <ArchiveRestore className="h-4 w-4" />
                    ) : (
                      <Archive className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail & Edit Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.company?.name || selected?.external_company_name || "Application Record"}
        subtitle={
          selected
            ? `Created ${new Date(selected.created_at).toLocaleDateString()}`
            : ""
        }
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold">Tracking Stage</label>
                <select
                  value={editTrackingStatus}
                  onChange={(e) => setEditTrackingStatus(e.target.value)}
                  className="estage-input"
                >
                  {ATS_TRACKING_STATUSES.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-semibold">{t("ats.interviewDate")}</label>
                <input
                  type="datetime-local"
                  value={editInterviewDate}
                  onChange={(e) => setEditInterviewDate(e.target.value)}
                  className="estage-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-semibold">{t("ats.personalNotes")}</label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Recruiter name, interview topics, follow-up reminders..."
                className="estage-input"
              />
            </div>

            {(selected.external_company_url || selected.company?.website) && (
              <a
                href={selected.external_company_url || selected.company?.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
              >
                Open Company / Portal Link <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            <div className="flex flex-wrap justify-between gap-2 border-t border-lavender-100 pt-3 dark:border-navy-800">
              <div className="flex gap-2">
                {(selected.is_external || selected.tracking_status === "interested") && (
                  <button
                    type="button"
                    onClick={() => handleDelete(selected)}
                    className="estage-btn-ghost text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    {t("common.delete")}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleSaveDetail}
                disabled={savingEdit}
                className="estage-btn-primary"
              >
                {savingEdit ? t("common.saving") : t("common.save")}
              </button>
            </div>

            {/* History Log */}
            <div className="border-t border-lavender-100 pt-3 dark:border-navy-800">
              <p className="mb-2 flex items-center gap-1.5 font-bold text-navy-950 dark:text-white">
                <History className="h-4 w-4 text-violet-600" />
                {t("ats.statusHistory")}
              </p>
              {history.length === 0 ? (
                <p className="text-slate-400">No history events recorded yet.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-lg bg-lavender-50 px-3 py-2 dark:bg-navy-850"
                    >
                      <span>
                        {h.previous_status ? `${h.previous_status} → ` : ""}
                        <strong>{h.new_status}</strong>
                        {h.note ? ` · ${h.note}` : ""}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(h.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Log External Application Modal */}
      <Modal
        open={showAddExternal}
        onClose={() => setShowAddExternal(false)}
        title={t("ats.logExternal")}
        subtitle="Bookmark a company or log an external application submitted on a company website or via email."
      >
        <form onSubmit={handleCreateExternal} className="space-y-4 text-xs">
          {extError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-rose-700">
              {extError}
            </div>
          )}

          <div>
            <label className="mb-1 block font-semibold">Link Directory Company (Optional)</label>
            <select
              value={externalForm.companyId}
              onChange={(e) => {
                const c = companies.find((x) => x.id === e.target.value);
                setExternalForm((f) => ({
                  ...f,
                  companyId: e.target.value,
                  externalCompanyName: c ? c.name : f.externalCompanyName,
                  externalCompanyUrl: c?.website || f.externalCompanyUrl,
                  externalCity: c?.city || f.externalCity,
                  externalSector: c?.industry || f.externalSector,
                }));
              }}
              className="estage-input"
            >
              <option value="">-- Enter External Company Manually --</option>
              {companies
                .filter((c) => !c.id.startsWith("ref-"))
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">{t("ats.companyName")} *</label>
              <input
                value={externalForm.externalCompanyName}
                onChange={(e) =>
                  setExternalForm((f) => ({ ...f, externalCompanyName: e.target.value }))
                }
                placeholder="e.g. Capgemini Morocco"
                className="estage-input"
                required
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">{t("ats.companyUrl")}</label>
              <input
                type="url"
                value={externalForm.externalCompanyUrl}
                onChange={(e) =>
                  setExternalForm((f) => ({ ...f, externalCompanyUrl: e.target.value }))
                }
                placeholder="https://..."
                className="estage-input"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold">{t("common.city")}</label>
              <select
                value={externalForm.externalCity}
                onChange={(e) =>
                  setExternalForm((f) => ({ ...f, externalCity: e.target.value }))
                }
                className="estage-input"
              >
                {MOROCCO_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Status</label>
              <select
                value={externalForm.trackingStatus}
                onChange={(e) =>
                  setExternalForm((f) => ({ ...f, trackingStatus: e.target.value }))
                }
                className="estage-input"
              >
                {ATS_TRACKING_STATUSES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">{t("ats.appliedDate")}</label>
              <input
                type="date"
                value={externalForm.appliedAt}
                onChange={(e) =>
                  setExternalForm((f) => ({ ...f, appliedAt: e.target.value }))
                }
                className="estage-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">{t("ats.personalNotes")}</label>
            <textarea
              rows={3}
              value={externalForm.personalNotes}
              onChange={(e) =>
                setExternalForm((f) => ({ ...f, personalNotes: e.target.value }))
              }
              placeholder="Role applied for, recruiter contact, notes..."
              className="estage-input"
            />
          </div>

          <button type="submit" disabled={creatingExt} className="estage-btn-primary w-full">
            {creatingExt ? t("common.saving") : "Save to Application Tracker"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
