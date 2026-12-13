import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MarkerClusterGroup } from "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import {
  Building2,
  Compass,
  Info,
  ListFilter,
  MapPin,
  Search,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import {
  filterDirectoryCompanies,
  getCompanySectorColor,
  getCompanyVerificationStatus,
  useDirectoryFilters,
} from "../../context/DirectoryFilterContext";
import { fetchAllCompanies, fetchTaxonomies } from "../../services/dataService";
import { Badge, CompanyAvatar } from "../../components/ui/Primitives";
import { VerificationStatusBadge } from "./CompanyDirectoryPage";

const MOROCCO_CENTER = [31.7917, -7.0926];
const MOROCCO_DEFAULT_ZOOM = 6;

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export default function CompaniesMapPage() {
  const { role } = useAuth();
  const { lang, t } = useLanguage();
  const { filters, setFilters, resetFilters } = useDirectoryFilters();

  const [companies, setCompanies] = useState([]);
  const [taxonomies, setTaxonomies] = useState({ regions: [], cities: [], sectors: [] });
  const [loading, setLoading] = useState(true);
  const [showUnmapped, setShowUnmapped] = useState(false);

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const clusterGroupRef = useRef(null);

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

  // STRICT RULE: Render markers ONLY for companies with verified coordinates.
  const mappedCompanies = useMemo(
    () =>
      filtered.filter(
        (c) =>
          c.coordinates_verified === true &&
          typeof c.lat === "number" &&
          typeof c.lng === "number" &&
          Number.isFinite(c.lat) &&
          Number.isFinite(c.lng)
      ),
    [filtered]
  );

  const unmappedCompanies = useMemo(
    () =>
      filtered.filter(
        (c) =>
          !(
            c.coordinates_verified === true &&
            typeof c.lat === "number" &&
            typeof c.lng === "number"
          )
      ),
    [filtered]
  );

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: MOROCCO_CENTER,
      zoom: MOROCCO_DEFAULT_ZOOM,
      minZoom: 4,
      maxZoom: 18,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const clusterGroup = new MarkerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 48,
      iconCreateFunction: (cluster) => {
        const count = cluster.getChildCount();
        return L.divIcon({
          html: `<div class="estage-cluster-badge" style="width:38px;height:38px;">${count}</div>`,
          className: "",
          iconSize: L.point(38, 38),
        });
      },
    });

    map.addLayer(clusterGroup);
    mapInstanceRef.current = map;
    clusterGroupRef.current = clusterGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      clusterGroupRef.current = null;
    };
  }, []);

  // Sync markers whenever filtered mapped companies change
  useEffect(() => {
    const cluster = clusterGroupRef.current;
    const map = mapInstanceRef.current;
    if (!cluster || !map) return;

    cluster.clearLayers();

    mappedCompanies.forEach((company) => {
      const color = getCompanySectorColor(company, taxonomies.sectors);
      const status = getCompanyVerificationStatus(company);
      const isVerified = status === "verified";

      const markerIcon = L.divIcon({
        className: "",
        html: `<div style="width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:11px;">${escapeHtml(
          (company.name || "C").slice(0, 1).toUpperCase()
        )}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const marker = L.marker([company.lat, company.lng], { icon: markerIcon });

      const badgeHtml = isVerified
        ? `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#ecfdf5;color:#047857;font-weight:700;font-size:11px;">Verified</span>`
        : status === "pending_verification"
        ? `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fffbeb;color:#b45309;font-weight:700;font-size:11px;">Pending Verification</span>`
        : `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#f1f5f9;color:#475569;font-weight:700;font-size:11px;">Unverified</span>`;

      const profileHref =
        role === "student" ? `/student/companies/${company.id}` : `/directory`;

      const popupHtml = `
        <div style="min-width:230px;max-width:280px;font-family:Inter,sans-serif;line-height:1.45;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
            ${
              company.logo_url
                ? `<img src="${escapeHtml(company.logo_url)}" alt="" style="width:36px;height:36px;border-radius:8px;object-fit:cover;" />`
                : `<div style="width:36px;height:36px;border-radius:8px;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;">${escapeHtml(
                    (company.name || "E").slice(0, 2).toUpperCase()
                  )}</div>`
            }
            <div>
              <div style="font-weight:800;font-size:14px;">${escapeHtml(company.name)}</div>
              <div style="font-size:11px;opacity:0.75;">${escapeHtml(company.industry)}</div>
            </div>
          </div>
          <div style="margin-bottom:6px;">${badgeHtml}</div>
          <div style="font-size:12px;margin-bottom:4px;"><strong>${escapeHtml(company.city)}</strong>${
        company.region ? ` · ${escapeHtml(company.region)}` : ""
      }</div>
          ${
            company.address
              ? `<div style="font-size:11px;opacity:0.8;margin-bottom:6px;">${escapeHtml(company.address)}</div>`
              : ""
          }
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(148,163,184,0.25);">
            ${
              company.website
                ? `<a href="${escapeHtml(company.website)}" target="_blank" rel="noopener noreferrer" style="color:#6d28d9;font-weight:600;font-size:12px;text-decoration:underline;">Website</a>`
                : ""
            }
            <a href="${escapeHtml(profileHref)}" style="color:#2563eb;font-weight:700;font-size:12px;text-decoration:underline;">View Profile →</a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      cluster.addLayer(marker);
    });

    if (mappedCompanies.length > 0) {
      const bounds = L.latLngBounds(mappedCompanies.map((c) => [c.lat, c.lng]));
      map.fitBounds(bounds, { padding: [45, 45], maxZoom: 12 });
    } else {
      map.setView(MOROCCO_CENTER, MOROCCO_DEFAULT_ZOOM);
    }
  }, [mappedCompanies, taxonomies.sectors, role]);

  const resetView = () => {
    mapInstanceRef.current?.setView(MOROCCO_CENTER, MOROCCO_DEFAULT_ZOOM);
  };

  const getRegionLabel = (r) =>
    lang === "ar" ? r.name_ar : lang === "fr" ? r.name_fr : r.name_en;

  const getSectorLabel = (s) =>
    lang === "ar" ? s.name_ar : lang === "fr" ? s.name_fr : s.name_en;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("map.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("map.subtitle")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={resetView} className="estage-btn-secondary">
            <Compass className="h-4 w-4" />
            <span>Morocco View</span>
          </button>
          <Link to="/directory" className="estage-btn-primary">
            <ListFilter className="h-4 w-4" />
            <span>{t("nav.directory")}</span>
          </Link>
        </div>
      </div>

      {/* Synchronized Filters */}
      <div className="estage-card p-4">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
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
                {c.name}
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

          <select
            value={filters.verificationStatus}
            onChange={(e) =>
              setFilters((f) => ({ ...f, verificationStatus: e.target.value }))
            }
            className="estage-input"
          >
            <option value="">{t("directory.allStatuses")}</option>
            <option value="verified">{t("common.verified")}</option>
            <option value="pending_verification">{t("common.pendingVerification")}</option>
            <option value="unverified">{t("common.unverified")}</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="emerald">
              <MapPin className="h-3.5 w-3.5" />
              {mappedCompanies.length} {t("map.mappedLabel")}
            </Badge>
            <Badge variant="amber">
              <Building2 className="h-3.5 w-3.5" />
              {unmappedCompanies.length} {t("map.unmappedLabel")}
            </Badge>
            <span className="text-slate-400">{t("map.syncNotice")}</span>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="font-semibold text-violet-600 hover:underline dark:text-violet-300"
          >
            {t("common.reset")}
          </button>
        </div>
      </div>

      {/* Map + Sector Legend */}
      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="estage-card overflow-hidden">
          <div
            ref={mapContainerRef}
            className="h-[540px] w-full bg-lavender-100 dark:bg-navy-900"
          />
        </div>

        <aside className="estage-card h-fit space-y-4 p-5">
          <h2 className="font-display text-sm font-bold text-navy-950 dark:text-white">
            {t("map.legendTitle")}
          </h2>
          <div className="space-y-2">
            {taxonomies.sectors.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    sector: f.sector === s.slug ? "" : s.slug,
                  }))
                }
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-xs transition ${
                  filters.sector === s.slug
                    ? "bg-violet-50 font-semibold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"
                    : "hover:bg-lavender-100/70 dark:hover:bg-navy-850"
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-white shadow-sm"
                  style={{ backgroundColor: s.color_hex || "#6D28D9" }}
                />
                <span className="truncate">{getSectorLabel(s)}</span>
              </button>
            ))}
          </div>
        </aside>
      </div>

      {/* Honest Unmapped Companies Disclosure */}
      {!loading && unmappedCompanies.length > 0 && (
        <div className="estage-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {t("map.unmappedBanner", { count: unmappedCompanies.length })}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowUnmapped((s) => !s)}
              className="estage-btn-secondary !px-3 !py-1.5 text-xs"
            >
              {showUnmapped ? "Hide Unmapped List" : `View ${unmappedCompanies.length} Unmapped`}
            </button>
          </div>

          {showUnmapped && (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {unmappedCompanies.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-lavender-200 p-3 text-xs dark:border-navy-700"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CompanyAvatar company={c} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-navy-950 dark:text-white">
                        {c.name}
                      </p>
                      <p className="truncate text-slate-500">
                        {c.city} · {c.industry}
                      </p>
                    </div>
                  </div>
                  <VerificationStatusBadge company={c} t={t} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
