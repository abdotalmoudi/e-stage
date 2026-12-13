import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("estage_theme");
      if (saved === "dark") return true;
      if (saved === "light") return false;
      return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches || false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("estage_theme", dark ? "dark" : "light");
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  const toggleTheme = async () => {
    const nextDark = !dark;
    setDark(nextDark);
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      if (data?.user?.id) {
        await supabase.from("user_preferences").upsert({
          user_id: data.user.id,
          theme: nextDark ? "dark" : "light",
        });
      }
    }
  };

  return (
    <ThemeContext.Provider value={{ dark, setDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
