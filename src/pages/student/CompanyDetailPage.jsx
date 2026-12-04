import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Crown,
  ExternalLink,
  Globe,
  MailCheck,
  MapPin,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSubscription } from "../../context/SubscriptionContext";
import { INTERNSHIP_TYPES } from "../../data/constants";
import { fetchActiveOffers, fetchCompanyById } from "../../services/dataService";
import { calculateCompanyMatch } from "../../utils/matching";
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

export default function CompanyDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { studentProfile, latestCv } = useAuth();
  const { isPremium } = useSubscription();

  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState(null);
  const [offers, setOffers] = useState([]);
  const [selectedOffer, setSelectedOffer] = useState(null);

  const [showSub, setShowSub] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [showSupport, setShowSupport] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const [comp, compOffers] = await Promise.all([
        fetchCompanyById(id),
        fetchActiveOffers(id),
      ]);
      if (!active) return;
      setCompany(comp);
      setOffers(compOffers);
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const match = useMemo(() => {
    if (!company) return null;
    return calculateCompanyMatch(studentProfile, company, latestCv, offers);
  }, [studentProfile, company, latestCv, offers]);

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!company) {
    return (
      <EmptyState
        icon={Briefcase}
        title="Company not found"
        description="The requested company profile does not exist or is no longer available."
        action={
          <Link to="/student/matches" className="estage-btn-primary">
            Back to Smart Matches
          </Link>
        }
      />
    );
  }

  const hasVerifiedEmail = Boolean(
    company.official_email_verified && company.official_email
  );

  const triggerPremium = (offer = null) => {
    setSelectedOffer(offer);
    if (isPremium) {
      setShowDetails(true);
    } else {
      setShowSub(true);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/student/matches"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-violet-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Smart Matches
      </Link>

      {/* Company Header Card */}
      <div className="estage-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
            <CompanyAvatar company={company} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
                  {company.name}
                </h1>
                {company.is_verified ? (
                  <Badge variant="emerald">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Partner
                  </Badge>
                ) : (
                  <Badge variant="neutral">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Reference Directory Profile (Unverified)
                  </Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {company.industry}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-violet-600" />
                  {(company.cities || [company.city]).join(", ")}
                </span>
                {company.website && (
                  <a
                    href={company.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Official Website
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {hasVerifiedEmail && (
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                    <MailCheck className="h-3.5 w-3.5" />
                    {company.official_email}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 self-start rounded-2xl border border-lavender-200 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
            <ProgressRing score={match?.score || 0} size={66} />
            <div className="text-xs">
              <p className="font-display text-sm font-bold text-navy-950 dark:text-white">
                Your Match Score
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Based on your profile & CV
              </p>
            </div>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {company.description}
        </p>

        {!company.is_verified && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/25 dark:text-amber-200">
            <strong>Transparency Notice:</strong> This is an initial Moroccan
            reference directory profile. E-Stage does not invent unverified
            recruitment emails or job offers. Official website link is provided
            above, and verified offers appear once the company claims & verifies
            its recruiter account.
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate(`/student/apply?companyId=${company.id}`)}
            className="estage-btn-secondary"
          >
            <Send className="h-4 w-4" />
            <span>Submit Standard Application</span>
          </button>
          <button
            type="button"
            onClick={() => triggerPremium(null)}
            className="estage-btn-primary"
          >
            <Crown className="h-4 w-4" />
            <span>
              {isPremium
                ? "Open Premium Apply"
                : "Unlock & Submit Premium Application"}
            </span>
          </button>
        </div>
      </div>

      {/* Match Breakdown + Skills */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="estage-card p-6">
          <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
            Why You Match
          </h2>
          {match?.reasons?.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {match.reasons.map((r) => (
                <li
                  key={r}
                  className="flex items-start gap-2 rounded-xl bg-lavender-50 px-3.5 py-2.5 text-xs font-medium text-navy-950 dark:bg-navy-850 dark:text-lavender-100"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Complete your skills and academic info in My Profile to see detailed match reasons.
            </p>
          )}
        </div>

        <div className="estage-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
            Skills & Internship Focus
          </h2>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Key Skills (Green = matched with your profile/CV)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(company.required_skills || []).map((skill) => (
                <Badge
                  key={skill}
                  variant={
                    match?.matchedSkills.includes(skill)
                      ? "emerald"
                      : "neutral"
                  }
                >
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Internship Types
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(company.internship_types || []).map((t) => (
                <Badge key={t} variant="violet">
                  {INTERNSHIP_TYPES[t]?.label || t}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Published Internship Offers */}
      <section className="estage-card p-6">
        <h2 className="font-display text-lg font-bold text-navy-950 dark:text-white">
          Verified Available Positions ({offers.length})
        </h2>

        {offers.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Briefcase}
              title="No active verified internship offers published yet"
              description="We never fabricate job openings. You can still submit a spontaneous Standard or Premium application to their talent pool, or visit their official careers site."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-lavender-200 p-4 sm:flex-row sm:items-center dark:border-navy-700"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-navy-950 dark:text-white">
                      {offer.title}
                    </h3>
                    <Badge variant="violet">
                      {INTERNSHIP_TYPES[offer.internship_type]?.shortLabel}
                    </Badge>
                    {offer.is_paid && <Badge variant="emerald">Paid</Badge>}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {offer.study_field} · {offer.city} · {offer.duration_months}{" "}
                    months · {offer.education_level}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {offer.description}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        `/student/apply?companyId=${company.id}&offerId=${offer.id}`
                      )
                    }
                    className="estage-btn-secondary !px-3.5 !py-2 text-xs"
                  >
                    Standard Apply
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerPremium(offer)}
                    className="estage-btn-primary !px-3.5 !py-2 text-xs"
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Premium Apply
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <SubscriptionModal
        open={showSub}
        onClose={() => setShowSub(false)}
        onSubscribed={() => setShowDetails(true)}
      />
      <PremiumApplyDetailsModal
        open={showDetails}
        company={company}
        onClose={() => setShowDetails(false)}
        onSupport={() => setShowSupport(true)}
        onStartWizard={() => setShowWizard(true)}
      />
      <PremiumApplyWizardModal
        open={showWizard}
        company={company}
        offer={selectedOffer}
        matchScore={match?.score || 0}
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
