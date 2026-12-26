import { NextRequest } from "next/server";
import type { Day, Slot } from "@/lib/ai-acquisition/types";
import { CatalogUnavailableError, getCatalog } from "@/lib/crewplay/catalog";
import { toTai } from "@/lib/crewplay/districts";
import { mobileError, mobileJson, mobileOptions } from "@/lib/mobile/http";
import { DAY_OPTIONS, facets, listSessions, parsePrefs, SLOT_OPTIONS, type SessionQuery } from "@/lib/mobile/sessions";

export const dynamic = "force-dynamic";
export const OPTIONS = mobileOptions;

const count = (value: string | null, max: number) => {
  const n = Number(value);
  return value !== null && Number.isInteger(n) && n >= 0 ? Math.min(n, max) : null;
};

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const day = params.get("day") as Day | null;
  const slot = params.get("slot") as Slot | null;

  try {
    const catalog = await getCatalog();
    const query: SessionQuery = {
      sport: params.get("sport")?.slice(0, 10) || undefined,
      city: toTai(params.get("city")?.slice(0, 10) ?? "") || undefined,
      day: day && DAY_OPTIONS.includes(day) ? day : undefined,
      slot: slot && SLOT_OPTIONS.some((o) => o.value === slot) ? slot : undefined,
      q: params.get("q")?.slice(0, 40) || undefined,
      prefs: parsePrefs(params),
    };
    const { sessions, unknownDay } = listSessions(catalog.teams, query);
    // Without `limit` the whole list is returned, which is what build 1.0.0 expects.
    const offset = count(params.get("offset"), 10_000) ?? 0;
    const limit = count(params.get("limit"), 100);

    return mobileJson({
      sessions: limit === null ? sessions : sessions.slice(offset, offset + limit),
      total: sessions.length,
      unknownDay,
      facets: facets(catalog.teams, query),
      sourceTotal: catalog.sourceTotal,
      updatedAt: catalog.updatedAt,
      stale: catalog.stale,
      sample: false,
    });
  } catch (err) {
    if (!(err instanceof CatalogUnavailableError)) console.error("mobile sessions failed", err);
    return mobileError("暫時無法取得 CrewPlay 官網的揪團資料，請稍後再試", 503);
  }
}
