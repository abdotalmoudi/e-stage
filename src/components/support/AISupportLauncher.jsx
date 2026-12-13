import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  ExternalLink,
  Mail,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";
import { useLanguage } from "../../context/LanguageContext";
import { supabase } from "../../lib/supabase";

export function AISupportLauncher() {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [sending, setSending] = useState(false);
  const [configError, setConfigError] = useState("");

  const sendQuickMessage = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending || !supabase) return;

    setConfigError("");
    setMessages((prev) => [...prev, { id: Date.now(), role: "user", content: text }]);
    setInput("");
    setSending(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("Please sign in to use AI Support.");

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-support`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({
            message: text,
            conversationId,
            stream: false,
          }),
        }
      );

      const data = await res.json().catch(() => ({}));
      if (res.status === 503 || data?.configured === false) {
        setConfigError(
          data?.error ||
            `AI Support requires an LLM secret key in Supabase. Contact ${OFFICIAL_SUPPORT_EMAIL} or open a Human Support Ticket.`
        );
      } else if (!res.ok) {
        throw new Error(data?.error || "Failed to contact AI Support.");
      } else {
        if (data.conversationId) setConversationId(data.conversationId);
        setMessages((prev) => [
          ...prev,
          { id: Date.now() + 1, role: "assistant", content: data.reply },
        ]);
      }
    } catch (err) {
      setConfigError(
        err.message?.includes("Failed to fetch")
          ? `AI Support Edge Function is not reachable yet. Submit a ticket on the Support page or email ${OFFICIAL_SUPPORT_EMAIL}.`
          : err.message
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Open E-STAGE AI Support"
        className="fixed bottom-5 end-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5"
      >
        <Sparkles className="h-4 w-4" />
        <span className="hidden sm:inline">{t("nav.support")}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className="fixed bottom-20 end-5 z-50 flex h-[470px] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-lavender-200 bg-white shadow-2xl dark:border-navy-700 dark:bg-navy-900"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-violet-700 to-blue-600 px-4 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <Bot className="h-5 w-5" />
                <div>
                  <p className="font-display text-sm font-bold">E-STAGE AI Support</p>
                  <p className="text-[11px] text-lavender-100">
                    Darija · العربية · Français · English
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Link
                  to="/support"
                  onClick={() => setOpen(false)}
                  title="Open full Support Workspace"
                  className="rounded-lg p-1.5 hover:bg-white/15"
                >
                  <ExternalLink className="h-4 w-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-1.5 hover:bg-white/15"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-lavender-50 p-4 text-xs dark:bg-navy-950">
              <div className="rounded-xl border border-lavender-200 bg-white p-3 text-slate-600 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300">
                Ask about your CV Scanner, Career Passport, Companies Map, ATS, or account. Need a human?{" "}
                <Link
                  to="/support?tab=tickets"
                  onClick={() => setOpen(false)}
                  className="font-semibold text-violet-600 underline dark:text-violet-300"
                >
                  Open a Support Ticket
                </Link>
                .
              </div>

              {messages.map((m) => {
                const isArabic = /[\u0600-\u06FF]/.test(m.content);
                return (
                  <div
                    key={m.id}
                    dir={isArabic ? "rtl" : "ltr"}
                    className={
                      m.role === "user"
                        ? "ms-auto max-w-[85%] rounded-2xl rounded-te-none bg-violet-600 p-3 text-white"
                        : "max-w-[88%] rounded-2xl rounded-ts-none border border-lavender-200 bg-white p-3 text-slate-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
                    }
                  >
                    <p className="whitespace-pre-line">{m.content}</p>
                  </div>
                );
              })}

              {sending && (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-lavender-200 bg-white px-3 py-2 text-slate-500 dark:border-navy-700 dark:bg-navy-900">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600 [animation-delay:0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600 [animation-delay:0.3s]" />
                </div>
              )}

              {configError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p>{configError}</p>
                      <a
                        href={OFFICIAL_SUPPORT_MAILTO}
                        className="mt-1.5 inline-flex items-center gap-1 font-semibold underline"
                      >
                        <Mail className="h-3.5 w-3.5" /> {OFFICIAL_SUPPORT_EMAIL}
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={sendQuickMessage}
              className="flex gap-2 border-t border-lavender-200 bg-white p-3 dark:border-navy-800 dark:bg-navy-900"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask in Darija, AR, FR, or EN..."
                className="estage-input min-w-0 flex-1 !py-2 text-xs"
              />
              <button
                type="submit"
                disabled={sending}
                className="estage-btn-primary !px-3 !py-2"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
