import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  ExternalLink,
  Globe,
  Info,
  Map as MapIcon,
  MapPin,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  filterDirectoryCompanies,
  getCompanyVerificationStatus,
  useDirectoryFilters,
} from "../../context/DirectoryFilterContext";
import { fetchAllCompanies, fetchTaxonomies } from "../../services/dataService";
import { Badge, CompanyAvatar, EmptyState, SkeletonCard } from "../../components/ui/Primitives";

export function VerificationStatusBadge({ company, t }) {
  const status = getCompanyVerificationStatus(company);
  if (status === "verified") {
    return (
      <Badge variant="emerald">
        <ShieldCheck className="h-3.5 w-3.5" />
        {t("common.verified")}
      </Badge>
    );
  }
  if (status === "pending_verification") {
    return (
      <Badge variant="amber">
        <ShieldQuestion className="h-3.5 w-3.5" />
        {t("common.pendingVerification")}
      </Badge>
    );
  }
  return (
    <Badge variant="neutral">
      <ShieldAlert className="h-3.5 w-3.5" />
      {t("common.unverified")}
    </Badge>
  );
}

export default function CompanyDirectoryPage() {
  const { role } = useAuth();
  const { lang, t } = useLanguage();
  const { filters, setFilters, resetFilters } = useDirectoryFilters();

  const [companies, setCompanies] = useState([]);
  const [taxonomies, setTaxonomies] = useState({ regions: [], cities: [], sectors: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([fetchAllCompanies(), fetchTaxonomies()]).then(([compList, tax]) => {
      if (!active) return;
      setCompanies(compList);
      setTaxonomies(tax);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () => filterDirectoryCompanies(companies, filters),
    [companies, filters]
  );

  const mappedCount = useMemo(
    () =>
      filtered.filter(
        (c) =>
          c.coordinates_verified === true &&
          typeof c.lat === "number" &&
          typeof c.lng === "number"
      ).length,
    [filtered]
  );

  const getRegionLabel = (r) =>
    lang === "ar" ? r.name_ar : lang === "fr" ? r.name_fr : r.name_en;

  const getSectorLabel = (s) =>
    lang === "ar" ? s.name_ar : lang === "fr" ? s.name_fr : s.name_en;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("directory.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("directory.subtitle")}
          </p>
        </div>
        <Link to="/map" className="estage-btn-primary">
          <MapIcon className="h-4 w-4" />
          <span>{t("directory.openMap")}</span>
        </Link>
      </div>

      {/* Transparency Banner */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-violet-200 bg-violet-50/70 px-4 py-3 text-xs text-violet-900 dark:border-violet-800/40 dark:bg-violet-950/25 dark:text-violet-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
        <span>{t("directory.transparencyBanner")}</span>
      </div>

      {/* Synchronized Filter Bar */}
      <div className="estage-card p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-slate-400" />
            <input
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder={`${t("common.search")}...`}
              className="estage-input ps-9"
            />
          </div>

          <select
            value={filters.region}
            onChange={(e) => setFilters((f) => ({ ...f, region: e.target.value }))}
            className="estage-input"
          >
            <option value="">{t("directory.allRegions")}</option>
            {taxonomies.regions.map((r) => (
              <option key={r.code} value={r.name_en}>
                {getRegionLabel(r)}
              </option>
            ))}
          </select>

          <select
            value={filters.city}
            onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
            className="estage-input"
          >
            <option value="">{t("directory.allCities")}</option>
            {taxonomies.cities.map((c) => (
              <option key={c.name} value={c.name}>
                {lang === "ar" ? c.name_ar || c.name : c.name}
              </option>
            ))}
          </select>

          <select
            value={filters.sector}
            onChange={(e) => setFilters((f) => ({ ...f, sector: e.target.value }))}
            className="estage-input"
          >
            <option value="">{t("directory.allSectors")}</option>
            {taxonomies.sectors.map((s) => (
              <option key={s.slug} value={s.slug}>
                {getSectorLabel(s)}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: "", label: t("directory.allStatuses") },
              { value: "verified", label: t("common.verified") },
              { value: "pending_verification", label: t("common.pendingVerification") },
              { value: "unverified", label: t("common.unverified") },
            ].map((st) => (
              <button
                key={st.value || "all"}
                type="button"
                onClick={() =>
                  setFilters((f) => ({ ...f, verificationStatus: st.value }))
                }
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  filters.verificationStatus === st.value
                    ? "bg-violet-600 text-white"
                    : "border border-lavender-200 bg-white text-slate-600 hover:border-violet-300 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {t("directory.showingCount", {
                count: filtered.length,
                total: companies.length,
              })}{" "}
              · {mappedCount} {t("map.mappedLabel")}
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-violet-600 hover:underline dark:text-violet-300"
            >
              {t("common.reset")}
            </button>
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title={t("directory.noResults")}
          description={t("directory.noResultsHint")}
          action={
            <button type="button" onClick={resetFilters} className="estage-btn-primary">
              {t("common.reset")}
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((company) => {
            const hasCoords =
              company.coordinates_verified === true &&
              typeof company.lat === "number" &&
              typeof company.lng === "number";

            return (
              <article key={company.id} className="estage-card-hover flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start gap-3">
                    <CompanyAvatar company={company} />
                    <div className="min-w-0 flex-1">
                      <h2 className="truncate font-display text-base font-bold text-navy-950 dark:text-white">
                        {company.name}
                      </h2>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {company.sector
                          ? getSectorLabel(company.sector)
                          : company.industry}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <VerificationStatusBadge company={company} t={t} />
                        {hasCoords && (
                          <Badge variant="blue">
                            <MapPin className="h-3 w-3" />
                            GPS
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {company.description}
                  </p>

                  <div className="mt-3 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-violet-600" />
                      <span className="truncate">
                        {company.city}
                        {company.region ? ` · ${company.region}` : ""}
                      </span>
                    </p>
                    {company.address && (
                      <p className="truncate text-[11px] text-slate-400">
                        {company.address}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-lavender-100 pt-3 dark:border-navy-800">
                  {company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      {t("common.officialWebsite")}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400">No website listed</span>
                  )}

                  {role === "student" && (
                    <Link
                      to={`/student/companies/${company.id}`}
                      className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                    >
                      {t("common.viewProfile")}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
