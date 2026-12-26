import type { Day } from "@/lib/ai-acquisition/types";
import { shortDistrict, toTai } from "@/lib/crewplay/districts";
import { blockSlots, formatDays, normalize } from "@/lib/crewplay/parse";
import type { Team } from "@/lib/crewplay/types";
import { LEVEL_WORD, timeWord, type Conditions } from "./conditions";

export type Key = "sport" | "city" | "district" | "keyword" | "days" | "time" | "level" | "budget" | "topic";
type Verdict = "yes" | "no" | "unknown";

export interface Hit {
  team: Team;
  score: number;
  reasons: string[];
  /** The part of `reasons` where the team differs from the request or its text does not say. */
  differs: string[];
  /** Conditions this team misses, or whose value its text does not state. */
  misses: Key[];
  unknown: Key[];
}

const WEIGHT: Record<Key, number> = { sport: 40, city: 20, district: 12, keyword: 30, days: 16, time: 12, level: 12, budget: 8, topic: 14 };

/** Wordings the entries use for the same thing. */
const SYNONYMS: Record<string, RegExp> = {
  空調: /冷氣|空調/, 冷氣: /冷氣|空調/, 洗澡: /淋浴|洗澡/, 淋浴: /淋浴|洗澡/, 鞋子: /鞋/, 球鞋: /鞋/, 穿: /穿|鞋|服/, 租借: /租|借/, 球拍: /拍(?!拍)/,
  小孩: /小孩|兒童(?!運動中心)|親子|孩子/, 兒童: /小孩|兒童(?!運動中心)|親子|孩子/, 親子: /小孩|兒童(?!運動中心)|親子|孩子/, 幾面: /面|號場/, 場地數: /面|號場/,
  教練: /教練|教學/, 教學: /教練|教學/, 規則: /規則|規定|注意|備註|請勿|需/, 規定: /規則|規定|注意|備註|請勿|需/, 注意: /規則|規定|注意|備註|請勿|需/,
  請假: /請假|取消/, 取消: /請假|取消/,
};
export const topicPattern = (topic: string) => SYNONYMS[topic] ?? new RegExp(topic);

/** Cities to look at next, nearest first. */
const NEARBY: Record<string, string[]> = {
  基隆市: ["新北市", "台北市"], 台北市: ["新北市", "桃園市"], 新北市: ["台北市", "桃園市"], 桃園市: ["新北市", "新竹縣", "新竹市", "台北市"],
  新竹市: ["新竹縣", "桃園市"], 新竹縣: ["新竹市", "桃園市"], 苗栗縣: ["新竹縣", "台中市"], 台中市: ["彰化縣", "嘉義市"],
  彰化縣: ["台中市", "嘉義市"], 南投縣: ["台中市", "彰化縣"], 雲林縣: ["嘉義市", "嘉義縣", "彰化縣"], 嘉義市: ["嘉義縣", "台南市"],
  嘉義縣: ["嘉義市", "台南市"], 台南市: ["高雄市", "嘉義市"], 高雄市: ["台南市", "屏東縣"], 屏東縣: ["高雄市"],
  宜蘭縣: ["新北市", "花蓮縣"], 花蓮縣: ["宜蘭縣"], 台東縣: ["花蓮縣", "屏東縣"],
};

export const teamText = (t: Team) => toTai(normalize([t.name, t.place ?? "", t.address].join(" "))).replace(/\s+/g, "").toLowerCase();

const verdict = (ok: boolean): Verdict => (ok ? "yes" : "no");

