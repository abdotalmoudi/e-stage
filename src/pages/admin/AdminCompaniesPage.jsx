import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, Search, ShieldCheck, XCircle } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { Badge, CompanyAvatar } from "../../components/ui/Primitives";

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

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

  const toggleCompanyVerify = async (c) => {
    if (!supabase) return;
    const next = !c.is_verified;
    await supabase
      .from("companies")
      .update({ is_verified: next })
      .eq("id", c.id);
    setCompanies((prev) =>
      prev.map((item) =>
        item.id === c.id ? { ...item, is_verified: next } : item
      )
    );
  };

  const toggleEmailVerify = async (c) => {
    if (!supabase || !c.official_email) return;
    const next = !c.official_email_verified;
    await supabase
      .from("companies")
      .update({ official_email_verified: next })
      .eq("id", c.id);
    setCompanies((prev) =>
      prev.map((item) =>
        item.id === c.id ? { ...item, official_email_verified: next } : item
      )
    );
  };

  const filtered = companies.filter((c) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      `${c.name} ${c.industry} ${c.city}`.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            Company Verification
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Verify registered partner organizations and validate official recruitment emails.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            placeholder="Search companies..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="estage-input pl-9"
          />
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
                    {c.is_verified ? (
                      <Badge variant="emerald">Verified Partner</Badge>
                    ) : (
                      <Badge variant="amber">Unverified</Badge>
                    )}
                    {c.is_reference_sample && (
                      <Badge variant="neutral">Reference Directory</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {c.industry} · {c.city}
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
                      Email: {c.official_email || "Not provided"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleCompanyVerify(c)}
                  className={
                    c.is_verified
                      ? "estage-btn-secondary !px-3.5 !py-2 text-xs"
                      : "estage-btn-primary !px-3.5 !py-2 text-xs"
                  }
                >
                  {c.is_verified ? (
                    <>
                      <XCircle className="h-3.5 w-3.5 text-rose-500" />
                      Revoke Company
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verify Company
                    </>
                  )}
                </button>

                {c.official_email && (
                  <button
                    type="button"
                    onClick={() => toggleEmailVerify(c)}
                    className="estage-btn-secondary !px-3.5 !py-2 text-xs"
                  >
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        c.official_email_verified
                          ? "text-emerald-600"
                          : "text-slate-400"
                      }`}
                    />
                    {c.official_email_verified
                      ? "Email Verified"
                      : "Verify Email"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
