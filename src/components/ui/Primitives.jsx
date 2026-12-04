import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

export function Badge({ children, variant = "violet", className = "" }) {
  const styles = {
    violet:
      "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
    emerald:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    amber:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
    neutral:
      "bg-lavender-100 text-slate-700 dark:bg-navy-800 dark:text-slate-300",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[variant] || styles.violet
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function StatCard({ icon: Icon, label, value, hint, accent = "violet" }) {
  const iconBg = {
    violet:
      "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300",
    emerald:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300",
    amber:
      "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="estage-card p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className="mt-2 font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {value}
          </p>
          {hint && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {hint}
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              iconBg[accent] || iconBg.violet
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </motion.div>
  );
}

export function ProgressRing({ score = 0, size = 64, strokeWidth = 6 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 75
      ? "#6D28D9"
      : clamped >= 50
      ? "#3B82F6"
      : "#94A3B8";

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-lavender-200 dark:text-navy-700"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute font-display text-xs font-extrabold text-navy-950 dark:text-white">
        {clamped}%
      </span>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="estage-card flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender-100 text-violet-600 dark:bg-navy-800 dark:text-violet-300">
          <Icon className="h-7 w-7" />
        </div>
      )}
      <h3 className="font-display text-lg font-bold text-navy-950 dark:text-white">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="estage-card animate-pulse p-5">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 rounded-xl bg-lavender-200 dark:bg-navy-700" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-1/3 rounded bg-lavender-200 dark:bg-navy-700" />
          <div className="h-3 w-1/2 rounded bg-lavender-100 dark:bg-navy-800" />
        </div>
      </div>
      <div className="mt-4 h-3 w-full rounded bg-lavender-100 dark:bg-navy-800" />
      <div className="mt-2 h-3 w-4/5 rounded bg-lavender-100 dark:bg-navy-800" />
    </div>
  );
}

export function Modal({ open, onClose, title, subtitle, maxWidth = "max-w-2xl", children }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy-950/60 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className={`relative my-auto w-full ${maxWidth} rounded-3xl border border-lavender-200 bg-white p-6 shadow-2xl dark:border-navy-700 dark:bg-navy-900 sm:p-8`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                {title && (
                  <h2 className="font-display text-xl font-bold text-navy-950 dark:text-white">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-xl p-2 text-slate-400 transition hover:bg-lavender-100 hover:text-navy-900 dark:hover:bg-navy-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function CompanyAvatar({ company, size = "md" }) {
  const sizes = {
    sm: "h-10 w-10 text-xs rounded-xl",
    md: "h-12 w-12 text-sm rounded-xl",
    lg: "h-16 w-16 text-lg rounded-2xl",
  };
  const cls = sizes[size] || sizes.md;

  if (company?.logo_url) {
    return (
      <img
        src={company.logo_url}
        alt={company.name}
        className={`shrink-0 border border-lavender-200 object-cover dark:border-navy-700 ${cls}`}
      />
    );
  }

  const initials = (company?.name || "ES")
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-violet-600 to-blue-600 font-display font-bold text-white shadow-sm ${cls}`}
    >
      {initials}
    </div>
  );
}