function judge(team: Team, c: Conditions): Partial<Record<Key, Verdict>> {
  const { schedule, level, fee } = team;
  const out: Partial<Record<Key, Verdict>> = {};
  if (c.sports.length || c.excludeSports.length) {
    out.sport = verdict((!c.sports.length || c.sports.includes(team.sport)) && !c.excludeSports.includes(team.sport));
  }
  if (c.cities.length || c.excludeCities.length) {
    const at = [team.city, team.addressCity];
    out.city = verdict((!c.cities.length || at.some((x) => x && c.cities.includes(x))) && !c.excludeCities.includes(team.city));
  }
  if (c.district) out.district = team.district ? verdict(shortDistrict(team.district) === shortDistrict(c.district)) : "unknown";
  if (c.excludeDistricts.length && team.district && c.excludeDistricts.includes(shortDistrict(team.district))) out.district = "no";
  if (c.keyword) out.keyword = verdict(teamText(team).includes(c.keyword));
  if (c.days.length || c.excludeDays.length) {
    out.days = !schedule.days.length
      ? "unknown"
      : verdict(schedule.days.some((d) => (!c.days.length || c.days.includes(d)) && !c.excludeDays.includes(d)));
  }
  if (c.slots.length || c.startFrom !== null || c.endBy !== null) {
    const wanted = (d: Day) => (!c.days.length || c.days.includes(d)) && !c.excludeDays.includes(d);
    const onDay = schedule.blocks.filter((b) => !b.days.length || b.days.some(wanted));
    const blocks = onDay.length ? onDay : schedule.blocks;
    const clear = blocks.filter((b) => !b.ambiguous);
    const fits = clear.some(
      (b) =>
        (!c.slots.length || blockSlots(b).some((s) => c.slots.includes(s))) &&
        (c.startFrom === null || b.start >= c.startFrom) &&
        (c.startTo === null || b.start <= c.startTo) &&
        (c.endBy === null || (b.end ?? b.start) <= c.endBy)
    );
    out.time = fits ? "yes" : clear.length ? "no" : "unknown";
  }
  if (c.level) {
    out.level =
      c.level === "beginner" && level.noBeginners ? "no" : level.buckets.length ? verdict(level.buckets.includes(c.level)) : "unknown";
  }
  if (c.topic) out.topic = topicPattern(c.topic).test(normalize(team.introduce)) ? "yes" : "unknown";
  if (c.budgetMax !== null) {
    // A price that depends on the player (男250／女200) may or may not fit, so it is not called a match.
    out.budget = fee.min === null || fee.max === null ? "unknown" : fee.max <= c.budgetMax ? "yes" : fee.min <= c.budgetMax ? "unknown" : "no";
  }
  return out;
}

export const whenText = (t: Team) =>
  [t.schedule.daysLabel ?? "星期未標示", t.schedule.timeLabel ?? "時間未標示"].join(" ");
export const placeText = (t: Team) => `${t.addressCity ?? t.city}${t.district ?? ""}`;

function explain(team: Team, key: Key, v: Verdict, c: Conditions): string | null {
  const { schedule, level, fee } = team;
  if (v === "yes") {
    if (key === "district") return `就在${team.district}`;
    if (key === "city") return c.district ? null : `在${placeText(team)}`;
    if (key === "days") return `${schedule.daysLabel}有開`;
    if (key === "time") return `時段符合（${timeWord(c)}）`;
    if (key === "level") return `程度寫「${level.text && level.text.length > 16 ? `${level.text.slice(0, 16)}…` : level.text}」`;
    if (key === "topic") return `介紹提到${c.topic}`;
    if (key === "budget") return fee.max === 0 ? "免費" : `${fee.max} 元，在預算內`;
    return null;
  }
  if (v === "unknown") {
    return {
      sport: null, city: null, keyword: null, district: "地址沒寫行政區", days: "沒寫星期幾", time: "時段沒寫清楚", level: "沒寫程度", topic: `沒提到${c.topic}`,
      budget: fee.label ? `費用寫「${fee.label.slice(0, 18)}」` : "沒寫費用",
    }[key];
  }
  return {
    sport: `是${team.sport}`,
    city: `在${team.city}`,
    keyword: null, topic: null,
    district: team.district ? `在${team.district}` : null,
    days: `是${schedule.daysLabel}`,
    time: `時間是 ${schedule.timeLabel}`,
    level: level.noBeginners && c.level === "beginner" ? "團主說不適合新手" : `程度寫「${(level.text ?? "").slice(0, 16)}」`,
    budget: `費用 ${fee.min === fee.max ? fee.min : `${fee.min}–${fee.max}`} 元`,
  }[key];
}

function toHit(team: Team, c: Conditions): Hit {
  const verdicts = Object.entries(judge(team, c)) as [Key, Verdict][];
  const total = verdicts.reduce((n, [k]) => n + WEIGHT[k], 0);
  const got = verdicts.reduce((n, [k, v]) => n + WEIGHT[k] * (v === "yes" ? 1 : v === "unknown" ? 0.5 : 0), 0);
  const by = (want: Verdict) => verdicts.filter(([, v]) => v === want);
  const wrongCity = by("no").some(([k]) => k === "city");
  const text = (want: Verdict) =>
    by(want)
      .filter(([k]) => !(k === "district" && wrongCity))
      .map(([k, v]) => explain(team, k, v, c))
     .filter((x): x is string => Boolean(x));
  const differs = [...text("no").map((r) => `但${r}`), ...text("unknown")];
  return {
    team,
    score: total ? Math.round((got / total) * 100) : 0,
    reasons: [...differs, ...text("yes")],
    differs,
    misses: by("no").map(([k]) => k),
    unknown: by("unknown").map(([k]) => k),
  };
}

