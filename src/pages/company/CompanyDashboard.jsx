import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Clock,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Star,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { APPLICATION_STATUS_META, INTERNSHIP_TYPES } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { Badge, CompanyAvatar, StatCard } from "../../components/ui/Primitives";

export default function CompanyDashboard() {
  const { companyProfile } = useAuth();
  const [offers, setOffers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!supabase || !companyProfile?.id) {
        setLoading(false);
        return;
      }
      const [{ data: offerRows }, { data: appRows }] = await Promise.all([
        supabase
          .from("internship_offers")
          .select("*")
          .eq("company_id", companyProfile.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("applications")
          .select("*")
          .eq("company_id", companyProfile.id)
          .order("created_at", { ascending: false }),
      ]);
      if (!active) return;
      setOffers(offerRows || []);
      setApplications(appRows || []);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [companyProfile?.id]);

  const activeOffers = offers.filter((o) => o.status === "active").length;
  const pendingApps = applications.filter((a) => a.status === "pending").length;
  const shortlistedApps = applications.filter((a) => a.is_shortlisted).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="estage-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <CompanyAvatar company={companyProfile} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
                  {companyProfile?.name || "Company Workspace"}
                </h1>
                {companyProfile?.is_verified ? (
                  <Badge variant="emerald">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Company
                  </Badge>
                ) : (
                  <Badge variant="amber">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Pending Admin Verification
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {companyProfile?.industry} · {companyProfile?.city}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link to="/company/offers" className="estage-btn-primary">
              <Briefcase className="h-4 w-4" />
              <span>Manage Offers</span>
            </Link>
            <Link to="/company/profile" className="estage-btn-secondary">
              <Building2 className="h-4 w-4" />
              <span>Edit Company Profile</span>
            </Link>
          </div>
        </div>

        {!companyProfile?.is_verified && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/25 dark:text-amber-200">
            <strong>Verification Note:</strong> Complete your company profile
            with your official website and recruitment email so an E-Stage
            administrator can verify your organization and recruitment email.
          </div>
        )}
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Briefcase}
          label="Active Offers"
          value={loading ? "—" : activeOffers}
          hint={`${offers.length} total offers`}
          accent="violet"
        />
        <StatCard
          icon={FileText}
          label="Total Applications"
          value={loading ? "—" : applications.length}
          hint="Scoped to your organization"
          accent="blue"
        />
        <StatCard
          icon={Clock}
          label="Pending Review"
          value={loading ? "—" : pendingApps}
          hint="Awaiting your status update"
          accent="amber"
        />
        <StatCard
          icon={Star}
          label="Shortlisted"
          value={loading ? "—" : shortlistedApps}
          hint="Candidates marked as top fit"
          accent="emerald"
        />
      </div>

      {/* Recent Applications */}
      <section className="estage-card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
            Recent Candidate Applications
          </h2>
          <Link
            to="/company/applications"
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
          >
            Review all candidates <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {applications.length === 0 ? (
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            No student applications received yet. Publish an internship offer to attract matched candidates.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-lavender-100 dark:divide-navy-800">
            {applications.slice(0, 5).map((app) => {
              const meta =
                APPLICATION_STATUS_META[app.status] ||
                APPLICATION_STATUS_META.pending;
              return (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-navy-950 dark:text-white">
                      {app.applicant_name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {app.applicant_email} ·{" "}
                      {INTERNSHIP_TYPES[app.internship_type]?.shortLabel} ·{" "}
                      {new Date(app.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {app.is_shortlisted && (
                      <Badge variant="amber">Shortlisted</Badge>
                    )}
                    <Badge variant={meta.color}>{meta.label}</Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
