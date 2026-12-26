import { SLOT_LABEL } from "@/lib/ai-acquisition/labels";
import type { Day, Level, Slot } from "@/lib/ai-acquisition/types";
import { ALL_CITIES, shortDistrict, toTai } from "@/lib/crewplay/districts";
import { blockSlots, bookingWarnings, DAYS } from "@/lib/crewplay/parse";
import { bookingUrl, teamUrl } from "@/lib/crewplay/source";
import type { BookingInfo, Team } from "@/lib/crewplay/types";

export interface SessionPrefs {
  sport: string | null;
  level: Level | null;
  city: string | null;
  district: string | null;
  days: Day[];
  slots: Slot[];
  budgetMax: number | null;
}

/**
 * A team as the app receives it. The first block keeps the 1.0.0 field names, so installed builds that print these
 * values as they are never show a made-up one: anything the site does not state is worded as 未標示.
 */
export interface SessionDto {
  id: string;
  venue: string;
  host: string;
  sport: string;
  city: string;
  district: string;
  day: string;
  slot: Slot | null;
  timeLabel: string;
  level: string;
  price: number | string;
  spotsLeft: string;
  /** Path on this server that redirects to the photo, for builds that prefix the API address. */
  photo: string | null;
  match: { score: number; reasons: string[] } | null;

  photoUrl: string | null;
  address: string;
  daysLabel: string | null;
  hoursLabel: string | null;
  levelText: string | null;
  beginnerFriendly: boolean;
  feeLabel: string | null;
  priceMin: number | null;
  priceMax: number | null;
  /** Calendar date found in the text without wording such as 每週. */
  datedText: string | null;
  featured: boolean;
}

export interface SessionDetailDto extends SessionDto {
  introduce: string;
  place: string | null;
  mapsUrl: string;
  bookingUrl: string;
  officialUrl: string;
  booking: {
    /** Exactly what the team's page on the site shows; null when it could not be read. */
    next: BookingInfo["next"];
    registered: number | null;
    capacity: number | null;
    available: boolean;
  };
  warnings: string[];
}

const UNKNOWN = "未標示";

const slotFor = (team: Team, days: Day[]): Slot[] =>
  days.length
    ? [...new Set(team.schedule.blocks.filter((b) => b.days.some((d) => days.includes(d))).flatMap(blockSlots))]
    : team.schedule.slots;

export function scoreTeam(team: Team, prefs: SessionPrefs): { score: number; reasons: string[] } {
  if (prefs.sport && team.sport !== prefs.sport) return { score: 0, reasons: [] };
  let score = prefs.sport ? 35 : 0;
  const reasons: string[] = [];
  if (prefs.sport) reasons.push(`符合你想打的${team.sport}`);

  if (prefs.district && team.district && shortDistrict(team.district) === shortDistrict(prefs.district)) {
    score += 25;
    reasons.push(`就在${team.district}`);
  } else if (prefs.city && team.city === prefs.city) {
    score += 20;
    reasons.push(`同在${team.city}`);
  }

  const days = prefs.days.filter((d) => team.schedule.days.includes(d));
  if (days.length) {
    score += 12;
    reasons.push(`${days.join("、")}是你方便的日子`);
  }
  const slots = slotFor(team, days).filter((s) => prefs.slots.includes(s));
  if (slots.length) {
    score += 10;
    reasons.push(`有${slots.map((s) => SLOT_LABEL[s]).join("、")}時段`);
  }
  if (prefs.level && team.level.buckets.includes(prefs.level)) {
    score += 13;
    reasons.push(`程度寫「${clip(team.level.text ?? "", 14)}」`);
  }
  if (prefs.level === "beginner" && team.level.noBeginners) score -= 12;
  if (prefs.budgetMax !== null && team.fee.max !== null) {
    if (team.fee.max <= prefs.budgetMax) {
      score += 10;
      reasons.push(team.fee.max === 0 ? "免費" : `${team.fee.max} 元，在預算內`);
    } else score -= 8;
  }
  return { score: Math.max(0, Math.min(100, score)), reasons };
}

export const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

const LEVEL_KEYS: Level[] = ["beginner", "intermediate", "advanced"];

export function toDto(team: Team, prefs?: SessionPrefs): SessionDto {
  const { schedule, level, fee } = team;
  const flatPrice = fee.min !== null && fee.min === fee.max ? fee.min : null;
  return {
    id: team.id,
    venue: team.name,
    host: "請見官網",
    sport: team.sport,
    city: team.city,
    district: team.district ?? "",
    day: schedule.daysLabel ?? `星期${UNKNOWN}`,
    slot: schedule.slots[0] ?? null,
    timeLabel: schedule.timeLabel ?? `時間${UNKNOWN}`,
    level:
      level.buckets.length === 1 && level.text && level.text.length > 12
        ? level.buckets[0]
        : level.text
          ? clip(level.text, 12)
          : `程度${UNKNOWN}`,
    price: flatPrice ?? (fee.label ? clip(fee.label, 14) : UNKNOWN),
    spotsLeft: "？",
    photo: team.photo ? `/api/mobile/v1/sessions/${team.id}/photo` : null,
    match: prefs ? scoreTeam(team, prefs) : null,
    photoUrl: team.photo,
    address: team.address,
    daysLabel: schedule.daysLabel,
    hoursLabel: schedule.timeLabel,
    levelText: level.text,
    beginnerFriendly: level.beginnerFriendly,
    feeLabel: fee.label,
    priceMin: fee.min,
    priceMax: fee.max,
    datedText: schedule.datedText,
    featured: team.featured,
  };
}

