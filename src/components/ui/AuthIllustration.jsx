import { motion } from "framer-motion";
import { CheckCircle2, FileCheck2, Sparkles, Building2 } from "lucide-react";

export function AuthIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-md py-4">
      {/* Main architectural illustration card */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative overflow-hidden rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-xl shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/15 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">CV & Profile Analyzer</p>
              <p className="text-xs text-lavender-200/80">Real PDF extraction & scoring</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-xs font-semibold text-emerald-200">
            Verified CV
          </span>
        </div>

        {/* Visual skill & matching graph SVG */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="col-span-2 space-y-2.5 rounded-2xl bg-white/10 p-3.5">
            <div className="flex items-center justify-between text-xs text-lavender-100">
              <span>Skill Compatibility</span>
              <span className="font-bold text-white">92%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/15">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "92%" }}
                transition={{ duration: 1.1, delay: 0.3 }}
                className="h-full rounded-full bg-gradient-to-r from-lavender-300 via-white to-blue-300"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {["React", "Python", "SQL", "French C1"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl bg-white/10 p-3 text-center">
            <svg viewBox="0 0 64 64" className="h-14 w-14">
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="6"
              />
              <motion.circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="#DDD6FE"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="163"
                initial={{ strokeDashoffset: 163 }}
                animate={{ strokeDashoffset: 18 }}
                transition={{ duration: 1.2, delay: 0.3 }}
                transform="rotate(-90 32 32)"
              />
              <text
                x="32"
                y="36"
                textAnchor="middle"
                className="fill-white text-[13px] font-bold"
              >
                89%
              </text>
            </svg>
            <span className="mt-1 text-[11px] font-medium text-lavender-100">
              PFE Match
            </span>
          </div>
        </div>

        {/* Floating company preview rows */}
        <div className="mt-4 space-y-2.5">
          {[
            { name: "Capgemini Morocco", city: "Casablanca · PFE", score: "94%" },
            { name: "OCP Group", city: "Benguerir · Technical", score: "88%" },
          ].map((item, idx) => (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.45 + idx * 0.15 }}
              className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 text-white">
                  <Building2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{item.name}</p>
                  <p className="text-[11px] text-lavender-200/80">{item.city}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-bold text-white">
                <Sparkles className="h-3 w-3" />
                {item.score}
              </span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Bottom floating badge */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="mt-4 flex items-center justify-center gap-2 text-xs text-lavender-100/90"
      >
        <CheckCircle2 className="h-4 w-4 text-emerald-300" />
        <span>Built for Moroccan university students, recruiters & career centers</span>
      </motion.div>
    </div>
  );
}
