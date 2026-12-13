import { createContext, useContext, useState } from "react";

const DirectoryFilterContext = createContext(null);

const DEFAULT_FILTERS = {
  q: "",
  region: "",
  city: "",
  sector: "",
  verificationStatus: "",
};

export function DirectoryFilterProvider({ children }) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const resetFilters = () => setFilters(DEFAULT_FILTERS);

  return (
    <DirectoryFilterContext.Provider
      value={{ filters, setFilters, resetFilters }}
    >
      {children}
    </DirectoryFilterContext.Provider>
  );
}

export function useDirectoryFilters() {
  const ctx = useContext(DirectoryFilterContext);
  if (!ctx) {
    throw new Error("useDirectoryFilters must be used inside DirectoryFilterProvider");
  }
  return ctx;
}

export function getCompanyVerificationStatus(company) {
  if (!company) return "unverified";
  if (company.verification_status) return company.verification_status;
  return company.is_verified ? "verified" : "unverified";
}

export function getCompanySectorColor(company, sectors = []) {
  const slug = company?.sector?.slug || company?.sector_slug || "";
  const match = sectors.find(
    (s) => s.slug === slug || s.name_en?.toLowerCase() === (company?.industry || "").toLowerCase()
  );
  return match?.color_hex || match?.color || "#6D28D9";
}

export function filterDirectoryCompanies(companies = [], filters = {}) {
  const q = (filters.q || "").trim().toLowerCase();
  return companies.filter((c) => {
    if (q) {
      const hay = `${c.name || ""} ${c.industry || ""} ${c.city || ""} ${c.region || ""} ${c.address || ""} ${(c.required_skills || []).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (filters.region) {
      const reg = c.region_obj?.name_en || c.region || "";
      if (reg !== filters.region) return false;
    }

    if (filters.city) {
      const cities = [c.city, ...(c.cities || [])].filter(Boolean);
      if (!cities.includes(filters.city)) return false;
    }

    if (filters.sector) {
      const sectorSlug = c.sector?.slug || c.sector_slug || "";
      const sectorName = c.sector?.name_en || c.industry || "";
      if (sectorSlug !== filters.sector && sectorName !== filters.sector) {
        return false;
      }
    }

    if (filters.verificationStatus) {
      if (getCompanyVerificationStatus(c) !== filters.verificationStatus) {
        return false;
      }
    }

    return true;
  });
}
