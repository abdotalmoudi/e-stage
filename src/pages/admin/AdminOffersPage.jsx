import { useEffect, useState } from "react";
import { Briefcase, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useLanguage } from "../../context/LanguageContext";
import { INTERNSHIP_TYPES } from "../../data/constants";
import { Badge, EmptyState } from "../../components/ui/Primitives";

export default function AdminOffersPage() {
  const { t } = useLanguage();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadOffers = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("internship_offers")
      .select("*, company:companies(name, city)")
      .order("created_at", { ascending: false });
    setOffers(data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadOffers();
  }, []);

  const updateStatus = async (id, status) => {
    if (!supabase) return;
    await supabase.from("internship_offers").update({ status }).eq("id", id);
    setOffers((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status } : o))
    );
  };

  const deleteOffer = async (id) => {
    if (!supabase) return;
    await supabase.from("internship_offers").delete().eq("id", id);
    setOffers((prev) => prev.filter((o) => o.id !== id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
          {t("admin.offersTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t("admin.offersSubtitle")}
        </p>
      </div>

      {!loading && offers.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No internship offers published"
          description="Offers created by registered companies will appear here for administration."
        />
      ) : (
        <div className="space-y-3">
          {offers.map((o) => (
            <div
              key={o.id}
              className="estage-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
                    {o.title}
                  </h2>
                  <Badge variant="violet">
                    {INTERNSHIP_TYPES[o.internship_type]?.shortLabel}
                  </Badge>
                  <Badge
                    variant={
                      o.status === "active"
                        ? "emerald"
                        : o.status === "paused"
                        ? "amber"
                        : "rose"
                    }
                  >
                    {o.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {o.company?.name} · {o.study_field} · {o.city}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={o.status}
                  onChange={(e) => updateStatus(o.id, e.target.value)}
                  className="estage-input !w-auto !py-1.5 text-xs"
                >
                  <option value="active">active</option>
                  <option value="paused">paused</option>
                  <option value="closed">closed</option>
                </select>
                <button
                  type="button"
                  onClick={() => deleteOffer(o.id)}
                  className="estage-btn-ghost text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
