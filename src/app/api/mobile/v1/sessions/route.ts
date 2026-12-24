import { NextRequest } from "next/server";
import { mobileJson, mobileOptions } from "@/lib/mobile/http";
import {
  DAY_OPTIONS,
  listSessions,
  parsePrefs,
  SPORT_OPTIONS,
} from "@/lib/mobile/sessions";
import type { Day, Sport } from "@/lib/ai-acquisition/types";

export const OPTIONS = mobileOptions;

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const sport = params.get("sport") as Sport | null;
  const day = params.get("day") as Day | null;

  const sessions = listSessions({
    sport: sport && SPORT_OPTIONS.includes(sport) ? sport : undefined,
    day: day && DAY_OPTIONS.includes(day) ? day : undefined,
    city: params.get("city") || undefined,
    q: params.get("q")?.slice(0, 40) || undefined,
    prefs: parsePrefs(params),
  });

  return mobileJson({ sessions, total: sessions.length, sample: true });
}
