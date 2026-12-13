// Shared LLM & Rate Limiting Helper for E-STAGE Edge Functions
// Reads secrets exclusively from Deno.env (Supabase Secrets). Never hardcoded.

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export function getProviderConfig() {
  const openaiKey = Deno.env.get("OPENAI_API_KEY")?.trim() || "";
  const openaiBaseUrl =
    Deno.env.get("OPENAI_BASE_URL")?.trim().replace(/\/+$/, "") ||
    "https://api.openai.com/v1";
  const openaiModel = Deno.env.get("OPENAI_MODEL")?.trim() || "gpt-4o-mini";

  const geminiKey = Deno.env.get("GEMINI_API_KEY")?.trim() || "";
  const geminiModel =
    Deno.env.get("GEMINI_MODEL")?.trim() || "gemini-2.0-flash";

  if (openaiKey) {
    return {
      configured: true,
      provider: "openai",
      apiKey: openaiKey,
      baseUrl: openaiBaseUrl,
      model: openaiModel,
    };
  }
  if (geminiKey) {
    return {
      configured: true,
      provider: "gemini",
      apiKey: geminiKey,
      model: geminiModel,
    };
  }
  return { configured: false, provider: null };
}

export async function callLLM({
  messages,
  temperature = 0.4,
  maxTokens = 900,
  jsonMode = false,
}: {
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
}): Promise<{ text: string; provider: string; model: string }> {
  const cfg = getProviderConfig();
  if (!cfg.configured) {
    throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  }

  if (cfg.provider === "openai") {
    const payload: Record<string, unknown> = {
      model: cfg.model,
      messages,
      temperature,
      max_tokens: maxTokens,
    };
    if (jsonMode) {
      payload.response_format = { type: "json_object" };
    }

    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 300)}`);
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim() || "";
    return { text, provider: "openai", model: cfg.model! };
  }

  // Gemini REST API
  const systemMsg = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${cfg.model}:generateContent?key=${cfg.apiKey}`;
  const body: Record<string, unknown> = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: maxTokens,
      ...(jsonMode ? { responseMimeType: "application/json" } : {}),
    },
  };
  if (systemMsg) {
    body.systemInstruction = { parts: [{ text: systemMsg }] };
  }

  const res = await fetch(geminiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p: { text?: string }) => p.text || "")
      .join("")
      .trim() || "";

  return { text, provider: "gemini", model: cfg.model! };
}

export async function checkRateLimit(
  supabaseAdmin: {
    from: (table: string) => any;
  },
  userId: string,
  maxPerWindow = 25,
  windowMinutes = 10
): Promise<{ allowed: boolean; remaining: number }> {
  const now = new Date();
  const bucketMs = windowMinutes * 60 * 1000;
  const windowStart = new Date(
    Math.floor(now.getTime() / bucketMs) * bucketMs
  ).toISOString();

  const { data: existing } = await supabaseAdmin
    .from("ai_rate_limits")
    .select("request_count")
    .eq("user_id", userId)
    .eq("window_start", windowStart)
    .maybeSingle();

  const currentCount = existing?.request_count || 0;
  if (currentCount >= maxPerWindow) {
    return { allowed: false, remaining: 0 };
  }

  await supabaseAdmin.from("ai_rate_limits").upsert({
    user_id: userId,
    window_start: windowStart,
    request_count: currentCount + 1,
  });

  return { allowed: true, remaining: maxPerWindow - (currentCount + 1) };
}
