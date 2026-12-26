import { parseBookingPage } from "./parse";
import type { RawTeam, TeamSource } from "./types";

/** Canonical host: https://www.crewplay.tw redirects here. */
export const SITE_ORIGIN = (process.env.CREWPLAY_SITE_ORIGIN ?? "https://crewplay.tw").replace(/\/+$/, "");

export const bookingUrl = (id: string) => `${SITE_ORIGIN}/book/${id}`;
export const teamUrl = (id: string) => `${SITE_ORIGIN}/teams/${id}`;
export const myBookingsUrl = () => `${SITE_ORIGIN}/my/bookings`;

const USER_AGENT = "CrewPlayApp/1.0 (+https://crewplay.tw; server-side team list)";
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const isTeamId = (id: string) => UUID.test(id);

const text = (v: unknown) => (typeof v === "string" ? v : "");

function toRow(value: unknown): RawTeam | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (!isTeamId(text(v.id)) || !text(v.arena_name).trim() || !text(v.sport).trim() || !text(v.region).trim()) return null;
  if (v.status !== "published") return null;
  const photo = text(v.photo).trim();
  return {
    id: text(v.id),
    sheet_row: typeof v.sheet_row === "number" ? v.sheet_row : 0,
    sport: text(v.sport),
    arena_name: text(v.arena_name),
    introduce: text(v.introduce),
    photo: /^(?:https:\/\/|\/(?!\/))/.test(photo) ? photo : "",
    region: text(v.region),
    location: text(v.location),
    fee_amount: typeof v.fee_amount === "number" && Number.isFinite(v.fee_amount) ? v.fee_amount : null,
    fee_label: text(v.fee_label),
    is_featured: v.is_featured === true,
  };
}

/** Rejects answers that are empty, cut short, or no longer have the expected shape. */
export function readTeamList(body: unknown): RawTeam[] {
  const data = body as { total?: unknown; count?: unknown; teams?: unknown } | null;
  if (!data || !Array.isArray(data.teams) || !data.teams.length) throw new Error("team list is empty or malformed");
  const expected = typeof data.total === "number" ? data.total : data.teams.length;
  if (data.teams.length < expected) throw new Error(`team list is incomplete (${data.teams.length}/${expected})`);
  const rows = data.teams.map(toRow).filter((r): r is RawTeam => r !== null);
  const published = data.teams.filter((t) => (t as { status?: unknown })?.status === "published").length;
  if (rows.length < published * 0.9) throw new Error(`team list has ${published - rows.length} unreadable entries`);
  if (!rows.length) throw new Error("team list has no published teams");
  return rows;
}

async function get(path: string, accept: string, signal: AbortSignal): Promise<Response> {
  const res = await fetch(`${SITE_ORIGIN}${path}`, {
    headers: { "User-Agent": USER_AGENT, Accept: accept },
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return res;
}

export const crewplaySite: TeamSource = {
  async listTeams(signal) {
    return readTeamList(await (await get("/api/teams", "application/json", signal)).json());
  },
  async bookingInfo(id, signal) {
    if (!isTeamId(id)) throw new Error("invalid team id");
    return parseBookingPage(await (await get(`/teams/${id}`, "text/html", signal)).text());
  },
};
