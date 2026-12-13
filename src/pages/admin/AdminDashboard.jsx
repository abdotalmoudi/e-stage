import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Clock,
  Crown,
  FileText,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useLanguage } from "../../context/LanguageContext";
import { APPLICATION_STATUS_META } from "../../data/constants";
import { Badge, StatCard } from "../../components/ui/Primitives";

export default function AdminDashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState({
    students: 0,
    companies: 0,
    applications: 0,
    openTickets: 0,
    pendingSubs: 0,
  });
  const [unverifiedCompanies, setUnverifiedCompanies] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const [
        { count: studentCount },
        { count: companyCount },
        { count: appCount },
        { count: openTicketCount },
        { count: pendingSubCount },
        { data: unverified },
        { data: apps },
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "student"),
        supabase
          .from("companies")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("applications")
          .select("*", { count: "exact", head: true }),
        supabase
          .from("support_tickets")
          .select("*", { count: "exact", head: true })
          .in("status", ["open", "in_progress"]),
        supabase
          .from("subscriptions")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("companies")
          .select("*")
          .eq("is_verified", false)
          .order("created_at", { ascending: false })
          .limit(5),
        supabase
          .from("applications")
          .select("*, company:companies(name)")
          .order("created_at", { ascending: false })
          .limit(5),
      ]);
      if (!active) return;
      setStats({
        students: studentCount || 0,
        companies: companyCount || 0,
        applications: appCount || 0,
        openTickets: openTicketCount || 0,
        pendingSubs: pendingSubCount || 0,
      });
      setUnverifiedCompanies(unverified || []);
      setRecentApps(apps || []);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("admin.dashboardTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("admin.dashboardSubtitle")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/tickets" className="estage-btn-secondary">
            <Ticket className="h-4 w-4" />
            <span>{t("nav.tickets")}</span>
          </Link>
          <Link to="/admin/companies" className="estage-btn-primary">
            <ShieldCheck className="h-4 w-4" />
            <span>{t("nav.verifyCompanies")}</span>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          icon={Users}
          label={t("admin.students")}
          value={loading ? "—" : stats.students}
          accent="violet"
        />
        <StatCard
          icon={Building2}
          label={t("admin.companies")}
          value={loading ? "—" : stats.companies}
          accent="blue"
        />
        <StatCard
          icon={FileText}
          label={t("admin.applications")}
          value={loading ? "—" : stats.applications}
          accent="emerald"
        />
        <StatCard
          icon={Ticket}
          label={t("admin.openTickets")}
          value={loading ? "—" : stats.openTickets}
          accent="amber"
        />
        <StatCard
          icon={Crown}
          label={t("admin.pendingPremium")}
          value={loading ? "—" : stats.pendingSubs}
          accent="violet"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="estage-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
              {t("admin.unverifiedCompanies")}
            </h2>
            <Link
              to="/admin/companies"
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
            >
              {t("admin.manageAll")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {unverifiedCompanies.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              All registered companies are verified.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {unverifiedCompanies.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-xl border border-lavender-200 px-4 py-3 text-xs dark:border-navy-700"
                >
                  <div>
                    <p className="font-bold text-navy-950 dark:text-white">
                      {c.name}
                    </p>
                    <p className="text-slate-500">
                      {c.industry} · {c.city}
                    </p>
                  </div>
                  <Badge variant={c.verification_status === "pending_verification" ? "amber" : "neutral"}>
                    {c.verification_status || "unverified"}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="estage-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
              {t("admin.latestApps")}
            </h2>
            <Link
              to="/admin/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
            >
              {t("admin.viewReports")} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentApps.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No applications submitted yet.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {recentApps.map((a) => {
                const meta =
                  APPLICATION_STATUS_META[a.status] ||
                  APPLICATION_STATUS_META.pending;
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl border border-lavender-200 px-4 py-3 text-xs dark:border-navy-700"
                  >
                    <div>
                      <p className="font-bold text-navy-950 dark:text-white">
                        {a.applicant_name || "External"} → {a.company?.name || a.external_company_name}
                      </p>
                      <p className="text-slate-500">
                        {new Date(a.created_at).toLocaleDateString()} ·{" "}
                        {a.tracking_status || a.application_type}
                      </p>
                    </div>
                    <Badge variant={meta.color}>{meta.label}</Badge>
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
