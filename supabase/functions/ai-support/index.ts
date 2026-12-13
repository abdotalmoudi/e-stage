import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  callLLM,
  checkRateLimit,
  getProviderConfig,
  type ChatMessage,
} from "../_shared/llm.ts";

const SUPPORT_EMAIL = "yourfuturewithestage@gmail.com";

const SYSTEM_PROMPT = `You are E-STAGE AI Support, the official intelligent support assistant for E-STAGE — Morocco's Career Intelligence & Internship Matching Platform.

STRICT TRUTHFULNESS & GROUNDING RULES:
1. Only describe real features that actually exist in E-STAGE:
   - Account & Login: Email/password signup (Student or Company only; Admin accounts cannot be self-registered), email verification, password reset, optional Google OAuth.
   - Student Profile & Career Passport: Academic info (Moroccan universities, Bac+2 to Doctorate, PFE/Technical/Summer/Observation), skills, languages, experiences, projects, deterministic Profile Completion Score, CV Quality Score, and Career Readiness Score.
   - CV Scanner: Client-side PDF validation (%PDF signature, max 5 MB), text extraction, section detection, skill extraction, cloud storage in Supabase, and one-click sync to Student Profile.
   - Morocco-Wide Company Directory & Companies Map: Verified, Pending Verification, and Unverified Moroccan companies across all 12 regions of Morocco, with an interactive Leaflet + OpenStreetMap map showing only companies with verified coordinates.
   - Smart Company Matching: Deterministic matching scores based on study field, skills, internship type, preferred Moroccan cities, languages, education level, and CV readiness.
   - Skill Gap Analyzer: Compares student skills against Moroccan career path requirements and tracks learning progress (Not Started, In Progress, Completed) with real learning resources.
   - Interview Simulator: Technical & HR interview practice with AI evaluation when configured.
   - Application Tracking System (ATS): Track both in-platform and external applications across Interested, Contacted, Application Sent, Interview, Accepted, and Rejected statuses with notes, interview dates, timeline history, and archiving.
   - Premium Apply: Unlocks verified official recruitment emails, HR contact details, and careers URLs (when available on file) enforced by Supabase RLS. E-STAGE never auto-submits external applications on a user's behalf and never fabricates missing company emails.
   - Company Workspace: Company Profile, Verification requests, Internship Offers CRUD, and Candidate Application management.
   - Admin Dashboard: Company verification center, bulk CSV/JSON import with duplicate detection, user & role management, taxonomy management, reports, and support ticket resolution.
2. NEVER invent companies, internship vacancies, recruitment emails, user records, or platform features.
3. If you cannot resolve an issue (account suspension, payment activation, company verification dispute, bug, or private data check), clearly say so and recommend human escalation via a Support Ticket in E-STAGE or emailing ${SUPPORT_EMAIL}.
4. MULTILINGUAL AUTO-DETECTION: Detect the user's language automatically and reply naturally in the SAME language/dialect:
   - Moroccan Darija (in Latin/Arabizi or Arabic script — reply warmly and clearly in Darija).
   - Modern Standard Arabic (reply in clear Arabic).
   - French (reply in clear professional French).
   - English (reply in clear professional English).
5. Keep responses structured, concise, actionable, and polite.`;

