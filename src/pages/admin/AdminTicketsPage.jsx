import { useEffect, useState } from "react";
import { Mail, Send, Ticket } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { fetchSupportTickets, fetchTicketMessages } from "../../services/dataService";
import { Badge } from "../../components/ui/Primitives";

export default function AdminTicketsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [replies, setReplies] = useState([]);
  const [replyText, setReplyText] = useState("");

  const loadTickets = async () => {
    const rows = await fetchSupportTickets(null, true);
    setTickets(rows);
  };

  useEffect(() => {
    loadTickets();
  }, []);

  useEffect(() => {
    if (!selected) return;
    fetchTicketMessages(selected.id).then(setReplies);
  }, [selected?.id]);

  const updateStatus = async (ticket, nextStatus) => {
    if (!supabase) return;
    const { error } = await supabase
      .from("support_tickets")
      .update({ status: nextStatus, assigned_admin_id: user?.id })
      .eq("id", ticket.id);
    if (!error) {
      await supabase.from("notifications").insert({
        user_id: ticket.user_id,
        title: `Ticket ${ticket.ticket_number} Updated`,
        message: `Status changed to ${nextStatus}. Support contact: ${OFFICIAL_SUPPORT_EMAIL}`,
        type: "support",
        link: "/support?tab=tickets",
      });
      setTickets((prev) =>
        prev.map((t) => (t.id === ticket.id ? { ...t, status: nextStatus } : t))
      );
      if (selected?.id === ticket.id) {
        setSelected((s) => (s ? { ...s, status: nextStatus } : null));
      }
    }
  };

  const sendAdminReply = async (e) => {
    e.preventDefault();
    if (!supabase || !selected || !replyText.trim()) return;
    const { data, error } = await supabase
      .from("support_ticket_messages")
      .insert({
        ticket_id: selected.id,
        sender_id: user.id,
        sender_role: "admin",
        message: replyText.trim(),
      })
      .select("*, sender:profiles(full_name, role)")
      .single();
    if (!error && data) {
      setReplies((prev) => [...prev, data]);
      setReplyText("");
      await supabase.from("notifications").insert({
        user_id: selected.user_id,
        title: `New Reply on ${selected.ticket_number}`,
        message: `An E-STAGE administrator replied to "${selected.subject}".`,
        type: "support",
        link: "/support?tab=tickets",
      });
    }
  };

  const filtered = tickets.filter(
    (t) => statusFilter === "all" || t.status === statusFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("admin.ticketsTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("admin.ticketsSubtitle")}{" "}
            <a href={OFFICIAL_SUPPORT_MAILTO} className="font-semibold underline">
              {OFFICIAL_SUPPORT_EMAIL}
            </a>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "open", "in_progress", "resolved", "closed"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                statusFilter === st
                  ? "bg-violet-600 text-white"
                  : "border border-lavender-200 bg-white text-slate-600 dark:border-navy-700 dark:bg-navy-850 dark:text-slate-300"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <div className="estage-card p-5 space-y-2.5 max-h-[600px] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-xs text-slate-500">No tickets in this status.</p>
          ) : (
            filtered.map((tk) => (
              <button
                key={tk.id}
                type="button"
                onClick={() => setSelected(tk)}
                className={`w-full rounded-xl border p-4 text-left text-xs transition ${
                  selected?.id === tk.id
                    ? "border-violet-600 bg-violet-50/70 dark:border-violet-400 dark:bg-violet-950/30"
                    : "border-lavender-200 hover:border-violet-300 dark:border-navy-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-violet-700 dark:text-violet-300">
                    {tk.ticket_number}
                  </span>
                  <Badge
                    variant={
                      tk.status === "resolved" || tk.status === "closed"
                        ? "emerald"
                        : tk.status === "in_progress"
                        ? "blue"
                        : "amber"
                    }
                  >
                    {tk.status}
                  </Badge>
                </div>
                <p className="mt-1 font-bold text-navy-950 dark:text-white">
                  {tk.subject}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {tk.author?.full_name || tk.author?.email} · {tk.priority} ·{" "}
                  {new Date(tk.created_at).toLocaleDateString()}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="estage-card p-6">
          {!selected ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center text-xs text-slate-500">
              <Ticket className="mb-3 h-8 w-8 text-slate-400" />
              Select a support ticket to view details, update status, and reply.
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lavender-100 pb-3 dark:border-navy-800">
                <div>
                  <p className="font-mono font-bold text-violet-700 dark:text-violet-300">
                    {selected.ticket_number}
                  </p>
                  <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
                    {selected.subject}
                  </h2>
                </div>

                <select
                  value={selected.status}
                  onChange={(e) => updateStatus(selected, e.target.value)}
                  className="estage-input !w-auto !py-1.5 text-xs"
                >
                  <option value="open">open</option>
                  <option value="in_progress">in_progress</option>
                  <option value="resolved">resolved</option>
                  <option value="closed">closed</option>
                </select>
              </div>

              <div className="rounded-xl bg-lavender-50 p-4 dark:bg-navy-850">
                <p className="whitespace-pre-line text-slate-700 dark:text-slate-200">
                  {selected.description}
                </p>
                {selected.author?.email && (
                  <a
                    href={`mailto:${selected.author.email}?subject=${encodeURIComponent(
                      `[${selected.ticket_number}] ${selected.subject}`
                    )}`}
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-violet-600 underline"
                  >
                    <Mail className="h-3.5 w-3.5" /> Email User ({selected.author.email})
                  </a>
                )}
              </div>

              <div className="max-h-60 space-y-2 overflow-y-auto">
                {replies.map((r) => (
                  <div
                    key={r.id}
                    className={`rounded-xl p-3 ${
                      r.sender_role === "admin"
                        ? "border border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/40 dark:bg-emerald-950/20"
                        : "border border-lavender-200 bg-white dark:border-navy-700 dark:bg-navy-900"
                    }`}
                  >
                    <p className="font-bold">
                      {r.sender?.full_name || r.sender_role} ·{" "}
                      <span className="font-normal text-slate-400">
                        {new Date(r.created_at).toLocaleString()}
                      </span>
                    </p>
                    <p className="mt-1 whitespace-pre-line">{r.message}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={sendAdminReply} className="flex gap-2">
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write an official admin response..."
                  className="estage-input min-w-0 flex-1"
                />
                <button type="submit" className="estage-btn-primary !px-4">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
