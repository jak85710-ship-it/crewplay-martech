import { NextRequest } from "next/server";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";
import { runAssistant, type AssistantDefaults } from "@/lib/mobile/assistant";

export const OPTIONS = mobileOptions;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 300) return mobileError("請輸入 1 到 300 字的訊息");

  const history = Array.isArray(body?.history)
    ? body.history.filter((h): h is string => typeof h === "string").slice(-10).map((h) => h.slice(0, 300))
    : [];

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`assistant:${ip}`, 30)) return mobileError("操作太頻繁，請稍後再試", 429);

  return mobileJson(runAssistant(history, text, (body?.defaults ?? {}) as AssistantDefaults));
}
