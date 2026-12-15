import { NextResponse } from "next/server";
import { buildTermGenerationMessages, normalizeGeneratedTerm } from "@/lib/ai/dictionaryTaste";
import { generateStructuredJson, getPublicAiStatus } from "@/lib/ai/provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 20;
const rateBuckets = new Map();

function checkRateLimit(clientKey) {
  const now = Date.now();
  const bucket = rateBuckets.get(clientKey);
  if (!bucket || now - bucket.windowStart >= RATE_WINDOW_MS) {
    rateBuckets.set(clientKey, { windowStart: now, count: 1 });
    // Prevent unbounded growth across long-lived processes.
    if (rateBuckets.size > 500) {
      for (const [key, entry] of rateBuckets) {
        if (now - entry.windowStart >= RATE_WINDOW_MS) rateBuckets.delete(key);
      }
    }
    return true;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) return false;
  bucket.count += 1;
  return true;
}

function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "local";
}

export async function GET() {
  return NextResponse.json(getPublicAiStatus());
}

export async function POST(request) {
  const clientIp = getClientIp(request);
  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "生成过于频繁，请稍后再试。", code: "RATE_LIMITED" },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "请求体需要为合法 JSON。", code: "INVALID_JSON" },
      { status: 400 }
    );
  }

  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const mode = body?.mode === "random" || !prompt ? "random" : "prompt";
  const previousDefinitions = Array.isArray(body?.previousDefinitions)
    ? body.previousDefinitions
        .filter((item) => typeof item === "string" && item.trim())
        .map((item) => item.trim().slice(0, 200))
        .slice(0, 5)
    : [];

  if (prompt.length > 200) {
    return NextResponse.json(
      { error: "灵感或关键词请控制在 200 字以内。", code: "PROMPT_TOO_LONG" },
      { status: 400 }
    );
  }

  const { system, user } = buildTermGenerationMessages({
    prompt,
    mode,
    previousDefinitions,
  });

  try {
    const result = await generateStructuredJson({
      system,
      user,
      temperature: mode === "random" ? 0.95 : 0.9,
    });
    const entry = normalizeGeneratedTerm(result.data);

    return NextResponse.json({
      ...entry,
      provider: result.provider,
      model: result.model,
    });
  } catch (error) {
    const code = error?.code || "GENERATION_FAILED";
    const status = code === "AI_NOT_CONFIGURED" ? 503 : 502;
    return NextResponse.json(
      {
        error: error?.message || "AI 生成词条失败，请稍后重试。",
        code,
      },
      { status }
    );
  }
}
