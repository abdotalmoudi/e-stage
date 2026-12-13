import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Crown,
  ExternalLink,
  FileCheck2,
  FileWarning,
  Globe2,
  Map as MapIcon,
  MapPin,
  Mic,
  Sparkles,
  Target,
  UserCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { APPLICATION_STATUS_META, INTERNSHIP_TYPES } from "../../data/constants";
import {
  fetchActiveOffers,
  fetchAllCompanies,
  fetchNotifications,
  fetchSavedCompanyIds,
  fetchStudentApplications,
} from "../../services/dataService";
import { rankCompaniesForStudent } from "../../utils/matching";
import { calculateStudentCompletion } from "../../utils/profileCompletion";
import {
  Badge,
  CompanyAvatar,
  EmptyState,
  ProgressRing,
  SkeletonCard,
  StatCard,
} from "../../components/ui/Primitives";

export default function StudentDashboard() {
  const { user, profile, studentProfile, latestCv } = useAuth();
  const { isPremium } = useSubscription();

  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState([]);
  const [offers, setOffers] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [applications, setApplications] = useState([]);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [compList, offerList, saved, apps, notifs] = await Promise.all([
        fetchAllCompanies(),
        fetchActiveOffers(),
        fetchSavedCompanyIds(user?.id),
        fetchStudentApplications(user?.id),
        fetchNotifications(user?.id),
      ]);
      if (!active) return;
      setCompanies(compList);
      setOffers(offerList);
      setSavedIds(saved);
      setApplications(apps);
      setNotifications(notifs);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const completion = useMemo(
    () => calculateStudentCompletion(profile, studentProfile, latestCv),
    [profile, studentProfile, latestCv]
  );

  const rankedMatches = useMemo(
    () => rankCompaniesForStudent(studentProfile, companies, latestCv, offers),
    [studentProfile, companies, latestCv, offers]
  );

  const savedCompanies = useMemo(
    () => rankedMatches.filter((c) => savedIds.includes(c.id)),
    [rankedMatches, savedIds]
  );

  const firstName = (profile?.full_name || "Student").split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-700 via-violet-600 to-blue-600 p-6 text-white shadow-glow sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                Student Dashboard
              </span>
              {isPremium && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/20 px-3 py-1 text-xs font-semibold text-amber-100">
                  <Crown className="h-3.5 w-3.5" />
                  Premium Active
                </span>
              )}
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
              Welcome back, {firstName}!
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-lavender-100/90">
              Your internship matches are computed directly from your profile,
              skills, preferred Moroccan cities, and verified PDF CV.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/student/cv-scanner"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-violet-700 shadow transition hover:-translate-y-0.5"
            >
              <FileCheck2 className="h-4 w-4" />
              <span>{latestCv ? "Review CV Analysis" : "Upload & Analyze CV"}</span>
            </Link>
            <Link
              to="/student/profile"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <span>Edit Profile</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Career Intelligence Quick Suite */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { to: "/student/career-passport", icon: Award, label: "Career Passport", desc: "Readiness & breakdown" },
          { to: "/student/skill-gap", icon: Target, label: "Skill Gap Analyzer", desc: "Missing skills & courses" },
          { to: "/student/interview-simulator", icon: Mic, label: "Interview Simulator", desc: "Technical & HR practice" },
          { to: "/directory", icon: Globe2, label: "Morocco Directory", desc: "All 12 regions" },
          { to: "/map", icon: MapIcon, label: "Companies Map", desc: "Verified GPS locations" },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="estage-card-hover flex items-center gap-3 p-4"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
              <item.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold text-navy-950 dark:text-white">
                {item.label}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={UserCheck}
          label="Profile Completion"
          value={`${completion.percentage}%`}
          hint={`${completion.completedCount}/${completion.totalCount} items complete`}
          accent="violet"
        />
        <StatCard
          icon={FileCheck2}
          label="CV Status"
          value={latestCv?.is_valid_cv ? `${latestCv.quality_score}%` : "Not Uploaded"}
          hint={
            latestCv?.is_valid_cv
              ? `${latestCv.extracted_skills?.length || 0} skills extracted`
              : "Upload a PDF CV for analysis"
          }
          accent={latestCv?.is_valid_cv ? "emerald" : "amber"}
        />
        <StatCard
          icon={Sparkles}
          label="Top Match Score"
          value={rankedMatches.length ? `${rankedMatches[0].score}%` : "—"}
          hint={rankedMatches[0]?.name || "Complete profile to rank"}
          accent="blue"
        />
        <StatCard
          icon={Briefcase}
          label="Applications"
          value={applications.length}
          hint={`${applications.filter((a) => a.status === "pending").length} pending review`}
          accent="violet"
        />
      </div>

      {/* Profile Completion + CV Status */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="estage-card p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
                Profile Readiness
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Complete profiles receive higher-precision company matches.
              </p>
            </div>
            <ProgressRing score={completion.percentage} size={58} />
          </div>

          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-lavender-100 dark:bg-navy-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-500 transition-all duration-500"
              style={{ width: `${completion.percentage}%` }}
            />
          </div>

          {completion.missing.length > 0 ? (
            <div className="mt-4">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Recommended next steps:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {completion.missing.slice(0, 5).map((item) => (
                  <Badge key={item} variant="amber">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Your student profile is 100% ready for applications!
            </p>
          )}

          <div className="mt-5 flex justify-end">
            <Link to="/student/profile" className="estage-btn-secondary text-xs">
              Update Profile
            </Link>
          </div>
        </div>

        <div className="estage-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
                CV Scanner & Analysis Status
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real PDF extraction verifies structure and extracts your skills.
              </p>
            </div>
            {latestCv?.is_valid_cv ? (
              <Badge variant="emerald">Verified CV</Badge>
            ) : (
              <Badge variant="amber">Action Needed</Badge>
            )}
          </div>

          {latestCv?.is_valid_cv ? (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-lavender-50 p-3.5 dark:bg-navy-850">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-navy-950 dark:text-white">
                    {latestCv.file_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Quality {latestCv.quality_score}% · Readability{" "}
                    {latestCv.readability_score}%
                  </p>
                </div>
                <FileCheck2 className="h-6 w-6 shrink-0 text-emerald-600" />
              </div>

              {latestCv.extracted_skills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {latestCv.extracted_skills.slice(0, 8).map((s) => (
                    <Badge key={s} variant="violet">
                      {s}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-200">
              <FileWarning className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">No verified PDF CV uploaded yet</p>
                <p className="mt-1">
                  Review our professional CV structure guide and upload your PDF
                  CV to unlock full skill detection and applications.
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <Link to="/student/cv-scanner" className="estage-btn-primary text-xs">
              Open CV Scanner
            </Link>
          </div>
        </div>
      </div>

      {/* Recommended Companies */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-950 dark:text-white">
              Recommended Companies For You
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked deterministically by study field, skills, internship type, and city.
            </p>
          </div>
          <Link
            to="/student/matches"
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
          >
            View all matches <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {rankedMatches.slice(0, 4).map((c) => (
              <div key={c.id} className="estage-card-hover p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CompanyAvatar company={c} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/student/companies/${c.id}`}
                          className="font-display text-base font-bold text-navy-950 hover:text-violet-600 dark:text-white dark:hover:text-violet-300"
                        >
                          {c.name}
                        </Link>
                        {c.is_verified ? (
                          <Badge variant="emerald">Verified Partner</Badge>
                        ) : (
                          <Badge variant="neutral">Directory Profile</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5" />
                        {c.city} · {c.industry}
                      </p>
                    </div>
                  </div>
                  <ProgressRing score={c.score} size={54} strokeWidth={5} />
                </div>

                {c.match.reasons.length > 0 && (
                  <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
                    {c.match.reasons[0]}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(c.required_skills || []).slice(0, 5).map((skill) => (
                    <Badge
                      key={skill}
                      variant={
                        c.match.matchedSkills.includes(skill)
                          ? "emerald"
                          : "neutral"
                      }
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-lavender-100 pt-3 dark:border-navy-800">
                  {c.website ? (
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-violet-600 dark:text-slate-400"
                    >
                      Official Site <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span />
                  )}
                  <Link
                    to={`/student/companies/${c.id}`}
                    className="estage-btn-secondary !px-3.5 !py-1.5 text-xs"
                  >
                    View Profile & Apply
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Offers + Saved Companies + Applications + Notifications */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Available Internship Opportunities */}
        <div className="estage-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
              Available Internship Opportunities
            </h2>
            <Link
              to="/student/matches"
              className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
            >
              Explore
            </Link>
          </div>
          {offers.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={Briefcase}
                title="No published company offers yet"
                description="Verified recruiters can post live internship offers from their Company Dashboard. Meanwhile, explore matched Moroccan reference companies."
                action={
                  <Link to="/student/matches" className="estage-btn-secondary text-xs">
                    Browse Matched Companies
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {offers.slice(0, 4).map((offer) => (
                <div
                  key={offer.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-lavender-200 p-4 sm:flex-row sm:items-center dark:border-navy-700"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-sm font-bold text-navy-950 dark:text-white">
                        {offer.title}
                      </p>
                      <Badge variant="violet">
                        {INTERNSHIP_TYPES[offer.internship_type]?.shortLabel}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {offer.company?.name} · {offer.city} · {offer.duration_months} months
                    </p>
                  </div>
                  <Link
                    to={`/student/companies/${offer.company_id}`}
                    className="estage-btn-primary !px-3.5 !py-1.5 text-xs shrink-0"
                  >
                    Apply
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Companies & Notifications */}
        <div className="space-y-6">
          <div className="estage-card p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
                <Bookmark className="h-4 w-4 text-violet-600" />
                Saved Companies
              </h2>
              <Badge variant="neutral">{savedCompanies.length}</Badge>
            </div>
            {savedCompanies.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Bookmark companies in Smart Matches to keep a shortlist here.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {savedCompanies.slice(0, 4).map((c) => (
                  <Link
                    key={c.id}
                    to={`/student/companies/${c.id}`}
                    className="flex items-center justify-between rounded-xl bg-lavender-50 px-3 py-2 text-xs transition hover:bg-lavender-100 dark:bg-navy-850 dark:hover:bg-navy-800"
                  >
                    <span className="font-semibold text-navy-950 dark:text-white">
                      {c.name}
                    </span>
                    <span className="font-bold text-violet-600 dark:text-violet-300">
                      {c.score}%
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="estage-card p-5">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
              <Bell className="h-4 w-4 text-violet-600" />
              Recent Notifications
            </h2>
            {notifications.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                No notifications yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {notifications.slice(0, 3).map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-lavender-200 p-3 text-xs dark:border-navy-700"
                  >
                    <p className="font-semibold text-navy-950 dark:text-white">
                      {n.title}
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      {n.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Applications */}
      <section className="estage-card p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
            Recent Applications
          </h2>
          <Link
            to="/student/applications"
            className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
          >
            Track all applications
          </Link>
        </div>

        {applications.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            You haven&apos;t submitted any internship applications yet. Visit{" "}
            <Link to="/student/matches" className="font-semibold text-violet-600 underline">
              Smart Matches
            </Link>{" "}
            or{" "}
            <Link to="/student/apply" className="font-semibold text-violet-600 underline">
              Apply Now
            </Link>{" "}
            to submit your first application.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-lavender-100 dark:divide-navy-800">
            {applications.slice(0, 4).map((app) => {
              const statusMeta =
                APPLICATION_STATUS_META[app.status] || APPLICATION_STATUS_META.pending;
              return (
                <div
                  key={app.id}
                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-navy-950 dark:text-white">
                      {app.company?.name || "Company"}{" "}
                      {app.offer?.title ? `— ${app.offer.title}` : ""}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {INTERNSHIP_TYPES[app.internship_type]?.label} ·{" "}
                      {app.application_type === "premium" ? "Premium" : "Standard"} ·{" "}
                      {new Date(app.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={statusMeta.color}>{statusMeta.label}</Badge>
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
