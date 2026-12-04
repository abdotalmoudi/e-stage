import { useEffect, useState } from "react";
import {
  Headphones,
  Info,
  MessageCircle,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import {
  SUPPORT_AGENT_NAME,
  SUPPORT_WELCOME_MESSAGE,
  SUPPORT_WHATSAPP_RAW,
  SUPPORT_WHATSAPP_URL,
} from "../../data/constants";
import { supabase } from "../../lib/supabase";
import { Badge } from "../../components/ui/Primitives";

export default function SupportPage() {
  const { user, profile } = useAuth();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!supabase || !user?.id) return;
    supabase
      .from("support_messages")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        if (data) setMessages(data);
      });
  }, [user?.id]);

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setSending(true);

    const userMsg = {
      id: `local-${Date.now()}`,
      sender: "user",
      message: trimmed,
      created_at: new Date().toISOString(),
    };

    const autoReply = {
      id: `local-${Date.now() + 1}`,
      sender: "system",
      message: SUPPORT_WELCOME_MESSAGE,
      created_at: new Date().toISOString(),
    };

    // Always show the consistent welcome message once when the user starts messaging,
    // or acknowledge cleanly without pretending a live human/AI is replying.
    const nextToAppend =
      messages.some((m) => m.sender === "system") ? [userMsg] : [userMsg, autoReply];

    setMessages((prev) => [...prev, ...nextToAppend]);
    setInput("");

    if (supabase && user?.id) {
      await supabase.from("support_messages").insert(
        nextToAppend.map((m) => ({
          user_id: user.id,
          sender: m.sender,
          message: m.message,
        }))
      );
    }
    setSending(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
          E-Stage Support & WhatsApp
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Need assistance with your CV, applications, or company verification? Connect with us directly on WhatsApp.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Support Conversation Interface */}
        <div className="estage-card flex h-[540px] flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-lavender-200 bg-gradient-to-r from-violet-700 to-violet-600 px-6 py-4 text-white dark:border-navy-800">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <Headphones className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold">
                  {SUPPORT_AGENT_NAME}
                </h2>
                <p className="text-xs text-lavender-100">
                  E-Stage Support Desk Identity
                </p>
              </div>
            </div>
            <Badge variant="neutral" className="bg-white/20 text-white">
              Automated Desk
            </Badge>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-lavender-50 p-5 dark:bg-navy-950">
            <div className="max-w-[85%] rounded-2xl rounded-tl-none border border-lavender-200 bg-white p-4 text-xs shadow-sm dark:border-navy-700 dark:bg-navy-900">
              <p className="font-bold text-violet-700 dark:text-violet-300">
                {SUPPORT_AGENT_NAME}
              </p>
              <p className="mt-1.5 whitespace-pre-line text-slate-600 dark:text-slate-300">
                {SUPPORT_WELCOME_MESSAGE}
              </p>
            </div>

            {messages.map((m) => (
              <div
                key={m.id}
                className={
                  m.sender === "user"
                    ? "ml-auto max-w-[82%] rounded-2xl rounded-tr-none bg-violet-600 p-4 text-xs text-white shadow-sm"
                    : "max-w-[85%] rounded-2xl rounded-tl-none border border-lavender-200 bg-white p-4 text-xs text-slate-700 shadow-sm dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
                }
              >
                {m.sender === "system" && (
                  <p className="mb-1 font-bold text-violet-700 dark:text-violet-300">
                    {SUPPORT_AGENT_NAME}
                  </p>
                )}
                {m.sender === "user" && (
                  <p className="mb-1 text-[10px] font-semibold text-lavender-200">
                    {profile?.full_name || "You"}
                  </p>
                )}
                <p className="whitespace-pre-line">{m.message}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSend}
            className="border-t border-lavender-200 bg-white p-4 dark:border-navy-800 dark:bg-navy-900"
          >
            <div className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Write a message to E-Stage Support..."
                className="estage-input min-w-0 flex-1"
              />
              <button
                type="submit"
                disabled={sending}
                className="estage-btn-primary !px-4"
              >
                <Send className="h-4 w-4" />
                <span>Send</span>
              </button>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Info className="h-3.5 w-3.5 shrink-0" />
              This interface provides an automated welcome message only (no live human or AI chat backend is connected here). Use WhatsApp for direct support.
            </p>
          </form>
        </div>

        {/* Direct WhatsApp Card */}
        <aside className="space-y-4">
          <div className="estage-card border-emerald-200 bg-gradient-to-br from-emerald-50 to-white p-6 dark:border-emerald-800/50 dark:from-emerald-950/30 dark:to-navy-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
              <MessageCircle className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-display text-lg font-bold text-navy-950 dark:text-white">
              Direct WhatsApp Support
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Reach our support team directly on WhatsApp for real-time help with
              your internship applications, CV scanner, or account verification.
            </p>
            <div className="mt-4 rounded-xl bg-white px-4 py-3 font-mono text-sm font-bold text-emerald-700 dark:bg-navy-900 dark:text-emerald-300">
              {SUPPORT_WHATSAPP_RAW}
            </div>
            <a
              href={SUPPORT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow transition hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Open WhatsApp Chat</span>
            </a>
          </div>

          <div className="estage-card p-5 text-xs space-y-2.5">
            <div className="flex items-center gap-2 font-bold text-navy-950 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-violet-600" />
              <span>Common Support Topics</span>
            </div>
            <p className="text-slate-500 dark:text-slate-400">
              • Verifying a company account or official recruitment email
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              • PDF CV formatting tips for Moroccan PFE applications
            </p>
            <p className="text-slate-500 dark:text-slate-400">
              • Tracking application status updates
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
