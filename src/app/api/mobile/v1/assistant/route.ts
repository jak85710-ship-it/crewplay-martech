import { NextRequest } from "next/server";
import { CatalogUnavailableError, getCatalog } from "@/lib/crewplay/catalog";
import { runAssistant, type AssistantDefaults, type AssistantOptions } from "@/lib/mobile/assistant";
import { llmEnabled } from "@/lib/mobile/assistant/llm";
import { getAuthUser } from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";
export const OPTIONS = mobileOptions;

const MODEL_PER_MINUTE = 8;
const MODEL_PER_DAY = 100;
const DAY_MS = 86_400_000;

/** The paid model answers only signed-in users within their limit; everyone else gets the rules engine. */
async function modelFor(request: NextRequest): Promise<AssistantOptions["model"]> {
  if (!llmEnabled()) return null;
  const user = await getAuthUser(request).catch(() => null);
  if (!user) return null;
  if (rateLimited(`assistant-llm:${user.id}`, MODEL_PER_MINUTE) || rateLimited(`assistant-llm-day:${user.id}`, MODEL_PER_DAY, DAY_MS)) return null;
  const terms = [user.name, user.email, user.profile?.name, user.profile?.contact];
  return { privateTerms: terms.filter((t): t is string => typeof t === "string" && t.length > 0) };
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 300) return mobileError("請輸入 1 到 300 字的訊息");

  const strings = (value: unknown, count: number, length: number) =>
    Array.isArray(value) ? value.filter((h): h is string => typeof h === "string").slice(-count).map((h) => h.slice(0, length)) : [];

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`assistant:${ip}`, 30)) return mobileError("操作太頻繁，請稍後再試", 429);

  try {
    const catalog = await getCatalog();
    return mobileJson(
      await runAssistant(
        catalog,
        {
          text,
          history: strings(body?.history, 10, 300),
          defaults: (body?.defaults && typeof body.defaults === "object" ? body.defaults : {}) as AssistantDefaults,
          shown: Array.isArray(body?.shown) ? strings(body.shown, 5, 40) : undefined,
          focusId: typeof body?.focusId === "string" ? body.focusId.slice(0, 40) : body?.focusId === null ? null : undefined,
        },
        { model: await modelFor(request) }
      )
    );
  } catch (err) {
    if (!(err instanceof CatalogUnavailableError)) console.error("mobile assistant failed", err);
    return mobileError("暫時無法取得 CrewPlay 官網的揪團資料，請稍後再試", 503);
  }
}