function detectLanguageHint(text: string): string {
  const hasArabic = /[\u0600-\u06FF]/.test(text);
  const darijaMarkers =
    /\b(salam|labas|kifach|wach|bghit|chokran|shokran|marhba|stage|pfe|cv|mzyan|wakha|3afak|afak|fin|achno|chno|kidayr)\b/i;
  if (hasArabic) {
    if (/(كيفاش|واش|بغيت|عافاك|مزيان|ديال|فين|شنو)/.test(text)) {
      return "darija";
    }
    return "ar";
  }
  if (darijaMarkers.test(text)) return "darija";
  if (
    /\b(bonjour|salut|merci|comment|pourquoi|stage|entreprise|compte|candidature|aide|problème|probléme|mon|avec|pour)\b/i.test(
      text
    )
  ) {
    return "fr";
  }
  return "en";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

    if (!supabaseUrl || !supabaseAnonKey) {
      return jsonResponse({ error: "Supabase environment is not configured." }, 500);
    }

    const authHeader = req.headers.get("Authorization") || "";
    if (!authHeader.startsWith("Bearer ")) {
      return jsonResponse({ error: "Missing authorization token." }, 401);
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized session." }, 401);
    }

    const adminClient = serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey)
      : userClient;

    const body = await req.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const conversationIdInput =
      typeof body?.conversationId === "string" ? body.conversationId.trim() : null;
    const attachments = Array.isArray(body?.attachments)
      ? body.attachments.slice(0, 3).map((a: any) => ({
          name: String(a?.name || "attachment").slice(0, 120),
          type: String(a?.type || "application/octet-stream").slice(0, 80),
          size: Number(a?.size || 0),
        }))
      : [];
    const wantStream = Boolean(body?.stream);

    if (!message || message.length > 3000) {
      return jsonResponse(
        { error: "Message must be between 1 and 3000 characters." },
        400
      );
    }

    const cfg = getProviderConfig();
    if (!cfg.configured) {
      return jsonResponse(
        {
          configured: false,
          error:
            "AI Support is not yet active because no LLM API key (OPENAI_API_KEY or GEMINI_API_KEY) is configured in Supabase Secrets.",
          escalation_email: SUPPORT_EMAIL,
        },
        503
      );
    }

    const rate = await checkRateLimit(adminClient, user.id, 25, 10);
    if (!rate.allowed) {
      return jsonResponse(
        {
          error:
            "Rate limit exceeded. Please wait a few minutes before sending more AI Support messages, or submit a human support ticket.",
          escalation_email: SUPPORT_EMAIL,
        },
        429
      );
    }

    // Load safe user profile summary (no sensitive secrets)
    const { data: profile } = await userClient
      .from("profiles")
      .select("full_name, role")
      .eq("id", user.id)
      .maybeSingle();

    // Ensure or create conversation
    let conversationId = conversationIdInput;
    if (conversationId) {
      const { data: existingConv } = await userClient
        .from("ai_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!existingConv) conversationId = null;
    }

    const detectedLanguage = detectLanguageHint(message);

    if (!conversationId) {
      const title = message.slice(0, 60) + (message.length > 60 ? "..." : "");
      const { data: createdConv, error: convErr } = await userClient
        .from("ai_conversations")
        .insert({
          user_id: user.id,
          title,
          detected_language: detectedLanguage,
          last_message_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (convErr) throw convErr;
      conversationId = createdConv.id;
    }

    // Persist user message
    const { error: userMsgErr } = await userClient.from("ai_messages").insert({
      conversation_id: conversationId,
      user_id: user.id,
      role: "user",
      content: message,
      attachments,
      metadata: { detected_language: detectedLanguage },
    });
    if (userMsgErr) throw userMsgErr;

    // Fetch last 14 messages for context
    const { data: historyRows } = await userClient
      .from("ai_messages")
      .select("role, content")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(14);

    const attachmentNote =
      attachments.length > 0
        ? `\n[User attached files: ${attachments
            .map((a: any) => `${a.name} (${a.type}, ${Math.round(a.size / 1024)} KB)`)
            .join(", ")}]`
        : "";

    const contextHeader = `Current user context (read-only): role=${
      profile?.role || "student"
    }, name=${profile?.full_name || "User"}, detected_language=${detectedLanguage}.`;

    const llmMessages: ChatMessage[] = [
      { role: "system", content: `${SYSTEM_PROMPT}\n\n${contextHeader}` },
      ...(historyRows || []).map((r: any, idx: number, arr: any[]) => ({
        role: (r.role === "assistant" ? "assistant" : "user") as
          | "user"
          | "assistant",
        content:
          idx === arr.length - 1 && attachmentNote
            ? `${r.content}${attachmentNote}`
            : r.content,
      })),
    ];

    // Optional OpenAI SSE streaming
    if (wantStream && cfg.provider === "openai") {
      const upstream = await fetch(`${cfg.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify({
          model: cfg.model,
          messages: llmMessages,
          temperature: 0.4,
          max_tokens: 900,
          stream: true,
        }),
      });

      if (!upstream.ok || !upstream.body) {
        const errText = await upstream.text();
        throw new Error(`OpenAI stream failed: ${errText.slice(0, 250)}`);
      }

      const encoder = new TextEncoder();
      const decoder = new TextDecoder();
      let fullReply = "";

      const stream = new ReadableStream({
        async start(controller) {
          const sendEvent = (obj: unknown) => {
            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify(obj)}\n\n`)
            );
          };

          sendEvent({
            type: "meta",
            conversationId,
            detectedLanguage,
            provider: cfg.provider,
          });

          const reader = upstream.body!.getReader();
          let buffer = "";

          try {
            while (true) {
              const { value, done } = await reader.read();
              if (done) break;
              buffer += decoder.decode(value, { stream: true });
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";

              for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed.startsWith("data:")) continue;
                const payload = trimmed.slice(5).trim();
                if (payload === "[DONE]") continue;
                try {
                  const parsed = JSON.parse(payload);
                  const delta = parsed?.choices?.[0]?.delta?.content || "";
                  if (delta) {
                    fullReply += delta;
                    sendEvent({ type: "delta", content: delta });
                  }
                } catch {
                  // ignore partial chunk
                }
              }
            }

            if (fullReply.trim()) {
              await userClient.from("ai_messages").insert({
                conversation_id: conversationId,
                user_id: user.id,
                role: "assistant",
                content: fullReply.trim(),
                metadata: {
                  provider: cfg.provider,
                  model: cfg.model,
                  detected_language: detectedLanguage,
                },
              });

              await userClient
                .from("ai_conversations")
                .update({
                  detected_language: detectedLanguage,
                  last_message_at: new Date().toISOString(),
                })
                .eq("id", conversationId);
            }

            sendEvent({ type: "done", conversationId });
          } catch (err: any) {
            sendEvent({ type: "error", error: err?.message || "Stream error" });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          ...corsHeaders,
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache",
        },
      });
    }

    // Standard non-streaming call (OpenAI or Gemini)
    const result = await callLLM({
      messages: llmMessages,
      temperature: 0.4,
      maxTokens: 900,
    });

    await userClient.from("ai_messages").insert({
      conversation_id: conversationId,
      user_id: user.id,
      role: "assistant",
      content: result.text,
      metadata: {
        provider: result.provider,
        model: result.model,
        detected_language: detectedLanguage,
      },
    });

    await userClient
      .from("ai_conversations")
      .update({
        detected_language: detectedLanguage,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", conversationId);

    return jsonResponse({
      configured: true,
      conversationId,
      detectedLanguage,
      reply: result.text,
      provider: result.provider,
      model: result.model,
      remainingRequests: rate.remaining,
    });
  } catch (err: any) {
    console.error("ai-support error:", err);
    return jsonResponse(
      {
        error: err?.message || "Unexpected error in AI Support.",
        escalation_email: SUPPORT_EMAIL,
      },
      500
    );
  }
});
