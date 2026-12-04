import { useState } from "react";
import { Check, Crown, Headphones, MailCheck, Shield } from "lucide-react";
import { PREMIUM_PLANS, useSubscription } from "../../context/SubscriptionContext";
import { Modal } from "../ui/Primitives";

export default function SubscriptionModal({ open, onClose, onSubscribed }) {
  const { subscribe } = useSubscription();
  const [selected, setSelected] = useState("Trimestriel");
  const [loading, setLoading] = useState(false);

  const handleSubscribe = () => {
    const plan = PREMIUM_PLANS.find((p) => p.name === selected) || PREMIUM_PLANS[1];
    setLoading(true);
    setTimeout(() => {
      subscribe(plan);
      setLoading(false);
      onClose?.();
      onSubscribed?.();
    }, 550);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      title="Unlock E-Stage Premium Apply"
      subtitle="Upgrade your application experience with verified contact access, CV preview, and priority support."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-violet-100 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
            <MailCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-display text-sm font-bold text-navy-950 dark:text-white">
            Verified Recruitment Contacts & Priority Workflow
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Access verified HR emails when available, preview your complete dossier, and highlight your application as Premium.
          </p>
        </div>

        <div className="rounded-2xl border border-violet-100 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
            <Headphones className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-display text-sm font-bold text-navy-950 dark:text-white">
            Priority E-Stage Support
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Dedicated assistance via our Support desk and direct WhatsApp channel (0775235444).
          </p>
        </div>
      </div>

      <h3 className="mt-6 font-display text-sm font-bold text-navy-950 dark:text-white">
        Choose your subscription plan
      </h3>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {PREMIUM_PLANS.map((plan) => {
          const isSelected = selected === plan.name;
          return (
            <button
              key={plan.name}
              type="button"
              onClick={() => setSelected(plan.name)}
              className={`relative rounded-2xl border-2 p-4 text-left transition ${
                isSelected
                  ? "border-violet-600 bg-violet-50/80 dark:border-violet-400 dark:bg-violet-950/35"
                  : "border-lavender-200 hover:border-violet-300 dark:border-navy-700"
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-2.5 right-3 rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Popular
                </span>
              )}
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-bold text-navy-950 dark:text-white">
                  {plan.name}
                </p>
                <Crown
                  className={`h-4 w-4 ${
                    isSelected ? "text-violet-600 dark:text-violet-300" : "text-slate-400"
                  }`}
                />
              </div>
              <p className="mt-2 font-display text-2xl font-extrabold text-violet-700 dark:text-violet-300">
                {plan.price} DH
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {plan.duration} · {plan.label}
              </p>
              <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-300">
                {isSelected && <Check className="h-3.5 w-3.5" />}
                {isSelected ? "Selected" : "Select plan"}
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-3">
        <button
          type="button"
          onClick={handleSubscribe}
          disabled={loading}
          className="estage-btn-primary w-full py-3.5"
        >
          <Crown className="h-4 w-4" />
          <span>
            {loading ? "Activating Premium..." : "Activate Premium Apply"}
          </span>
        </button>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <Shield className="h-3.5 w-3.5" />
          Demo subscription mode — no real payment gateway is charged.
        </p>
      </div>
    </Modal>
  );
}
