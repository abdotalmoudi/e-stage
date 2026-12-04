import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Bookmark,
  CheckCircle2,
  Crown,
  ExternalLink,
  Filter,
  MapPin,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import {
  INTERNSHIP_TYPES,
  MOROCCO_CITIES,
  STUDY_FIELDS,
} from "../../data/constants";
import {
  fetchActiveOffers,
  fetchAllCompanies,
  fetchSavedCompanyIds,
  toggleSavedCompany,
} from "../../services/dataService";
import { rankCompaniesForStudent } from "../../utils/matching";
import {
  Badge,
  CompanyAvatar,
  EmptyState,
  ProgressRing,
  SkeletonCard,
} from "../../components/ui/Primitives";
import SubscriptionModal from "../../components/premium/SubscriptionModal";
import PremiumApplyDetailsModal from "../../components/premium/PremiumApplyDetailsModal";
import PremiumApplyWizardModal from "../../components/premium/PremiumApplyWizardModal";
import Support24x7Drawer from "../../components/premium/Support24x7Drawer";

export default function MatchesPage() {
  const { user, studentProfile, latestCv } = useAuth();
  const { isPremium } = useSubscription();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [companies, setCompanies] = useState([]);
  const [offers, setOffers] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [toast, setToast] = useState("");

  const [filters, setFilters] = useState({
    q: "",
    city: "",
    field: "",
    type: "",
    onlyVerified: false,
    onlySaved: false,
    minScore: 0,
    sort: "score",
  });

  // Premium modals state
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [showSub, setShowSub] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [compList, offerList, saved] = await Promise.all([
        fetchAllCompanies(),
        fetchActiveOffers(),
        fetchSavedCompanyIds(user?.id),
      ]);
      if (!active) return;
      setCompanies(compList);
      setOffers(offerList);
      setSavedIds(saved);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const ranked = useMemo(
    () => rankCompaniesForStudent(studentProfile, companies, latestCv, offers),
    [studentProfile, companies, latestCv, offers]
  );

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return ranked
      .filter((c) => {
        if (
          q &&
          !`${c.name} ${c.industry} ${c.city} ${(c.required_skills || []).join(" ")}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        if (
          filters.city &&
          c.city !== filters.city &&
          !(c.cities || []).includes(filters.city)
        ) {
          return false;
        }
        if (filters.field && !(c.study_fields || []).includes(filters.field)) {
          return false;
        }
        if (filters.type && !(c.internship_types || []).includes(filters.type)) {
          return false;
        }
        if (filters.onlyVerified && !c.is_verified) {
          return false;
        }
        if (filters.onlySaved && !savedIds.includes(c.id)) {
          return false;
        }
        if (c.score < filters.minScore) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (filters.sort === "name") return a.name.localeCompare(b.name);
        if (filters.sort === "city")
          return a.city.localeCompare(b.city) || b.score - a.score;
        return b.score - a.score;
      });
  }, [ranked, filters, savedIds]);

  const handleToggleSave = async (companyId) => {
    const currentlySaved = savedIds.includes(companyId);
    const { error } = await toggleSavedCompany(
      user?.id,
      companyId,
      currentlySaved
    );
    if (error) {
      setToast(error.message);
      setTimeout(() => setToast(""), 3500);
      return;
    }
    setSavedIds((prev) =>
      currentlySaved
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId]
    );
  };

  const handlePremiumApply = (company) => {
    setSelectedCompany(company);
    if (isPremium) {
      setShowDetails(true);
    } else {
      setShowSub(true);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            Smart Company Matching
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Deterministic compatibility scores calculated from your profile,
            skills, languages, and CV.
          </p>
        </div>
        {isPremium && (
          <Badge variant="violet" className="self-start px-3 py-1.5 text-xs">
            <Crown className="h-3.5 w-3.5" />
            Premium Apply Unlocked
          </Badge>
        )}
      </div>

      {toast && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200">
          {toast}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
        {/* FILTERS SIDEBAR */}
        <aside className="estage-card h-fit space-y-4 p-5 lg:sticky lg:top-20">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-navy-950 dark:text-white">
              <Filter className="h-4 w-4 text-violet-600" />
              Search & Filters
            </h2>
            <button
              type="button"
              onClick={() =>
                setFilters({
                  q: "",
                  city: "",
                  field: "",
                  type: "",
                  onlyVerified: false,
                  onlySaved: false,
                  minScore: 0,
                  sort: "score",
                })
              }
              className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
            >
              Reset
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              placeholder="Company, skill, industry..."
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              className="estage-input pl-9"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Sort by</label>
            <select
              className="estage-input"
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
            >
              <option value="score">Highest Match %</option>
              <option value="name">Company Name</option>
              <option value="city">City</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">City</label>
            <select
              className="estage-input"
              value={filters.city}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
            >
              <option value="">All cities</option>
              {MOROCCO_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Study Field
            </label>
            <select
              className="estage-input"
              value={filters.field}
              onChange={(e) =>
                setFilters({ ...filters, field: e.target.value })
              }
            >
              <option value="">All fields</option>
              {STUDY_FIELDS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">
              Internship Type
            </label>
            <select
              className="estage-input"
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            >
              <option value="">All types</option>
              {Object.values(INTERNSHIP_TYPES).map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold">
              <span>Minimum match</span>
              <span className="text-violet-600 dark:text-violet-300">
                {filters.minScore}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="90"
              step="5"
              value={filters.minScore}
              onChange={(e) =>
                setFilters({ ...filters, minScore: Number(e.target.value) })
              }
              className="mt-2 w-full accent-violet-600"
            />
          </div>

          <div className="space-y-2 pt-1 text-xs">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={filters.onlyVerified}
                onChange={(e) =>
                  setFilters({ ...filters, onlyVerified: e.target.checked })
                }
                className="h-4 w-4 rounded accent-violet-600"
              />
              <span>Verified Partner Companies only</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={filters.onlySaved}
                onChange={(e) =>
                  setFilters({ ...filters, onlySaved: e.target.checked })
                }
                className="h-4 w-4 rounded accent-violet-600"
              />
              <span>Saved Favorites only</span>
            </label>
          </div>
        </aside>

        {/* RESULTS LIST */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <strong>{filtered.length}</strong> companies matched to your
              profile
            </span>
          </div>

          {loading ? (
            <div className="space-y-4">
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="No matching companies with current filters"
              description="Try adjusting your city, study field, or minimum match threshold."
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((c) => {
                const isSaved = savedIds.includes(c.id);
                const hasVerifiedEmail = Boolean(
                  c.official_email_verified && c.official_email
                );
                return (
                  <article key={c.id} className="estage-card-hover p-5">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                      <CompanyAvatar company={c} size="lg" />

                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/student/companies/${c.id}`}
                            className="font-display text-lg font-bold text-navy-950 hover:text-violet-600 dark:text-white dark:hover:text-violet-300"
                          >
                            {c.name}
                          </Link>

                          {c.is_verified ? (
                            <Badge variant="emerald">
                              <ShieldCheck className="h-3 w-3" />
                              Verified Partner
                            </Badge>
                          ) : (
                            <Badge variant="neutral">
                              Reference Directory Profile
                            </Badge>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggleSave(c.id)}
                            aria-label={isSaved ? "Unsave company" : "Save company"}
                            className={`ml-auto rounded-xl border p-2 transition sm:ml-1 ${
                              isSaved
                                ? "border-amber-300 bg-amber-50 text-amber-600 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-300"
                                : "border-lavender-200 text-slate-400 hover:text-violet-600 dark:border-navy-700"
                            }`}
                          >
                            <Bookmark
                              className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`}
                            />
                          </button>
                        </div>

                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>{c.industry}</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {(c.cities || [c.city]).join(", ")}
                          </span>
                          <span>
                            {c.offers?.length || 0} active{" "}
                            {c.offers?.length === 1 ? "offer" : "offers"}
                          </span>
                        </p>

                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          {c.description}
                        </p>

                        {/* Matching reasons */}
                        {c.match.reasons.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {c.match.reasons.slice(0, 3).map((reason) => (
                              <span
                                key={reason}
                                className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"
                              >
                                <CheckCircle2 className="h-3 w-3 shrink-0" />
                                {reason}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Skills & Types */}
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {(c.internship_types || []).map((t) => (
                            <Badge key={t} variant="blue">
                              {INTERNSHIP_TYPES[t]?.shortLabel || t}
                            </Badge>
                          ))}
                          {(c.required_skills || []).slice(0, 6).map((skill) => (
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

                        <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
                          {c.website && (
                            <a
                              href={c.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
                            >
                              Official Website{" "}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {hasVerifiedEmail && (
                            <span className="font-mono text-emerald-700 dark:text-emerald-300">
                              ✓ {c.official_email}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right Match & Actions Column */}
                      <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-lavender-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 dark:border-navy-800">
                        <ProgressRing score={c.score} size={64} />

                        <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
                          <Link
                            to={`/student/companies/${c.id}`}
                            className="estage-btn-secondary !px-3.5 !py-2 text-xs"
                          >
                            View Profile
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              navigate(`/student/apply?companyId=${c.id}`)
                            }
                            className="estage-btn-secondary !px-3.5 !py-2 text-xs"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Standard Apply
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePremiumApply(c)}
                            className="estage-btn-primary !px-3.5 !py-2 text-xs"
                          >
                            <Crown className="h-3.5 w-3.5" />
                            <span>
                              {isPremium ? "Premium Apply" : "Unlock Premium"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Preserved & Enhanced Premium Modals */}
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
        matchScore={selectedCompany?.score || 0}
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