export function mapsUrl(team: Team): string {
  const address = toTai(team.address);
  const hasCity = ALL_CITIES.some((c) => address.includes(c.slice(0, 2)));
  const query = hasCity ? team.address : `${team.city}${team.address}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function toDetailDto(team: Team, info: BookingInfo | null, prefs?: SessionPrefs): SessionDetailDto {
  return {
    ...toDto(team, prefs),
    introduce: team.introduce,
    place: team.place,
    mapsUrl: mapsUrl(team),
    bookingUrl: bookingUrl(team.id),
    officialUrl: teamUrl(team.id),
    booking: {
      next: info?.next ?? null,
      registered: info?.registered ?? null,
      capacity: info?.capacity ?? null,
      available: info !== null,
    },
    warnings: [
      ...(team.addressCity ? [`官網把這一團分在${team.city}，但地址在${team.addressCity}，前往前請先確認。`] : []),
      ...bookingWarnings(team, info),
    ],
  };
}

export interface SessionQuery {
  sport?: string;
  city?: string;
  day?: Day;
  slot?: Slot;
  q?: string;
  prefs?: SessionPrefs;
}

const searchText = (team: Team) =>
  toTai([team.name, team.sport, team.city, team.address, team.place ?? "", team.district ?? ""].join(" ")).toLowerCase();

export interface SessionList {
  sessions: SessionDto[];
  /** Entries that match everything except the day, because their text states no weekday. */
  unknownDay: number;
}

export function listSessions(teams: Team[], query: SessionQuery): SessionList {
  const words = toTai(query.q ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
  const base = teams.filter((t) => {
    if (query.sport && t.sport !== query.sport) return false;
    if (query.city && t.city !== query.city) return false;
    const slots = slotFor(t, query.day && t.schedule.days.length ? [query.day] : []);
    if (query.slot && !slots.includes(query.slot)) return false;
    const text = words.length ? searchText(t) : "";
    return words.every((w) => text.includes(w));
  });
  const matched = query.day ? base.filter((t) => t.schedule.days.includes(query.day!)) : base;
  const sorted = matched
    .map((team) => ({ team, dto: toDto(team, query.prefs) }))
    .sort(
      (a, b) =>
        (b.dto.match?.score ?? 0) - (a.dto.match?.score ?? 0) ||
        Number(Boolean(a.team.schedule.datedText)) - Number(Boolean(b.team.schedule.datedText)) ||
        Number(b.team.featured) - Number(a.team.featured) ||
        a.team.order - b.team.order
    );
  return {
    sessions: sorted.map((s) => s.dto),
    unknownDay: query.day ? base.filter((t) => !t.schedule.days.length).length : 0,
  };
}

const countBy = (values: string[]) => {
  const counts = new Map<string, number>();
  values.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
};

/**
 * Every sport and region that exists right now, biggest first, with how many teams choosing it would show while the
 * other filters stay as they are.
 */
export function facets(teams: Team[], query: SessionQuery = {}) {
  const options = (key: "sport" | "city") => {
    const left = countBy(listSessions(teams, { ...query, prefs: undefined, [key]: undefined }).sessions.map((s) => s[key]));
    return countBy(teams.map((t) => t[key])).map(({ name }) => ({ name, count: left.find((f) => f.name === name)?.count ?? 0 }));
  };
  return { sports: options("sport"), cities: options("city") };
}

/** 場館 is how the site files venues that rent courts; it is a category there, so it is one here. */
export const SPORT_OPTIONS = ["羽球", "匹克球", "排球", "桌球", "籃球", "棒球", "玉米洞", "場館"];
export const CITY_OPTIONS = [
  "台北市", "新北市", "桃園市", "新竹市", "新竹縣", "台中市", "彰化縣", "嘉義市", "嘉義縣", "台南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣",
];
export const DAY_OPTIONS: Day[] = DAYS;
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
  const sport = params.get("pSport")?.slice(0, 10) || null;
  const level = params.get("pLevel") as Level | null;
  const city = params.get("pCity")?.slice(0, 10);
  const district = params.get("pDistrict")?.slice(0, 10);
  const days = (params.get("pDays")?.split(",").filter(Boolean) ?? []) as Day[];
  const slots = (params.get("pSlots")?.split(",").filter(Boolean) ?? []) as Slot[];
  const budget = params.get("pBudget");
  if (!sport && !level && !city && !district && !days.length && !slots.length && !budget) {
    return undefined;
  }
  return {
    sport,
    level: level && LEVEL_KEYS.includes(level) ? level : null,
    city: city ? toTai(city) : null,
    district: district ? toTai(district) : null,
    days: days.filter((d) => DAY_OPTIONS.includes(d)),
    slots: slots.filter((s) => SLOT_OPTIONS.some((o) => o.value === s)),
    budgetMax: budget && Number.isFinite(Number(budget)) ? Number(budget) : null,
  };
}
