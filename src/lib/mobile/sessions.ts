import { MOCK_SESSIONS, type MockSession } from "@/lib/ai-acquisition/mock-data";
import { scoreSession, type SessionPrefs } from "@/lib/ai-acquisition/recommend";
import type { Day, Level, Slot, Sport } from "@/lib/ai-acquisition/types";

export interface SessionDto extends MockSession {
  /** Path under the site root (public/venues), or null when the session has no photo. */
  photo: string | null;
  match: { score: number; reasons: string[] } | null;
}

// Photos shown on the app's session cards. Replace with per-venue uploads once venues are managed in the back office.
const SESSION_PHOTOS: Record<string, string> = {
  s1: "/venues/court.png",
  s2: "/venues/club-logo.png",
  s3: "/venues/flyer.png",
};

export interface SessionQuery {
  sport?: Sport;
  city?: string;
  day?: Day;
  q?: string;
  prefs?: SessionPrefs;
}

export function toDto(session: MockSession, prefs?: SessionPrefs): SessionDto {
  const photo = SESSION_PHOTOS[session.id] ?? null;
  if (!prefs) return { ...session, photo, match: null };
  const { score, reasons } = scoreSession(session, prefs);
  return { ...session, photo, match: { score: Math.min(100, score), reasons } };
}

export function listSessions(query: SessionQuery): SessionDto[] {
  const q = query.q?.trim().toLowerCase();
  return MOCK_SESSIONS.filter(
    (s) =>
      (!query.sport || s.sport === query.sport) &&
      (!query.city || s.city === query.city) &&
      (!query.day || s.day === query.day) &&
      (!q ||
        [s.venue, s.host, s.district, s.city, s.sport].some((v) =>
          v.toLowerCase().includes(q)
        ))
  )
    .map((s) => toDto(s, query.prefs))
    .sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0));
}

export function getSession(id: string, prefs?: SessionPrefs): SessionDto | null {
  const session = MOCK_SESSIONS.find((s) => s.id === id);
  return session ? toDto(session, prefs) : null;
}

export const SPORT_OPTIONS: Sport[] = ["羽球", "桌球", "籃球", "匹克球"];
export const CITY_OPTIONS = ["台北市", "新北市", "桃園市", "台中市", "高雄市"];
export const DAY_OPTIONS: Day[] = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];
export const LEVEL_OPTIONS: { value: Level; label: string }[] = [
  { value: "beginner", label: "初階" },
  { value: "intermediate", label: "中階" },
  { value: "advanced", label: "進階" },
];
export const SLOT_OPTIONS: { value: Slot; label: string }[] = [
  { value: "morning", label: "早上" },
  { value: "afternoon", label: "下午" },
  { value: "evening", label: "晚上" },
];

export function parsePrefs(params: URLSearchParams): SessionPrefs | undefined {
  const sport = params.get("pSport") as Sport | null;
  const level = params.get("pLevel") as Level | null;
  const city = params.get("pCity");
  const district = params.get("pDistrict");
  const days = (params.get("pDays")?.split(",").filter(Boolean) ?? []) as Day[];
  const slots = (params.get("pSlots")?.split(",").filter(Boolean) ?? []) as Slot[];
  const budget = params.get("pBudget");
  if (!sport && !level && !city && !district && !days.length && !slots.length && !budget) {
    return undefined;
  }
  return {
    sport: SPORT_OPTIONS.includes(sport as Sport) ? sport : null,
    level: LEVEL_OPTIONS.some((l) => l.value === level) ? level : null,
    city: city || null,
    district: district || null,
    days: days.filter((d) => DAY_OPTIONS.includes(d)),
    slots: slots.filter((s) => SLOT_OPTIONS.some((o) => o.value === s)),
    budgetMax: budget && Number.isFinite(Number(budget)) ? Number(budget) : null,
  };
}
