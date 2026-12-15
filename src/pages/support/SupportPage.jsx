import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Bot,
  Check,
  Copy,
  LifeBuoy,
  Mail,
  MessageSquarePlus,
  Paperclip,
  Plus,
  RefreshCw,
  Send,
  Ticket,
  Trash2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { OFFICIAL_SUPPORT_EMAIL, OFFICIAL_SUPPORT_MAILTO } from "../../data/constants";
import { supabase } from "../../lib/supabase";
import {
  fetchSupportTickets,
  fetchTicketMessages,
  uploadSupportAttachment,
} from "../../services/dataService";
import { Badge } from "../../components/ui/Primitives";

const SUGGESTED_PROMPTS = [
  "How do I improve my Career Passport readiness score?",
  "Comment fonctionne le statut Verified sur E-STAGE ?",
  "Kifach n9ad CV dyali bach ykoun mzyan l PFE?",
  "كيفاش نتابع طلبات التدريب ديالي في ATS؟",
];

const CHAT_STORAGE_KEY = "estage_support_chat_state";

function getInitialSavedChat() {
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function SupportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, profile, role } = useAuth();
  const { t } = useLanguage();

  const savedChat = getInitialSavedChat();

  const initialTab = searchParams.get("tab") === "tickets" ? "tickets" : "ai";
  const [activeTab, setActiveTab] = useState(initialTab);

  // AI Support State (initialized from sessionStorage so nothing is lost on window switch/refresh)
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(savedChat?.activeConvId || null);
  const [messages, setMessages] = useState(
    Array.isArray(savedChat?.messages) ? savedChat.messages : []
  );
  const [input, setInput] = useState(savedChat?.input || "");
  const [attachments, setAttachments] = useState([]);
  const [streamingReply, setStreamingReply] = useState("");
  const [sendingAi, setSendingAi] = useState(false);
  const [aiConfigNotice, setAiConfigNotice] = useState("");
  const [aiError, setAiError] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const bottomRef = useRef(null);

  // Human Support Ticket State
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketReplies, setTicketReplies] = useState([]);
  const [replyText, setReplyText] = useState("");
  const [ticketForm, setTicketForm] = useState({
    category: "general",
    priority: "normal",
    subject: "",
    description: "",
  });
  const [ticketFile, setTicketFile] = useState(null);
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [ticketFeedback, setTicketFeedback] = useState("");

  // Persist current AI chat state automatically on every change
  useEffect(() => {
    try {
      sessionStorage.setItem(
        CHAT_STORAGE_KEY,
        JSON.stringify({ messages, activeConvId, input })
      );
    } catch {
      // ignore storage errors
    }
  }, [messages, activeConvId, input]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingReply]);

  const loadConversations = async () => {
    if (!supabase || !user?.id) return;
    const { data } = await supabase
      .from("ai_conversations")
      .select("*")
      .eq("user_id", user.id)
      .order("last_message_at", { ascending: false });
    if (data) {
      setConversations(data);
      if (data.length && !activeConvId && messages.length === 0) {
        setActiveConvId(data[0].id);
      }
    }
  };

  const loadMessages = async (convId) => {
    if (!supabase || !convId) return;
    const { data } = await supabase
      .from("ai_messages")
      .select("*")
      .eq("conversation_id", convId)
      .order("created_at", { ascending: true });
    if (data && data.length > 0) {
      setMessages(data);
    }
  };

  const loadTickets = async () => {
    if (!user?.id) return;
    const rows = await fetchSupportTickets(user.id, role === "admin");
    setTickets(rows);
  };

  useEffect(() => {
    loadConversations();
    loadTickets();
  }, [user?.id, role]);

  useEffect(() => {
    if (activeConvId) {
      loadMessages(activeConvId);
    }
  }, [activeConvId]);

  useEffect(() => {
    if (!selectedTicket) return;
    fetchTicketMessages(selectedTicket.id).then(setTicketReplies);
  }, [selectedTicket?.id]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === "tickets" ? { tab: "tickets" } : {});
  };

  const handleAttachmentPick = (e) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter((f) => f.size <= 5 * 1024 * 1024).slice(0, 3);
    setAttachments(valid.map((f) => ({ name: f.name, type: f.type, size: f.size })));
  };

  const handleSendAi = async (e, overridePrompt = null) => {
    e?.preventDefault();
    const text = (overridePrompt ?? input).trim();
    if (!text || sendingAi || !supabase) return;

    setAiError("");
    setAiConfigNotice("");
    const optimisticUserMsg = {
      id: `local-${Date.now()}`,
      role: "user",
      content: text,
      attachments,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    if (!overridePrompt) setInput("");
    setSendingAi(true);
    setStreamingReply("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error("Authentication required.");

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
            conversationId: activeConvId,
            attachments,
            stream: true,
          }),
        }
      );

      const contentType = res.headers.get("content-type") || "";
      if (res.status === 503) {
        const data = await res.json().catch(() => ({}));
        setAiConfigNotice(data?.error || t("support.aiNotConfiguredDesc"));
        setSendingAi(false);
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data?.configured === false) {
          setAiConfigNotice(data.error || t("support.aiNotConfiguredDesc"));
        } else {
          throw new Error(data?.error || `Request failed (${res.status})`);
        }
        setSendingAi(false);
        return;
      }

      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let convIdFromStream = activeConvId;
        let fullStreamText = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            try {
              const evt = JSON.parse(trimmed.slice(5).trim());
              if (evt.type === "meta" && evt.conversationId) {
                convIdFromStream = evt.conversationId;
                setActiveConvId(evt.conversationId);
              } else if (evt.type === "delta" && evt.content) {
                fullStreamText += evt.content;
                setStreamingReply((prev) => prev + evt.content);
              } else if (evt.type === "error") {
                setAiError(evt.error);
              }
            } catch {
              // ignore partial frame
            }
          }
        }

        if (fullStreamText) {
          setMessages((prev) => [
            ...prev,
            {
              id: `ai-${Date.now()}`,
              role: "assistant",
              content: fullStreamText,
              created_at: new Date().toISOString(),
            },
          ]);
        }
        setStreamingReply("");
        await loadConversations();
        if (convIdFromStream) await loadMessages(convIdFromStream);
      } else {
        const data = await res.json();
        const replyContent =
          data?.reply ||
          data?.message ||
          data?.content ||
          data?.text ||
          data?.response ||
          "";

        if (data?.conversationId) {
          setActiveConvId(data.conversationId);
        }

        if (replyContent) {
          setMessages((prev) => [
            ...prev,
            {
              id: `ai-${Date.now()}`,
              role: "assistant",
              content: replyContent,
              created_at: new Date().toISOString(),
            },
          ]);
        }

        if (data?.conversationId) {
          await loadConversations();
          await loadMessages(data.conversationId);
        }
      }
      setAttachments([]);
    } catch (err) {
      setAiError(
        err.message?.includes("Failed to fetch")
          ? t("support.aiNotConfiguredDesc")
          : err.message
      );
    } finally {
      setSendingAi(false);
    }
  };

  const handleNewConversation = () => {
    try {
      sessionStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setActiveConvId(null);
    setMessages([]);
    setInput("");
    setStreamingReply("");
    setAiError("");
  };

  const handleSelectConversation = async (convId) => {
    setActiveConvId(convId);
    setMessages([]);
    await loadMessages(convId);
  };

  const handleDeleteConversation = async (id) => {
    if (!supabase) return;
    await supabase.from("ai_conversations").delete().eq("id", id);
    if (activeConvId === id) {
      handleNewConversation();
    }
    loadConversations();
  };

  const escalateToHumanTicket = () => {
    const summary = messages
      .slice(-4)
      .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
      .join("\n\n");
    setTicketForm((f) => ({
      ...f,
      subject: f.subject || "Escalated from E-STAGE AI Support",
      description:
        f.description ||
        (summary ? `Context from AI chat:\n\n${summary}` : ""),
    }));
    switchTab("tickets");
  };

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!supabase || !user?.id) return;
    setCreatingTicket(true);
    setTicketFeedback("");

    try {
      let attachmentPath = "";
      let attachmentName = "";
      if (ticketFile) {
        attachmentPath = await uploadSupportAttachment(user.id, ticketFile);
        attachmentName = ticketFile.name;
      }

      const { data: created, error } = await supabase
        .from("support_tickets")
        .insert({
          user_id: user.id,
          category: ticketForm.category,
          priority: ticketForm.priority,
          subject: ticketForm.subject.trim(),
          description: ticketForm.description.trim(),
          attachment_path: attachmentPath,
          attachment_name: attachmentName,
          support_email: OFFICIAL_SUPPORT_EMAIL,
        })
        .select("*")
        .single();

      if (error) throw error;

      await supabase.from("notifications").insert({
        user_id: user.id,
        title: `Support Ticket ${created.ticket_number} Created`,
        message: `Your ticket "${created.subject}" has been logged. Official support email: ${OFFICIAL_SUPPORT_EMAIL}`,
        type: "support",
        link: "/support?tab=tickets",
      });

      setTicketForm({
        category: "general",
        priority: "normal",
        subject: "",
        description: "",
      });
      setTicketFile(null);
      setTicketFeedback(
        `Ticket ${created.ticket_number} submitted. Our team (${OFFICIAL_SUPPORT_EMAIL}) will respond inside this ticket.`
      );
      await loadTickets();
      setSelectedTicket(created);
    } catch (err) {
      setTicketFeedback(err.message);
    } finally {
      setCreatingTicket(false);
    }
  };

  const handleSendTicketReply = async (e) => {
    e.preventDefault();
    if (!supabase || !selectedTicket || !replyText.trim()) return;
    const { data, error } = await supabase
      .from("support_ticket_messages")
      .insert({
        ticket_id: selectedTicket.id,
        sender_id: user.id,
        sender_role: role === "admin" ? "admin" : "user",
        message: replyText.trim(),
      })
      .select("*, sender:profiles(full_name, role)")
      .single();

    if (!error && data) {
      setTicketReplies((prev) => [...prev, data]);
      setReplyText("");
    }
  };

  const copyMessage = (id, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-950 dark:text-white">
            {t("support.title")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("support.subtitle")}
          </p>
        </div>

        <a
          href={OFFICIAL_SUPPORT_MAILTO}
          className="estage-btn-secondary"
        >
          <Mail className="h-4 w-4 text-violet-600" />
          <span>{OFFICIAL_SUPPORT_EMAIL}</span>
        </a>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => switchTab("ai")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === "ai"
              ? "bg-violet-600 text-white shadow-glow"
              : "estage-btn-secondary"
          }`}
        >
          <Bot className="h-4 w-4" />
          <span>{t("support.aiTab")}</span>
        </button>
        <button
          type="button"
          onClick={() => switchTab("tickets")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
            activeTab === "tickets"
              ? "bg-violet-600 text-white shadow-glow"
              : "estage-btn-secondary"
          }`}
        >
          <Ticket className="h-4 w-4" />
          <span>
            {t("support.ticketsTab")} ({tickets.length})
          </span>
        </button>
      </div>

      {activeTab === "ai" ? (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          {/* Conversations Sidebar */}
          <aside className="estage-card flex h-[590px] flex-col p-4">
            <button
              type="button"
              onClick={handleNewConversation}
              className="estage-btn-primary w-full !py-2 text-xs"
            >
              <MessageSquarePlus className="h-4 w-4" />
              <span>{t("support.newConversation")}</span>
            </button>

            <p className="mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {t("support.conversationHistory")}
            </p>
            <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto">
              {conversations.length === 0 ? (
                <p className="text-xs text-slate-400">No conversations yet.</p>
              ) : (
                conversations.map((c) => (
                  <div
                    key={c.id}
                    className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                      activeConvId === c.id
                        ? "bg-violet-50 font-semibold text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"
                        : "hover:bg-lavender-100/70 dark:hover:bg-navy-850"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectConversation(c.id)}
                      className="min-w-0 flex-1 truncate text-start"
                    >
                      {c.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteConversation(c.id)}
                      className="opacity-0 text-slate-400 hover:text-rose-600 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-3 border-t border-lavender-100 pt-3 text-[11px] text-slate-500 dark:border-navy-800">
              <p className="font-semibold text-navy-950 dark:text-white">
                {t("support.officialEmailLabel")}
              </p>
              <a
                href={OFFICIAL_SUPPORT_MAILTO}
                className="mt-0.5 block break-all font-medium text-violet-600 underline dark:text-violet-300"
              >
                {OFFICIAL_SUPPORT_EMAIL}
              </a>
            </div>
          </aside>

          {/* Main AI Chat Area */}
          <div className="estage-card flex h-[590px] flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lavender-200 bg-gradient-to-r from-violet-700 to-blue-600 px-5 py-3.5 text-white dark:border-navy-800">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold">
                    E-STAGE AI Support
                  </h2>
                  <p className="text-[11px] text-lavender-100">
                    Multilingual: Moroccan Darija · العربية · Français · English
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={escalateToHumanTicket}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
              >
                <LifeBuoy className="h-3.5 w-3.5" />
                <span>{t("support.escalateHuman")}</span>
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto bg-lavender-50 p-5 dark:bg-navy-950">
              {messages.length === 0 && !streamingReply && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-lavender-200 bg-white p-4 text-xs text-slate-600 dark:border-navy-700 dark:bg-navy-900 dark:text-slate-300">
                    <p className="font-bold text-violet-700 dark:text-violet-300">
                      Hello {profile?.full_name || "there"}!
                    </p>
                    <p className="mt-1">
                      Ask me anything about E-STAGE in Moroccan Darija, Arabic, French, or English. If an issue requires human intervention, you can escalate to a Support Ticket or email{" "}
                      <a href={OFFICIAL_SUPPORT_MAILTO} className="underline">
                        {OFFICIAL_SUPPORT_EMAIL}
                      </a>
                      .
                    </p>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {SUGGESTED_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleSendAi(null, prompt)}
                        className="rounded-xl border border-lavender-200 bg-white p-3 text-start text-xs font-medium text-navy-950 transition hover:border-violet-400 hover:bg-violet-50/50 dark:border-navy-700 dark:bg-navy-900 dark:text-lavender-100"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => {
                const isArabic = /[\u0600-\u06FF]/.test(m.content);
                return (
                  <div
                    key={m.id}
                    dir={isArabic ? "rtl" : "ltr"}
                    className={
                      m.role === "user"
                        ? "ms-auto max-w-[82%] rounded-2xl rounded-te-none bg-violet-600 p-4 text-xs text-white shadow-sm"
                        : "max-w-[85%] rounded-2xl rounded-ts-none border border-lavender-200 bg-white p-4 text-xs text-slate-700 shadow-sm dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
                    }
                  >
                    <p className="whitespace-pre-line leading-relaxed">{m.content}</p>
                    {m.role === "assistant" && (
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => copyMessage(m.id, m.content)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-violet-600"
                        >
                          {copiedId === m.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {streamingReply && (
                <div
                  dir={/[\u0600-\u06FF]/.test(streamingReply) ? "rtl" : "ltr"}
                  className="max-w-[85%] rounded-2xl rounded-ts-none border border-lavender-200 bg-white p-4 text-xs text-slate-700 shadow-sm dark:border-navy-700 dark:bg-navy-900 dark:text-slate-200"
                >
                  <p className="whitespace-pre-line leading-relaxed">{streamingReply}</p>
                </div>
              )}

              {sendingAi && !streamingReply && (
                <div className="inline-flex items-center gap-1.5 rounded-2xl border border-lavender-200 bg-white px-4 py-3 text-xs text-slate-500 dark:border-navy-700 dark:bg-navy-900">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600 [animation-delay:0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600 [animation-delay:0.3s]" />
                </div>
              )}

              {aiConfigNotice && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-700/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <div className="space-y-2">
                      <p className="font-bold">{t("support.aiNotConfiguredTitle")}</p>
                      <p>{aiConfigNotice}</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={escalateToHumanTicket}
                          className="estage-btn-primary !px-3 !py-1.5 text-xs"
                        >
                          {t("support.createTicket")}
                        </button>
                        <a
                          href={OFFICIAL_SUPPORT_MAILTO}
                          className="estage-btn-secondary !px-3 !py-1.5 text-xs"
                        >
                          {OFFICIAL_SUPPORT_EMAIL}
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {aiError && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <span>{aiError}</span>
                  <button
                    type="button"
                    onClick={() => handleSendAi(null, messages[messages.length - 1]?.content)}
                    className="inline-flex items-center gap-1 font-semibold underline"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry
                  </button>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSendAi}
              className="border-t border-lavender-200 bg-white p-4 dark:border-navy-800 dark:bg-navy-900"
            >
              {attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {attachments.map((a) => (
                    <Badge key={a.name} variant="violet">
                      {a.name}
                    </Badge>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2">
                <label className="cursor-pointer rounded-xl border border-lavender-200 p-2.5 text-slate-500 hover:bg-lavender-100 dark:border-navy-700 dark:hover:bg-navy-800">
                  <Paperclip className="h-4 w-4" />
                  <input
                    type="file"
                    multiple
                    onChange={handleAttachmentPick}
                    className="hidden"
                  />
                </label>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Write in Darija, العربية, Français, or English..."
                  className="estage-input min-w-0 flex-1"
                />
                <button
                  type="submit"
                  disabled={sendingAi}
                  className="estage-btn-primary !px-4"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* Human Support Tickets Tab */
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          {/* Submit New Ticket */}
          <form onSubmit={handleCreateTicket} className="estage-card p-6 space-y-4">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-navy-950 dark:text-white">
              <Plus className="h-4 w-4 text-violet-600" />
              {t("support.createTicket")}
            </h2>

            {ticketFeedback && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                {ticketFeedback}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Category</label>
                <select
                  value={ticketForm.category}
                  onChange={(e) =>
                    setTicketForm((f) => ({ ...f, category: e.target.value }))
                  }
                  className="estage-input"
                >
                  <option value="general">General Support</option>
                  <option value="account">Account & Login</option>
                  <option value="cv_scanner">CV Scanner</option>
                  <option value="matching">Matching & Directory</option>
                  <option value="premium">Premium Apply</option>
                  <option value="company_verification">Company Verification</option>
                  <option value="ats">Application Tracking (ATS)</option>
                  <option value="technical">Technical Issue</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Priority</label>
                <select
                  value={ticketForm.priority}
                  onChange={(e) =>
                    setTicketForm((f) => ({ ...f, priority: e.target.value }))
                  }
                  className="estage-input"
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Subject *</label>
              <input
                value={ticketForm.subject}
                onChange={(e) =>
                  setTicketForm((f) => ({ ...f, subject: e.target.value }))
                }
                placeholder="Brief summary of your issue"
                className="estage-input"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Description *</label>
              <textarea
                rows={4}
                value={ticketForm.description}
                onChange={(e) =>
                  setTicketForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Describe what happened and how we can help..."
                className="estage-input"
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Optional Attachment (Max 5 MB)
              </label>
              <input
                type="file"
                onChange={(e) => setTicketFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={creatingTicket}
              className="estage-btn-primary w-full"
            >
              <Send className="h-4 w-4" />
              <span>{creatingTicket ? "Submitting..." : t("support.createTicket")}</span>
            </button>

            <p className="text-center text-[11px] text-slate-400">
              Official Support Email:{" "}
              <a href={OFFICIAL_SUPPORT_MAILTO} className="underline">
                {OFFICIAL_SUPPORT_EMAIL}
              </a>
            </p>
          </form>

          {/* Ticket History & Thread */}
          <div className="estage-card p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-navy-950 dark:text-white">
              Your Support Tickets
            </h2>

            {tickets.length === 0 ? (
              <p className="text-xs text-slate-500">No support tickets submitted yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {tickets.map((tk) => (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => setSelectedTicket(tk)}
                    className={`w-full rounded-xl border p-3.5 text-left text-xs transition ${
                      selectedTicket?.id === tk.id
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
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {tk.category} · {new Date(tk.created_at).toLocaleDateString()}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {selectedTicket && (
              <div className="space-y-3 border-t border-lavender-100 pt-4 text-xs dark:border-navy-800">
                <div className="rounded-xl bg-lavender-50 p-3.5 dark:bg-navy-850">
                  <p className="font-bold text-navy-950 dark:text-white">
                    {selectedTicket.subject}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-slate-600 dark:text-slate-300">
                    {selectedTicket.description}
                  </p>
                </div>

                <div className="max-h-48 space-y-2 overflow-y-auto">
                  {ticketReplies.map((r) => (
                    <div
                      key={r.id}
                      className={`rounded-xl p-3 ${
                        r.sender_role === "admin"
                          ? "bg-violet-50 text-violet-950 dark:bg-violet-950/30 dark:text-violet-100"
                          : "bg-slate-100 dark:bg-navy-850"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span>{r.sender?.full_name || r.sender_role}</span>
                        <span className="text-slate-400">
                          {new Date(r.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-pre-line">{r.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendTicketReply} className="flex gap-2">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply..."
                    className="estage-input flex-1"
                  />
                  <button type="submit" className="estage-btn-primary !px-4">
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}