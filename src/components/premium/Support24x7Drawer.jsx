import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageCircle, Send, X } from "lucide-react";
import {
  SUPPORT_AGENT_NAME,
  SUPPORT_WELCOME_MESSAGE,
  SUPPORT_WHATSAPP_RAW,
  SUPPORT_WHATSAPP_URL,
} from "../../data/constants";

export default function Support24x7Drawer({ open, onClose }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const sendMessage = (e) => {
    e?.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;

    const now = Date.now();
    const next = [{ id: now, sender: "user", text: trimmed }];

    if (messages.length === 0) {
      next.push({
        id: now + 1,
        sender: "system",
        text: SUPPORT_WELCOME_MESSAGE,
      });
    }

    setMessages((old) => [...old, ...next]);
    setMessage("");
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-navy-950/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white shadow-2xl dark:bg-navy-900"
          >
            <div className="bg-gradient-to-r from-violet-700 to-violet-600 p-6 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold">
                    E-Stage Support
                  </h2>
                  <p className="mt-0.5 text-xs text-lavender-100">
                    Support Agent Identity: {SUPPORT_AGENT_NAME}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close support drawer"
                  className="rounded-xl p-1.5 hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <a
                href={SUPPORT_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow transition hover:bg-emerald-600"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Chat on WhatsApp ({SUPPORT_WHATSAPP_RAW})</span>
              </a>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-lavender-50 p-5 dark:bg-navy-950">
              <div className="max-w-[88%] rounded-2xl rounded-tl-none border border-lavender-200 bg-white p-4 text-xs shadow-sm dark:border-navy-700 dark:bg-navy-900">
                <p className="font-bold text-violet-700 dark:text-violet-300">
                  {SUPPORT_AGENT_NAME} · E-Stage Support
                </p>
                <p className="mt-1.5 whitespace-pre-line text-slate-600 dark:text-slate-300">
                  {SUPPORT_WELCOME_MESSAGE}
                </p>
              </div>

              {messages.map((item) => (
                <div
                  key={item.id}
                  className={
                    item.sender === "user"
                      ? "ml-auto max-w-[85%] rounded-2xl rounded-tr-none bg-violet-600 p-3.5 text-xs text-white"
                      : "max-w-[88%] rounded-2xl rounded-tl-none border border-lavender-200 bg-white p-3.5 text-xs text-slate-700 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
                  }
                >
                  {item.sender === "system" && (
                    <p className="mb-1 font-bold text-violet-700 dark:text-violet-300">
                      {SUPPORT_AGENT_NAME}
                    </p>
                  )}
                  <p className="whitespace-pre-line">{item.text}</p>
                </div>
              ))}
            </div>

            <form
              onSubmit={sendMessage}
              className="border-t border-lavender-200 p-4 dark:border-navy-800"
            >
              <div className="flex gap-2">
                <input
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your support question..."
                  className="estage-input min-w-0 flex-1"
                />
                <button type="submit" className="estage-btn-primary !px-4">
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2.5 text-center text-[11px] text-slate-400">
                Automated welcome desk — no live human/AI agent is connected here. Use WhatsApp ({SUPPORT_WHATSAPP_RAW}) for direct support.
              </p>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
