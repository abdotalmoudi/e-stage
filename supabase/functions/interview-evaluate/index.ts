import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  callLLM,
  checkRateLimit,
  getProviderConfig,
} from "../_shared/llm.ts";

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

    const cfg = getProviderConfig();
    if (!cfg.configured) {
      return jsonResponse(
        {
          configured: false,
          error:
            "AI Interview evaluation requires an LLM API key (OPENAI_API_KEY or GEMINI_API_KEY) configured in Supabase Secrets.",
        },
        503
      );
    }

    const adminClient = serviceRoleKey
      ? createClient(supabaseUrl, serviceRoleKey)
      : userClient;

    const rate = await checkRateLimit(adminClient, user.id, 30, 10);
    if (!rate.allowed) {
      return jsonResponse(
        { error: "Rate limit reached. Please wait a few minutes and try again." },
        429
      );
    }

    const body = await req.json();
    const action = body?.action;

    if (action === "generate_questions") {
      const mode = body?.mode === "hr" ? "hr" : "technical";
      const targetRole = String(body?.targetRole || "Internship Candidate").slice(0, 120);
      const sector = String(body?.sector || "Technology & Engineering").slice(0, 100);
      const language = ["fr", "ar", "en", "darija"].includes(body?.language)
        ? body.language
        : "en";
      const skills = Array.isArray(body?.skills)
        ? body.skills.slice(0, 12).map((s: unknown) => String(s))
        : [];

      const langLabel =
        language === "fr"
          ? "French"
          : language === "ar"
          ? "Arabic"
          : language === "darija"
          ? "Moroccan Darija"
          : "English";

      const prompt = `Generate 4 realistic ${
        mode === "hr" ? "HR & Behavioral" : "Technical"
      } internship interview questions in ${langLabel} for a Moroccan university candidate targeting "${targetRole}" in the "${sector}" sector.
Candidate skills: ${skills.length ? skills.join(", ") : "General academic background"}.

Return strictly valid JSON in this exact shape:
{
  "questions": [
    { "index": 1, "question": "...", "focus": "..." },
    { "index": 2, "question": "...", "focus": "..." },
    { "index": 3, "question": "...", "focus": "..." },
    { "index": 4, "question": "...", "focus": "..." }
  ]
}`;

      const result = await callLLM({
        messages: [
          {
            role: "system",
            content:
              "You are a senior Moroccan internship recruiter and technical interviewer. Output valid JSON only.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.5,
        maxTokens: 900,
        jsonMode: true,
      });

      const parsed = JSON.parse(result.text);
      return jsonResponse({
        configured: true,
        provider: result.provider,
        questions: Array.isArray(parsed?.questions) ? parsed.questions : [],
      });
    }

    if (action === "evaluate_answer") {
      const mode = body?.mode === "hr" ? "hr" : "technical";
      const questionText = String(body?.questionText || "").trim();
      const userAnswer = String(body?.userAnswer || "").trim();
      const targetRole = String(body?.targetRole || "Internship Candidate").slice(0, 120);
      const language = ["fr", "ar", "en", "darija"].includes(body?.language)
        ? body.language
        : "en";

      if (!questionText || userAnswer.length < 10) {
        return jsonResponse(
          { error: "Please provide an answer of at least 10 characters." },
          400
        );
      }

      const langLabel =
        language === "fr"
          ? "French"
          : language === "ar"
          ? "Arabic"
          : language === "darija"
          ? "Moroccan Darija"
          : "English";

      const evalPrompt = `Evaluate this ${
        mode === "hr" ? "HR & Behavioral" : "Technical"
      } internship interview answer in ${langLabel} for the role "${targetRole}".

Question: ${questionText}
Candidate Answer: ${userAnswer}

Score strictly and honestly from 0 to 100 based on relevance, clarity, structure (e.g., STAR method for HR or concrete technical accuracy for Technical), and depth. Do not give inflated scores for vague or off-topic answers.

Return strictly valid JSON:
{
  "score": 0,
  "feedback": "Concise, actionable evaluation paragraph",
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1", "improvement 2"]
}`;

      const result = await callLLM({
        messages: [
          {
            role: "system",
            content:
              "You are an objective, strict internship interview evaluator. Respond in valid JSON only.",
          },
          { role: "user", content: evalPrompt },
        ],
        temperature: 0.25,
        maxTokens: 700,
        jsonMode: true,
      });

      const parsed = JSON.parse(result.text);
      const clampedScore = Math.max(
        0,
        Math.min(100, Math.round(Number(parsed?.score ?? 0)))
      );

      return jsonResponse({
        configured: true,
        provider: result.provider,
        score: clampedScore,
        feedback: String(parsed?.feedback || ""),
        strengths: Array.isArray(parsed?.strengths) ? parsed.strengths : [],
        improvements: Array.isArray(parsed?.improvements)
          ? parsed.improvements
          : [],
      });
    }

    return jsonResponse({ error: "Unsupported action." }, 400);
  } catch (err: any) {
    console.error("interview-evaluate error:", err);
    return jsonResponse(
      { error: err?.message || "Failed to evaluate interview response." },
      500
    );
  }
});
