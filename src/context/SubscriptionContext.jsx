import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";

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
    description: "Year-round verified contact access and priority support.",
  },
];

export function SubscriptionProvider({ children }) {
  const { user, role } = useAuth();
  const [subscription, setSubscription] = useState(null);
  const [pendingRequest, setPendingRequest] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadSubscription = useCallback(async () => {
    if (!supabase || !user?.id) {
      setSubscription(null);
      setPendingRequest(null);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    const rows = data || [];
    const activeSub = rows.find(
      (s) =>
        s.status === "active" &&
        (!s.expires_at || new Date(s.expires_at).getTime() > Date.now())
    );
    const pendingSub = rows.find((s) => s.status === "pending");
    setSubscription(activeSub || null);
    setPendingRequest(pendingSub || null);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    loadSubscription();
  }, [loadSubscription]);

  // Entitlement is enforced server-side via RLS & subscriptions table (admins also have oversight access)
  const isPremium = Boolean(subscription) || role === "admin";

  const requestPremiumActivation = async (plan, paymentReference = "") => {
    if (!supabase || !user?.id) {
      return { error: new Error("Authentication required.") };
    }
    const { data, error } = await supabase
      .from("subscriptions")
      .insert({
        user_id: user.id,
        plan_name: plan.name,
        status: "pending",
        price_dh: plan.price,
        payment_reference: paymentReference.trim(),
      })
      .select("*")
      .single();

    if (!error) {
      setPendingRequest(data);
    }
    return { data, error };
  };

  return (
    <SubscriptionContext.Provider
      value={{
        subscription,
        pendingRequest,
        loading,
        isPremium,
        requestPremiumActivation,
        refreshSubscription: loadSubscription,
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