/** Best first. Entries whose text carries an old calendar date come after the regular ones. */
function order(hits: Hit[], c: Conditions, prefs: Preferences): Hit[] {
  const soft = ({ team: t }: Hit) =>
    (c.level === "beginner" && t.level.beginnerFriendly ? 3 : 0) +
    (!c.level && prefs.level && t.level.buckets.includes(prefs.level) ? 2 : 0) +
    (c.budgetMax === null && prefs.budgetMax != null && t.fee.max !== null && t.fee.max <= prefs.budgetMax ? 1 : 0) +
    (t.schedule.days.length ? 1 : 0) +
    (t.placeConflict || t.addressCity ? -2 : 0);
  return [...hits].sort(
    (a, b) =>
      Number(Boolean(a.team.schedule.datedText)) - Number(Boolean(b.team.schedule.datedText)) ||
      b.score - a.score ||
      (c.cheapest ? (a.team.fee.max ?? 1e6) - (b.team.fee.max ?? 1e6) : 0) ||
      soft(b) - soft(a) ||
      Number(b.team.featured) - Number(a.team.featured) ||
      a.team.order - b.team.order
  );
}

export interface Preferences {
  sport?: string | null;
  city?: string | null;
  level?: Conditions["level"];
  budgetMax?: number | null;
}

export interface Relaxation {
  key: Key;
  /** What to say, and the message that does it. */
  label: string;
  reply: string;
  count: number;
}

export interface SearchResult {
  /** Every stated condition is met. */
  exact: Hit[];
  /** Nothing contradicts, but the text leaves at least one condition open. */
  open: Hit[];
  /** Real teams that miss one or more conditions; filled only when nothing fits. */
  nearest: Hit[];
  relax: Relaxation[];
}

/** From the easiest condition to give up to the hardest. */
const RELAX_ORDER: Key[] = ["topic", "budget", "time", "level", "district", "days", "city", "keyword", "sport"];

const RELAX_TEXT = (c: Conditions): Record<Key, [label: string, reply: string]> => ({
  topic: ["", ""],
  budget: ["不限預算", "不限預算"],
  time: [`不限時段（目前是${timeWord(c)}）`, "不限時段"],
  level: [`不限程度（目前是${c.level ? LEVEL_WORD[c.level] : ""}）`, "不限程度"],
  district: [`放寬到整個${c.cities[0] ?? "縣市"}`, "不限行政區"],
  days: [`不限星期（目前是${c.days.length ? formatDays(c.days) : ""}）`, "不限星期幾"],
  city: ["看其他縣市", "不限地區"],
  keyword: [`不限「${c.keyword}」`, "重新開始"],
  sport: ["看其他運動", "不限運動"],
});

export function search(teams: Team[], c: Conditions, prefs: Preferences = {}): SearchResult {
  const hits = teams.map((t) => toHit(t, c));
  const exact = order(hits.filter((h) => !h.misses.length && !h.unknown.length), c, prefs);
  const open = c.topic && exact.length ? [] : order(hits.filter((h) => !h.misses.length && h.unknown.length), c, prefs);
  if (exact.length || open.length) return { exact, open, nearest: [], relax: [] };

  const active = new Set(Object.keys(hits[0] ? judge(hits[0].team, c) : {}) as Key[]);
  const text = RELAX_TEXT(c);
  const relax: Relaxation[] = [];
  let nearest: Hit[] = [];
  for (const key of RELAX_ORDER.filter((k) => active.has(k))) {
    // Giving up the city alone also gives up its district.
    const gone: Key[] = key === "city" ? ["city", "district"] : [key];
    const fits = hits.filter((h) => h.misses.every((m) => gone.includes(m)));
    if (!fits.length) continue;
    relax.push({ key, label: text[key][0], reply: text[key][1], count: fits.length });
    if (!nearest.length) nearest = nearFirst(order(fits, c, prefs), key === "city" ? c.cities : []);
  }
  if (!nearest.length) {
    const sameSport = hits.filter((h) => !h.misses.includes("sport"));
    nearest = nearFirst(order(sameSport.length ? sameSport : hits, c, prefs), []);
    nearest = [...nearest].sort((a, b) => b.score - a.score);
  }
  return { exact, open, nearest, relax };
}

function nearFirst(hits: Hit[], from: string[]): Hit[] {
  const near = from.flatMap((c) => NEARBY[c] ?? []);
  if (!near.length) return hits;
  const rank = (h: Hit) => {
    const i = near.indexOf(h.team.city);
    return i < 0 ? near.length : i;
  };
  return [...hits].sort((a, b) => rank(a) - rank(b));
}

