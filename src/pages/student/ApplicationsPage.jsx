import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Crown, ExternalLink, FileText, Send } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { APPLICATION_STATUS_META, INTERNSHIP_TYPES } from "../../data/constants";
import { fetchStudentApplications } from "../../services/dataService";
import {
  Badge,
  CompanyAvatar,
  EmptyState,
  Modal,
  SkeletonCard,
} from "../../components/ui/Primitives";

export default function ApplicationsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let active = true;
    fetchStudentApplications(user?.id).then((data) => {
      if (!active) return;
      setApps(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return apps;
    return apps.filter((a) => a.status === statusFilter);
  }, [apps, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            My Applications
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Track Standard and Premium applications across Pending, Under Review,
            Accepted, and Rejected statuses.
          </p>
        </div>
        <Link to="/student/apply" className="estage-btn-primary">
          <Send className="h-4 w-4" />
          <span>New Application</span>
        </Link>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: `All (${apps.length})` },
          ...Object.entries(APPLICATION_STATUS_META).map(([k, m]) => ({
            key: k,
            label: `${m.label} (${apps.filter((a) => a.status === k).length})`,
          })),
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              statusFilter === tab.key
                ? "bg-violet-600 text-white shadow-sm"
                : "border border-lavender-200 bg-white text-slate-600 hover:border-violet-300 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No applications in this status"
          description="Explore matched Moroccan companies and submit a Standard or Premium application to start tracking."
          action={
            <Link to="/student/matches" className="estage-btn-primary">
              Browse Smart Matches
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((app) => {
            const meta =
              APPLICATION_STATUS_META[app.status] ||
              APPLICATION_STATUS_META.pending;
            return (
              <div
                key={app.id}
                className="estage-card-hover flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <CompanyAvatar company={app.company} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
                        {app.company?.name || "Company"}
                      </h2>
                      <Badge variant={meta.color}>{meta.label}</Badge>
                      {app.application_type === "premium" && (
                        <Badge variant="violet">
                          <Crown className="h-3 w-3" />
                          Premium
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {app.offer?.title ? `${app.offer.title} · ` : ""}
                      {INTERNSHIP_TYPES[app.internship_type]?.label} · Applied{" "}
                      {new Date(app.created_at).toLocaleDateString()}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      CV: {app.cv_name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(app)}
                    className="estage-btn-secondary !px-3.5 !py-2 text-xs"
                  >
                    View Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.company?.name || "Application Details"}
        subtitle={
          selected
            ? `Submitted on ${new Date(selected.created_at).toLocaleString()}`
            : ""
        }
      >
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  APPLICATION_STATUS_META[selected.status]?.color || "amber"
                }
              >
                {APPLICATION_STATUS_META[selected.status]?.label}
              </Badge>
              <Badge variant="violet">
                {selected.application_type === "premium"
                  ? "Premium Application"
                  : "Standard Application"}
              </Badge>
              {selected.match_score > 0 && (
                <Badge variant="blue">Match {selected.match_score}%</Badge>
              )}
            </div>

            <div className="rounded-xl bg-lavender-50 p-4 dark:bg-navy-850">
              <p className="font-bold text-navy-950 dark:text-white">
                Status Meaning
              </p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">
                {APPLICATION_STATUS_META[selected.status]?.description}
              </p>
              {selected.recruiter_notes && (
                <p className="mt-2 rounded-lg bg-white p-2.5 text-navy-950 dark:bg-navy-900 dark:text-lavender-100">
                  <strong>Recruiter Note:</strong> {selected.recruiter_notes}
                </p>
              )}
            </div>

            <div>
              <p className="font-bold text-navy-950 dark:text-white">
                Cover Letter
              </p>
              <p className="mt-1 whitespace-pre-line rounded-xl border border-lavender-200 p-3.5 leading-relaxed text-slate-600 dark:border-navy-700 dark:text-slate-300">
                {selected.cover_letter}
              </p>
            </div>

            {selected.portfolio_url && (
              <a
                href={selected.portfolio_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
              >
                Portfolio Link <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
