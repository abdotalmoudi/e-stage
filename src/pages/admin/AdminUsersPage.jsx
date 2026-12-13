import { useEffect, useState } from "react";
import { CheckCircle2, Crown, Search, XCircle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { PREMIUM_PLANS } from "../../context/SubscriptionContext";
import { supabase } from "../../lib/supabase";
import { Badge } from "../../components/ui/Primitives";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const loadAll = async () => {
    if (!supabase) return;
    const [{ data: uRows }, { data: sRows }] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase
        .from("subscriptions")
        .select("*, subscriber:profiles!subscriptions_user_id_fkey(full_name, email)")
        .order("created_at", { ascending: false }),
    ]);
    setUsers(uRows || []);
    setSubscriptions(sRows || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateUser = async (id, patch) => {
    if (!supabase) return;
    const { error } = await supabase.from("profiles").update(patch).eq("id", id);
    if (!error) {
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, ...patch } : u))
      );
    }
  };

  const handleSubscriptionStatus = async (sub, nextStatus) => {
    if (!supabase) return;
    const planMeta = PREMIUM_PLANS.find((p) => p.name === sub.plan_name);
    const days = planMeta?.days || 30;
    const now = new Date();
    const expires = new Date(now.getTime() + days * 86400000);

    const patch =
      nextStatus === "active"
        ? {
            status: "active",
            started_at: now.toISOString(),
            expires_at: expires.toISOString(),
            activated_by: currentUser?.id || null,
          }
        : { status: nextStatus };

    const { error } = await supabase
      .from("subscriptions")
      .update(patch)
      .eq("id", sub.id);

    if (!error) {
      if (nextStatus === "active") {
        await supabase.from("notifications").insert({
          user_id: sub.user_id,
          title: "E-STAGE Premium Activated",
          message: `Your ${sub.plan_name} Premium plan is now active until ${expires.toLocaleDateString()}.`,
          type: "premium",
          link: "/student/matches",
        });
      }
      loadAll();
    }
  };

  const filtered = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (
      q &&
      !`${u.full_name} ${u.email} ${u.phone || ""}`.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("admin.usersTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("admin.usersSubtitle")}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-3 h-4 w-4 text-slate-400" />
            <input
              placeholder="Search name or email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="estage-input ps-9"
            />
          </div>
          <select
            className="estage-input !w-auto"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="company">Companies</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="estage-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-lavender-200 bg-lavender-50 text-[11px] uppercase tracking-wider text-slate-500 dark:border-navy-800 dark:bg-navy-850">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-lavender-100 dark:divide-navy-800">
              {filtered.map((u) => {
                const isSelf = u.id === currentUser?.id;
                return (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-navy-950 dark:text-white">
                        {u.full_name || "Unnamed"}
                      </p>
                      <p className="text-slate-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {u.phone || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        disabled={isSelf}
                        value={u.role}
                        onChange={(e) =>
                          updateUser(u.id, { role: e.target.value })
                        }
                        className="estage-input !w-auto !py-1 text-xs"
                      >
                        <option value="student">student</option>
                        <option value="company">company</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.is_active ? "emerald" : "rose"}>
                        {u.is_active ? "Active" : "Suspended"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() =>
                          updateUser(u.id, { is_active: !u.is_active })
                        }
                        className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                      >
                        {u.is_active ? "Suspend" : "Activate"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Premium Subscriptions Queue */}
      <div className="estage-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-violet-600" />
          <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
            Premium Subscription Requests & Entitlements
          </h2>
        </div>

        {subscriptions.length === 0 ? (
          <p className="text-xs text-slate-500">No subscription requests recorded yet.</p>
        ) : (
          <div className="space-y-2.5">
            {subscriptions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-lavender-200 p-4 text-xs sm:flex-row sm:items-center dark:border-navy-700"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-navy-950 dark:text-white">
                      {sub.subscriber?.full_name || sub.subscriber?.email || sub.user_id}
                    </span>
                    <Badge variant="violet">
                      {sub.plan_name} ({sub.price_dh} DH)
                    </Badge>
                    <Badge
                      variant={
                        sub.status === "active"
                          ? "emerald"
                          : sub.status === "pending"
                          ? "amber"
                          : "rose"
                      }
                    >
                      {sub.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-slate-500">
                    Ref: {sub.payment_reference || "None"} · Requested{" "}
                    {new Date(sub.created_at).toLocaleDateString()}
                    {sub.expires_at
                      ? ` · Expires ${new Date(sub.expires_at).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>

                <div className="flex gap-2">
                  {sub.status !== "active" && (
                    <button
                      type="button"
                      onClick={() => handleSubscriptionStatus(sub, "active")}
                      className="estage-btn-primary !px-3 !py-1.5 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Activate
                    </button>
                  )}
                  {sub.status === "active" && (
                    <button
                      type="button"
                      onClick={() => handleSubscriptionStatus(sub, "cancelled")}
                      className="estage-btn-secondary !px-3 !py-1.5 text-xs text-rose-600"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
