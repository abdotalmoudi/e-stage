import { createContext, useContext, useState } from "react";

const SubscriptionContext = createContext(null);

export const PREMIUM_PLANS = [
  {
    name: "Mensuel",
    label: "Monthly",
    price: 99,
    duration: "30 days",
    days: 30,
    description: "Ideal for an active PFE or summer internship search.",
  },
  {
    name: "Trimestriel",
    label: "Quarterly",
    price: 249,
    duration: "90 days",
    days: 90,
    popular: true,
    description: "Best value across the full Moroccan recruitment season.",
  },
  {
    name: "Annuel",
    label: "Annual",
    price: 799,
    duration: "365 days",
    days: 365,
    description: "Year-round priority applications and support.",
  },
];

export function SubscriptionProvider({ children }) {
  const [subscription, setSubscription] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("estage_subscription"));
    } catch {
      return null;
    }
  });

  const isPremium =
    subscription?.status === "active" && subscription?.expiresAt > Date.now();

  const subscribe = (plan) => {
    const durations = {
      Mensuel: 30,
      Trimestriel: 90,
      Annuel: 365,
    };

    const days = plan.days || durations[plan.name] || 30;
    const newSubscription = {
      status: "active",
      plan: plan.name,
      price: plan.price,
      startedAt: Date.now(),
      expiresAt: Date.now() + days * 24 * 60 * 60 * 1000,
    };

    localStorage.setItem(
      "estage_subscription",
      JSON.stringify(newSubscription)
    );
    setSubscription(newSubscription);
  };

  const cancelDemoSubscription = () => {
    localStorage.removeItem("estage_subscription");
    setSubscription(null);
  };

  return (
    <SubscriptionContext.Provider
      value={{
        subscription,
        isPremium,
        subscribe,
        cancelDemoSubscription,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error(
      "useSubscription must be used inside SubscriptionProvider"
    );
  }
  return context;
}
