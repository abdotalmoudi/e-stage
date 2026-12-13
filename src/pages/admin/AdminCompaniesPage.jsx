import { useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  COMPANY_SECTORS,
  MOROCCO_CITIES,
  MOROCCO_REGIONS,
} from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { Badge, CompanyAvatar, Modal } from "../../components/ui/Primitives";
import { VerificationStatusBadge } from "../directory/CompanyDirectoryPage";
import { useLanguage } from "../../context/LanguageContext";

function normalizeName(str) {
  return (str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function extractDomain(urlOrEmail) {
  if (!urlOrEmail) return "";
  try {
    if (urlOrEmail.includes("@")) {
      return urlOrEmail.split("@")[1]?.toLowerCase().replace(/^www\./, "") || "";
    }
    const u = new URL(urlOrEmail.startsWith("http") ? urlOrEmail : `https://${urlOrEmail}`);
    return u.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export default function AdminCompaniesPage() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [companies, setCompanies] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  // Company CRUD Modal
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: "",
    industry: COMPANY_SECTORS[0].en,
    city: "Casablanca",
    region: "Casablanca-Settat",
    address: "",
    lat: "",
    lng: "",
    coordinates_verified: false,
    website: "",
    careers_url: "",
    official_email: "",
    official_phone: "",
    hr_contact_name: "",
    description: "",
    source_reference: "",
    source_url: "",
    logo_url: "",
  });
  const [saving, setSaving] = useState(false);

  // Verification Audit Modal
  const [verifyTarget, setVerifyTarget] = useState(null);
  const [checks, setChecks] = useState({
    websiteOk: false,
    emailDomainOk: false,
    identityOk: false,
    status: "verified",
    notes: "",
  });

  // Bulk Importer Modal
  const [showImport, setShowImport] = useState(false);
  const [importPreview, setImportPreview] = useState([]);
  const [importFeedback, setImportFeedback] = useState("");
  const [importing, setImporting] = useState(false);

  const loadCompanies = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("companies")
      .select("*")
      .order("created_at", { ascending: false });
    setCompanies(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadCompanies();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "",
      industry: COMPANY_SECTORS[0].en,
      city: "Casablanca",
      region: "Casablanca-Settat",
      address: "",
      lat: "",
      lng: "",
      coordinates_verified: false,
      website: "",
      careers_url: "",
      official_email: "",
      official_phone: "",
      hr_contact_name: "",
      description: "",
      source_reference: "",
      source_url: "",
      logo_url: "",
    });
    setShowForm(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      name: c.name || "",
      industry: c.industry || COMPANY_SECTORS[0].en,
      city: c.city || "Casablanca",
      region: c.region || "Casablanca-Settat",
      address: c.address || "",
      lat: c.lat ?? "",
      lng: c.lng ?? "",
      coordinates_verified: Boolean(c.coordinates_verified),
      website: c.website || "",
      careers_url: c.careers_url || "",
      official_email: c.official_email || "",
      official_phone: c.official_phone || "",
      hr_contact_name: c.hr_contact_name || "",
      description: c.description || "",
      source_reference: c.source_reference || "",
      source_url: c.source_url || "",
      logo_url: c.logo_url || "",
    });
    setShowForm(true);
  };

  const handleSaveCompany = async (e) => {
    e.preventDefault();
    if (!supabase || !form.name.trim()) return;
    setSaving(true);

    const parsedLat = form.lat !== "" ? Number(form.lat) : null;
    const parsedLng = form.lng !== "" ? Number(form.lng) : null;
    const validCoords =
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      form.coordinates_verified;

    const payload = {
      name: form.name.trim(),
      industry: form.industry,
      city: form.city,
      region: form.region,
      cities: editing?.cities?.length ? editing.cities : [form.city],
      address: form.address.trim() || null,
      lat: validCoords ? parsedLat : null,
      lng: validCoords ? parsedLng : null,
      coordinates_verified: validCoords,
      website: form.website.trim() || "",
      careers_url: form.careers_url.trim() || null,
      official_email: form.official_email.trim() || null,
      official_phone: form.official_phone.trim() || null,
      hr_contact_name: form.hr_contact_name.trim() || "Talent Acquisition Team",
      description: form.description.trim(),
      source_reference: form.source_reference.trim() || null,
      source_url: form.source_url.trim() || null,
      logo_url: form.logo_url.trim() || "",
    };

    if (editing) {
      await supabase.from("companies").update(payload).eq("id", editing.id);
    } else {
      const slug =
        form.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") +
        "-" +
        Date.now().toString(36).slice(-4);
      await supabase.from("companies").insert({
        ...payload,
        slug,
        verification_status: "unverified",
        is_verified: false,
      });
    }

    setSaving(false);
    setShowForm(false);
    loadCompanies();
  };

  const handleDeleteCompany = async (id) => {
    if (!supabase) return;
    await supabase.from("companies").delete().eq("id", id);
    setCompanies((prev) => prev.filter((c) => c.id !== id));
  };

  const openVerifyModal = (c) => {
    setVerifyTarget(c);
    setChecks({
      websiteOk: Boolean(c.website),
      emailDomainOk: Boolean(c.official_email_verified),
      identityOk: Boolean(c.is_verified),
      status: c.verification_status || (c.is_verified ? "verified" : "pending_verification"),
      notes: c.verification_notes || "",
    });
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    if (!supabase || !verifyTarget) return;

    const isVerified = checks.status === "verified";
    const patch = {
      verification_status: checks.status,
      is_verified: isVerified,
      official_email_verified: checks.emailDomainOk && Boolean(verifyTarget.official_email),
      verified_at: isVerified ? new Date().toISOString() : null,
      verified_by: isVerified ? user?.id : null,
      verification_notes: checks.notes.trim(),
    };

    await supabase.from("companies").update(patch).eq("id", verifyTarget.id);

    await supabase.from("company_verifications").insert({
      company_id: verifyTarget.id,
      check_website_ok: checks.websiteOk,
      check_email_domain_ok: checks.emailDomainOk,
      check_identity_ok: checks.identityOk,
      verification_status: checks.status,
      notes: checks.notes.trim(),
      reviewed_by: user?.id || null,
    });

    // Keep RLS-gated recruitment contacts synced
    if (verifyTarget.official_email) {
      await supabase.from("company_recruitment_contacts").upsert({
        company_id: verifyTarget.id,
        recruitment_email: verifyTarget.official_email,
        hr_contact_name: verifyTarget.hr_contact_name || "",
        hr_phone: verifyTarget.official_phone || "",
        careers_url: verifyTarget.careers_url || verifyTarget.website || "",
        is_verified: patch.official_email_verified,
      });
    }

    setVerifyTarget(null);
    loadCompanies();
  };

  // Bulk CSV / JSON Parser & Duplicate Detector
  const handleBulkFile = async (file) => {
    if (!file) return;
    setImportFeedback("");
    setImportPreview([]);

    const existingNames = new Set(companies.map((c) => normalizeName(c.name)));
    const existingDomains = new Set(
      companies.map((c) => extractDomain(c.website)).filter(Boolean)
    );

    const processRows = (rows) => {
      const seenNames = new Set();
      const normalized = rows
        .filter((r) => r && (r.name || r.company_name))
        .map((r, idx) => {
          const name = String(r.name || r.company_name || "").trim();
          const website = String(r.website || "").trim();
          const normN = normalizeName(name);
          const domain = extractDomain(website);
          const isDup =
            existingNames.has(normN) ||
            seenNames.has(normN) ||
            (domain && existingDomains.has(domain));
          seenNames.add(normN);

          const lat = r.lat !== undefined && r.lat !== "" ? Number(r.lat) : null;
          const lng = r.lng !== undefined && r.lng !== "" ? Number(r.lng) : null;
          const coordsOk = Number.isFinite(lat) && Number.isFinite(lng) && String(r.coordinates_verified).toLowerCase() === "true";

          return {
            _row: idx + 1,
            isDuplicate: Boolean(isDup),
            name,
            industry: String(r.industry || r.sector || "Other Professional Sectors").trim(),
            city: String(r.city || "Casablanca").trim(),
            region: String(r.region || "Casablanca-Settat").trim(),
            address: r.address ? String(r.address).trim() : null,
            lat: coordsOk ? lat : null,
            lng: coordsOk ? lng : null,
            coordinates_verified: coordsOk,
            website,
            official_email: r.official_email ? String(r.official_email).trim() : null,
            official_phone: r.official_phone ? String(r.official_phone).trim() : null,
            description: String(r.description || "").trim(),
            source_reference: r.source_reference ? String(r.source_reference).trim() : "Admin Bulk Import",
            source_url: r.source_url ? String(r.source_url).trim() : website || null,
          };
        });

      setImportPreview(normalized);
    };

    if (file.name.toLowerCase().endsWith(".json")) {
      try {
        const txt = await file.text();
        const json = JSON.parse(txt);
        processRows(Array.isArray(json) ? json : []);
      } catch (err) {
        setImportFeedback(`Invalid JSON file: ${err.message}`);
      }
    } else {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (res) => processRows(res.data || []),
        error: (err) => setImportFeedback(`CSV parse error: ${err.message}`),
      });
    }
  };

  const handleConfirmImport = async () => {
    if (!supabase) return;
    const validRows = importPreview.filter((r) => !r.isDuplicate && r.name);
    if (validRows.length === 0) {
      return setImportFeedback("No non-duplicate rows to import.");
    }
    setImporting(true);

    const toInsert = validRows.map((r, i) => ({
      name: r.name,
      slug:
        r.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "") +
        "-" +
        Date.now().toString(36) +
        i,
      industry: r.industry,
      city: r.city,
      region: r.region,
      cities: [r.city],
      address: r.address,
      lat: r.lat,
      lng: r.lng,
      coordinates_verified: r.coordinates_verified,
      website: r.website,
      official_email: r.official_email,
      official_email_verified: false,
      official_phone: r.official_phone,
      description: r.description,
      source_reference: r.source_reference,
      source_url: r.source_url,
      is_verified: false,
      verification_status: "unverified",
    }));

    const { error } = await supabase.from("companies").insert(toInsert);
    setImporting(false);
    if (error) {
      setImportFeedback(`Import failed: ${error.message}`);
    } else {
      setImportFeedback(`Successfully imported ${toInsert.length} companies.`);
      setImportPreview([]);
      loadCompanies();
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return companies.filter((c) => {
      if (q && !`${c.name} ${c.industry} ${c.city} ${c.region || ""}`.toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter !== "all") {
        const st = c.verification_status || (c.is_verified ? "verified" : "unverified");
        if (st !== statusFilter) return false;
      }
      return true;
    });
  }, [companies, query, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            Company Trust, Verification & Directory Admin
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Audit company verification checks, manage directory records, and bulk-import verified organizations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowImport(true)}
            className="estage-btn-secondary"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Bulk Import CSV/JSON</span>
          </button>
          <button type="button" onClick={openCreate} className="estage-btn-primary">
            <Plus className="h-4 w-4" />
            <span>Add Company</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="estage-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-slate-400" />
          <input
            placeholder="Search companies..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="estage-input ps-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "pending_verification", "verified", "unverified"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-violet-600 text-white"
                  : "border border-lavender-200 bg-white text-slate-600 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
              }`}
            >
              {st === "all" ? `All (${companies.length})` : st.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {!loading && (
        <div className="space-y-3">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="estage-card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
            >
              <div className="flex items-start gap-3.5">
                <CompanyAvatar company={c} />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
                      {c.name}
                    </h2>
                    <VerificationStatusBadge company={c} t={t} />
                    {c.coordinates_verified && (
                      <Badge variant="blue">
                        <MapPin className="h-3 w-3" /> Verified GPS
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {c.industry} · {c.city}
                    {c.region ? ` (${c.region})` : ""}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                    {c.website && (
                      <a
                        href={c.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:underline dark:text-violet-300"
                      >
                        {c.website} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    <span className="font-mono text-slate-600 dark:text-slate-300">
                      Email: {c.official_email || "NULL"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openVerifyModal(c)}
                  className="estage-btn-primary !px-3.5 !py-2 text-xs"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Audit & Verify
                </button>
                <button
                  type="button"
                  onClick={() => openEdit(c)}
                  className="estage-btn-secondary !px-3.5 !py-2 text-xs"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCompany(c.id)}
                  className="estage-btn-ghost !px-2.5 !py-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Company CRUD Modal */}
      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? `Edit ${editing.name}` : "Add Verified Directory Company"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSaveCompany} className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Official Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="estage-input"
                required
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Sector</label>
              <select
                value={form.industry}
                onChange={(e) => setForm({ ...form, industry: e.target.value })}
                className="estage-input"
              >
                {COMPANY_SECTORS.map((s) => (
                  <option key={s.slug} value={s.en}>
                    {s.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Region</label>
              <select
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                className="estage-input"
              >
                {MOROCCO_REGIONS.map((r) => (
                  <option key={r.code} value={r.en}>
                    {r.en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">City</label>
              <select
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="estage-input"
              >
                {MOROCCO_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">Public Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="estage-input"
              placeholder="Leave blank if unavailable"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block font-semibold">Verified Latitude</label>
              <input
                type="number"
                step="any"
                value={form.lat}
                onChange={(e) => setForm({ ...form, lat: e.target.value })}
                className="estage-input"
                placeholder="e.g. 33.5755"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Verified Longitude</label>
              <input
                type="number"
                step="any"
                value={form.lng}
                onChange={(e) => setForm({ ...form, lng: e.target.value })}
                className="estage-input"
                placeholder="e.g. -7.6572"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={form.coordinates_verified}
                  onChange={(e) =>
                    setForm({ ...form, coordinates_verified: e.target.checked })
                  }
                />
                Coordinates Verified
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Official Website</label>
              <input
                type="url"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="estage-input"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Official Recruitment Email</label>
              <input
                type="email"
                value={form.official_email}
                onChange={(e) => setForm({ ...form, official_email: e.target.value })}
                className="estage-input"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Logo URL</label>
              <input
                type="url"
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                className="estage-input"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Data Source Reference</label>
              <input
                value={form.source_reference}
                onChange={(e) => setForm({ ...form, source_reference: e.target.value })}
                className="estage-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold">Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="estage-input"
            />
          </div>

          <button type="submit" disabled={saving} className="estage-btn-primary w-full">
            {saving ? "Saving..." : "Save Company Record"}
          </button>
        </form>
      </Modal>

      {/* Verification Audit Modal */}
      <Modal
        open={Boolean(verifyTarget)}
        onClose={() => setVerifyTarget(null)}
        title={`Trust & Verification Audit — ${verifyTarget?.name || ""}`}
      >
        <form onSubmit={handleSubmitVerification} className="space-y-4 text-xs">
          <div className="space-y-2.5 rounded-2xl bg-lavender-50 p-4 dark:bg-navy-850">
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={checks.websiteOk}
                onChange={(e) => setChecks({ ...checks, websiteOk: e.target.checked })}
              />
              Official Website Verified ({verifyTarget?.website || "None"})
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={checks.emailDomainOk}
                onChange={(e) =>
                  setChecks({ ...checks, emailDomainOk: e.target.checked })
                }
              />
              Professional Email Domain Verified ({verifyTarget?.official_email || "None"})
            </label>
            <label className="flex items-center gap-2 font-semibold">
              <input
                type="checkbox"
                checked={checks.identityOk}
                onChange={(e) => setChecks({ ...checks, identityOk: e.target.checked })}
              />
              Company Legal/Public Identity Verified
            </label>
          </div>

          <div>
            <label className="mb-1 block font-semibold">Verification Status</label>
            <select
              value={checks.status}
              onChange={(e) => setChecks({ ...checks, status: e.target.value })}
              className="estage-input"
            >
              <option value="verified">Verified</option>
              <option value="pending_verification">Pending Verification</option>
              <option value="unverified">Unverified</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block font-semibold">Audit Notes</label>
            <textarea
              rows={3}
              value={checks.notes}
              onChange={(e) => setChecks({ ...checks, notes: e.target.value })}
              placeholder="Document verification evidence or missing requirements..."
              className="estage-input"
            />
          </div>

          <button type="submit" className="estage-btn-primary w-full">
            <CheckCircle2 className="h-4 w-4" />
            Save Audit Decision
          </button>
        </form>
      </Modal>

      {/* Bulk Importer Modal */}
      <Modal
        open={showImport}
        onClose={() => setShowImport(false)}
        title="Bulk Company Importer (CSV / JSON)"
        subtitle="Validates fields, skips duplicates by normalized name or website domain, and imports strictly unverified until audited."
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-dashed border-violet-300 bg-lavender-50 p-5 text-center dark:border-navy-700 dark:bg-navy-850">
            <Upload className="mx-auto mb-2 h-6 w-6 text-violet-600" />
            <p className="font-semibold text-navy-950 dark:text-white">
              Select a `.csv` or `.json` file
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Columns: name, industry, city, region, address, lat, lng, coordinates_verified, website, official_email, description, source_reference
            </p>
            <input
              type="file"
              accept=".csv,.json"
              onChange={(e) => handleBulkFile(e.target.files?.[0])}
              className="mt-3 text-xs"
            />
          </div>

          {importFeedback && (
            <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-blue-900">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{importFeedback}</span>
            </div>
          )}

          {importPreview.length > 0 && (
            <>
              <div className="flex items-center justify-between">
                <span>
                  Parsed {importPreview.length} rows ·{" "}
                  <strong>
                    {importPreview.filter((r) => !r.isDuplicate).length} ready
                  </strong>{" "}
                  · {importPreview.filter((r) => r.isDuplicate).length} duplicate(s) skipped
                </span>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={importing}
                  className="estage-btn-primary !py-2 text-xs"
                >
                  {importing ? "Importing..." : "Import Valid Records"}
                </button>
              </div>

              <div className="max-h-60 overflow-auto rounded-xl border border-lavender-200 dark:border-navy-700">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-lavender-50 dark:bg-navy-850">
                    <tr>
                      <th className="p-2">Name</th>
                      <th className="p-2">City / Region</th>
                      <th className="p-2">Domain</th>
                      <th className="p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-lavender-100 dark:divide-navy-800">
                    {importPreview.map((r) => (
                      <tr key={r._row}>
                        <td className="p-2 font-semibold">{r.name}</td>
                        <td className="p-2">
                          {r.city} · {r.region}
                        </td>
                        <td className="p-2">{extractDomain(r.website) || "—"}</td>
                        <td className="p-2">
                          {r.isDuplicate ? (
                            <Badge variant="amber">Duplicate (Skipped)</Badge>
                          ) : (
                            <Badge variant="emerald">Ready</Badge>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
