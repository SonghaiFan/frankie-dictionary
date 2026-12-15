const DEFAULT_TIMEOUT_MS = 25000;

function trimEnv(name) {
  return process.env[name]?.trim() || "";
}

/**
 * Resolve configured AI provider from server environment variables.
 * Never exposes API key values to callers outside server execution.
 */
export function resolveAiProviderConfig() {
  const forced = trimEnv("AI_PROVIDER").toLowerCase();

  const candidates = {
    openai: () => {
      const apiKey = trimEnv("OPENAI_API_KEY") || trimEnv("AI_API_KEY");
      if (!apiKey) return null;
      return {
        provider: "openai",
        apiKey,
        baseUrl: (trimEnv("OPENAI_BASE_URL") || trimEnv("AI_BASE_URL") || "https://api.openai.com/v1").replace(/\/+$/, ""),
        model: trimEnv("OPENAI_MODEL") || trimEnv("AI_MODEL") || "gpt-4.1-mini",
      };
    },
    openrouter: () => {
      const apiKey = trimEnv("OPENROUTER_API_KEY");
      if (!apiKey) return null;
      return {
        provider: "openrouter",
        apiKey,
        baseUrl: (trimEnv("OPENROUTER_BASE_URL") || "https://openrouter.ai/api/v1").replace(/\/+$/, ""),
        model: trimEnv("OPENROUTER_MODEL") || "google/gemini-2.5-flash",
      };
    },
    gemini: () => {
      const apiKey = trimEnv("GEMINI_API_KEY") || trimEnv("GOOGLE_AI_API_KEY");
      if (!apiKey) return null;
      return {
        provider: "gemini",
        apiKey,
        baseUrl: (trimEnv("GEMINI_BASE_URL") || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, ""),
        model: trimEnv("GEMINI_MODEL") || "gemini-2.5-flash",
      };
    },
    anthropic: () => {
      const apiKey = trimEnv("ANTHROPIC_API_KEY");
      if (!apiKey) return null;
      return {
        provider: "anthropic",
        apiKey,
        baseUrl: (trimEnv("ANTHROPIC_BASE_URL") || "https://api.anthropic.com/v1").replace(/\/+$/, ""),
        model: trimEnv("ANTHROPIC_MODEL") || "claude-sonnet-4-20250514",
      };
    },
  };

  if (forced && candidates[forced]) {
    return candidates[forced]();
  }

  for (const key of ["openai", "openrouter", "gemini", "anthropic"]) {
    const config = candidates[key]();
    if (config) return config;
  }

  return null;
}

export function getPublicAiStatus() {
  const config = resolveAiProviderConfig();
  if (!config) {
    return { configured: false, provider: null, model: null };
  }
  return {
    configured: true,
    provider: config.provider,
    model: config.model,
  };
}

export function extractJsonObject(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) {
    throw new Error("AI 返回了空内容，请重试。");
  }

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("无法解析 AI 返回的词条 JSON，请重试。");
  }
}

async function fetchWithTimeout(url, options, timeoutMs = DEFAULT_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("AI 生成超时，请稍后再试。");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAiCompatible(config, { system, user, temperature }) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${config.apiKey}`,
  };
  if (config.provider === "openrouter") {
    headers["HTTP-Referer"] = "https://dictionary.songhai.site";
    headers["X-Title"] = "Frankie Dictionary";
  }

  const response = await fetchWithTimeout(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: config.model,
      temperature,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`AI 服务请求失败 (${response.status})${detail ? `：${detail.slice(0, 160)}` : ""}`);
  }

  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  return extractJsonObject(content);
}

async function callGemini(config, { system, user, temperature }) {
  const url = `${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent?key=${encodeURIComponent(config.apiKey)}`;
  const response = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: {
        temperature,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Gemini 请求失败 (${response.status})${detail ? `：${detail.slice(0, 160)}` : ""}`);
  }

  const payload = await response.json();
  const parts = payload?.candidates?.[0]?.content?.parts ?? [];
  const text = parts.map((p) => p?.text || "").join("");
  return extractJsonObject(text);
}

async function callAnthropic(config, { system, user, temperature }) {
  const response = await fetchWithTimeout(`${config.baseUrl}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: config.model,
      max_tokens: 400,
      temperature,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Anthropic 请求失败 (${response.status})${detail ? `：${detail.slice(0, 160)}` : ""}`);
  }

  const payload = await response.json();
  const text = (payload?.content ?? [])
    .filter((block) => block?.type === "text")
    .map((block) => block.text)
    .join("");
  return extractJsonObject(text);
}

export async function generateStructuredJson({ system, user, temperature = 0.9 }) {
  const config = resolveAiProviderConfig();
  if (!config) {
    const error = new Error(
      "AI 服务暂未配置。请在环境变量中设置 OPENAI_API_KEY、OPENROUTER_API_KEY、GEMINI_API_KEY 或 ANTHROPIC_API_KEY。"
    );
    error.code = "AI_NOT_CONFIGURED";
    throw error;
  }

  let data;
  if (config.provider === "gemini") {
    data = await callGemini(config, { system, user, temperature });
  } else if (config.provider === "anthropic") {
    data = await callAnthropic(config, { system, user, temperature });
  } else {
    data = await callOpenAiCompatible(config, { system, user, temperature });
  }

  return {
    data,
    provider: config.provider,
    model: config.model,
  };
}
