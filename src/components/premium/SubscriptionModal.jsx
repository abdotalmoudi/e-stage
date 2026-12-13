import { useState } from "react";
import { Check, Crown, Headphones, Mail, MailCheck, Shield } from "lucide-react";
import { PREMIUM_PLANS, useSubscription } from "../../context/SubscriptionContext";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";
import { Modal } from "../ui/Primitives";

export default function SubscriptionModal({ open, onClose }) {
  const { pendingRequest, requestPremiumActivation } = useSubscription();
  const [selected, setSelected] = useState("Trimestriel");
  const [paymentRef, setPaymentRef] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const handleRequest = async () => {
    const plan = PREMIUM_PLANS.find((p) => p.name === selected) || PREMIUM_PLANS[1];
    setLoading(true);
    setFeedback({ type: "", text: "" });

    const { error } = await requestPremiumActivation(plan, paymentRef);
    setLoading(false);

    if (error) {
      setFeedback({ type: "error", text: error.message });
      return;
    }

    setFeedback({
      type: "success",
      text: `Premium activation request (${plan.name}) recorded. An E-STAGE administrator will verify and activate your subscription. You can also contact ${OFFICIAL_SUPPORT_EMAIL}.`,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      title="E-STAGE Premium Apply"
      subtitle="Unlock verified official recruitment emails, HR contact details, and priority support — enforced securely via Supabase RLS."
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-violet-100 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
            <MailCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-display text-sm font-bold text-navy-950 dark:text-white">
            Verified Recruitment Contacts
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Unlock verified HR recruitment emails, phone contacts (when available), careers URLs, one-click Copy Email, and direct mailto outreach.
          </p>
        </div>

        <div className="rounded-2xl border border-violet-100 bg-lavender-50 p-4 dark:border-navy-700 dark:bg-navy-850">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
            <Headphones className="h-5 w-5" />
          </div>
          <h3 className="mt-3 font-display text-sm font-bold text-navy-950 dark:text-white">
            Priority E-STAGE Support
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            Dedicated human escalation and support via{" "}
            <a href={OFFICIAL_SUPPORT_MAILTO} className="font-semibold underline">
              {OFFICIAL_SUPPORT_EMAIL}
            </a>
            .
          </p>
        </div>
      </div>

      <h3 className="mt-6 font-display text-sm font-bold text-navy-950 dark:text-white">
        Choose your plan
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

      {pendingRequest && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-200">
          You already have a pending activation request for{" "}
          <strong>{pendingRequest.plan_name}</strong>. Contact{" "}
          <a href={OFFICIAL_SUPPORT_MAILTO} className="font-semibold underline">
            {OFFICIAL_SUPPORT_EMAIL}
          </a>{" "}
          to expedite verification.
        </div>
      )}

      {feedback.text && (
        <div
          className={`mt-4 rounded-xl border p-3 text-xs ${
            feedback.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="mt-5 space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold">
            Payment / Transfer Reference (Optional)
          </label>
          <input
            value={paymentRef}
            onChange={(e) => setPaymentRef(e.target.value)}
            placeholder="Receipt or transfer ID (if already paid)"
            className="estage-input"
          />
        </div>

        <button
          type="button"
          onClick={handleRequest}
          disabled={loading}
          className="estage-btn-primary w-full py-3.5"
        >
          <Crown className="h-4 w-4" />
          <span>
            {loading ? "Submitting Request..." : "Request Premium Activation"}
          </span>
        </button>

        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
          <Shield className="h-3.5 w-3.5 shrink-0" />
          Entitlement is verified server-side in Supabase (never unlocked client-side). Questions?{" "}
          <a href={OFFICIAL_SUPPORT_MAILTO} className="inline-flex items-center gap-1 underline">
            <Mail className="h-3 w-3" /> {OFFICIAL_SUPPORT_EMAIL}
          </a>
        </p>
      </div>
    </Modal>
  );
}
