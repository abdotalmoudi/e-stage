import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { TRANSLATIONS } from "../i18n/translations";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

const LanguageContext = createContext(null);

function resolvePath(obj, path) {
  return path.split(".").reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : null), obj);
}

export function LanguageProvider({ children }) {
  const { user } = useAuth();
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem("estage_lang");
      if (saved === "fr" || saved === "ar" || saved === "en") return saved;
      return "en";
    } catch {
      return "en";
    }
  });

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem("estage_lang", lang);
    } catch {
      // ignore
    }
  }, [lang, dir]);

  // Load persisted language preference from Supabase when signed in
  useEffect(() => {
    if (!supabase || !user?.id) return;
    supabase
      .from("user_preferences")
      .select("language")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.language && ["fr", "ar", "en"].includes(data.language)) {
          setLangState(data.language);
        }
      });
  }, [user?.id]);

  const setLang = useCallback(
    async (nextLang) => {
      if (!["fr", "ar", "en"].includes(nextLang)) return;
      setLangState(nextLang);
      if (supabase && user?.id) {
        await supabase.from("user_preferences").upsert({
          user_id: user.id,
          language: nextLang,
        });
      }
    },
    [user?.id]
  );

  const t = useCallback(
    (key, vars = null) => {
      const dict = TRANSLATIONS[lang] || TRANSLATIONS.en;
      let val = resolvePath(dict, key) || resolvePath(TRANSLATIONS.en, key) || key;
      if (vars && typeof val === "string") {
        Object.entries(vars).forEach(([k, v]) => {
          val = val.replaceAll(`{${k}}`, String(v));
        });
      }
      return val;
    },
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, dir, isRtl: dir === "rtl", t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
