import { Sparkles } from "lucide-react";

export function BrandLogo({ size = "md", showTagline = false, light = false }) {
  const sizes = {
    sm: { box: "h-8 w-8 rounded-xl text-sm", text: "text-lg" },
    md: { box: "h-10 w-10 rounded-xl text-base", text: "text-xl" },
    lg: { box: "h-12 w-12 rounded-2xl text-lg", text: "text-2xl" },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`relative flex shrink-0 items-center justify-center bg-gradient-to-br from-violet-600 via-violet-700 to-blue-600 font-display font-extrabold text-white shadow-glow ${s.box}`}
      >
        <span>E</span>
        <Sparkles className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-white p-0.5 text-violet-600 shadow-sm dark:bg-navy-900 dark:text-violet-300" />
      </div>
      <div className="leading-tight">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-display font-extrabold tracking-tight ${s.text} ${
              light ? "text-white" : "text-navy-950 dark:text-white"
            }`}
          >
            E-Stage
          </span>
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
            MA
          </span>
        </div>
        {showTagline && (
          <p
            className={`text-xs ${
              light ? "text-lavender-200/90" : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Smart Moroccan Internship Matching
          </p>
        )}
      </div>
    </div>
  );
}
