import { useEffect, useState } from "react";
import { Layers, MapPin, Plus } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useLanguage } from "../../context/LanguageContext";
import { fetchTaxonomies } from "../../services/dataService";
import { Badge } from "../../components/ui/Primitives";

export default function AdminTaxonomiesPage() {
  const { t } = useLanguage();
  const [tax, setTax] = useState({ regions: [], cities: [], sectors: [] });
  const [cityForm, setCityForm] = useState({ name: "", regionId: "" });
  const [sectorForm, setSectorForm] = useState({
    name_en: "",
    name_fr: "",
    name_ar: "",
    color_hex: "#6D28D9",
  });

  const load = () => fetchTaxonomies().then(setTax);

  useEffect(() => {
    load();
  }, []);

  const addCity = async (e) => {
    e.preventDefault();
    if (!supabase || !cityForm.name.trim()) return;
    await supabase.from("cities").insert({
      name: cityForm.name.trim(),
      name_fr: cityForm.name.trim(),
      name_ar: cityForm.name.trim(),
      region_id: cityForm.regionId || null,
    });
    setCityForm({ name: "", regionId: "" });
    load();
  };

  const addSector = async (e) => {
    e.preventDefault();
    if (!supabase || !sectorForm.name_en.trim()) return;
    const slug = sectorForm.name_en
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    await supabase.from("sectors").insert({
      slug,
      name_en: sectorForm.name_en.trim(),
      name_fr: sectorForm.name_fr.trim() || sectorForm.name_en.trim(),
      name_ar: sectorForm.name_ar.trim() || sectorForm.name_en.trim(),
      color_hex: sectorForm.color_hex,
    });
    setSectorForm({ name_en: "", name_fr: "", name_ar: "", color_hex: "#6D28D9" });
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
          {t("admin.taxonomiesTitle")}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t("admin.taxonomiesSubtitle")}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="estage-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <MapPin className="h-4 w-4 text-violet-600" />
            Moroccan Cities ({tax.cities.length})
          </h2>

          <form onSubmit={addCity} className="flex flex-wrap gap-2 text-xs">
            <input
              value={cityForm.name}
              onChange={(e) => setCityForm({ ...cityForm, name: e.target.value })}
              placeholder="City name..."
              className="estage-input min-w-0 flex-1"
              required
            />
            <select
              value={cityForm.regionId}
              onChange={(e) => setCityForm({ ...cityForm, regionId: e.target.value })}
              className="estage-input !w-auto"
            >
              <option value="">Select Region</option>
              {tax.regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name_en}
                </option>
              ))}
            </select>
            <button type="submit" className="estage-btn-primary !px-3">
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {tax.cities.map((c) => (
              <Badge key={c.name} variant="neutral">
                {c.name}
              </Badge>
            ))}
          </div>
        </div>

        <div className="estage-card p-6 space-y-4">
          <h2 className="flex items-center gap-2 font-display text-base font-bold">
            <Layers className="h-4 w-4 text-blue-600" />
            Sectors ({tax.sectors.length})
          </h2>

          <form onSubmit={addSector} className="grid gap-2 text-xs sm:grid-cols-2">
            <input
              value={sectorForm.name_en}
              onChange={(e) => setSectorForm({ ...sectorForm, name_en: e.target.value })}
              placeholder="Sector (EN) *"
              className="estage-input"
              required
            />
            <input
              value={sectorForm.name_fr}
              onChange={(e) => setSectorForm({ ...sectorForm, name_fr: e.target.value })}
              placeholder="Secteur (FR)"
              className="estage-input"
            />
            <input
              value={sectorForm.name_ar}
              onChange={(e) => setSectorForm({ ...sectorForm, name_ar: e.target.value })}
              placeholder="القطاع (AR)"
              className="estage-input"
            />
            <div className="flex gap-2">
              <input
                type="color"
                value={sectorForm.color_hex}
                onChange={(e) =>
                  setSectorForm({ ...sectorForm, color_hex: e.target.value })
                }
                className="h-10 w-14 rounded-xl border border-lavender-200 p-1"
              />
              <button type="submit" className="estage-btn-primary flex-1">
                <Plus className="h-4 w-4" /> Add Sector
              </button>
            </div>
          </form>

          <div className="flex flex-wrap gap-2">
            {tax.sectors.map((s) => (
              <span
                key={s.slug}
                className="inline-flex items-center gap-1.5 rounded-full border border-lavender-200 px-3 py-1 text-xs font-semibold dark:border-navy-700"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: s.color_hex || "#6D28D9" }}
                />
                {s.name_en}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
