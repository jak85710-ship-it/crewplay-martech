import type { Day, Level, Slot } from "@/lib/ai-acquisition/types";
import { DISTRICTS, findCity, findDistrict, shortDistrict, toTai } from "./districts";
import type { BookingInfo, RawTeam, Schedule, Team, TeamFee, TeamLevel, TimeBlock } from "./types";

export const DAYS: Day[] = ["週一", "週二", "週三", "週四", "週五", "週六", "週日"];
const WEEKDAYS = DAYS.slice(0, 5);
const WEEKEND = DAYS.slice(5);
const DAY_CHARS = "一二三四五六日";

/** Full-width → half-width, one kind of dash and tilde, and the look-alike characters found in the data. */
export function normalize(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/[–—−－]/g, "-")
    .replace(/[〜∼]/g, "~")
    .replace(/晩/g, "晚")
    .replace(/ㄧ(?=\))/g, "一")
    .replace(/红/g, "紅");
}

const LABELS = "地\\s*點|時\\s*間|程\\s*度|費\\s*用|用\\s*球|場\\s*地|人\\s*數|備\\s*註|注意事項|網高|器材";

/** Value of a "label：value" pair. Some entries run several labels together on one line, so the value stops at the next label. */
export function field(introduce: string, label: "地點" | "時間" | "程度"): string | null {
  const text = normalize(introduce);
  const key = label.split("").join("\\s*");
  const m = text.match(new RegExp(`${key}\\s*:\\s*([^\\n]*)`));
  if (!m) return null;
  const value = m[1].split(new RegExp(`(?:${LABELS})\\s*:`))[0];
  return value.replace(/^[\]】:\s]+/, "").trim() || null;
}

const dayOf = (c: string): Day => DAYS[DAY_CHARS.indexOf(c === "天" ? "日" : c)];
const sortDays = (days: Iterable<Day>) => DAYS.filter((d) => new Set(days).has(d));

const WEEK = "(?:星期|禮拜|週|周)";
const DAY = "[一二三四五六日天]";
const DAY_LIST = `(?:周|週)?${WEEK}\\s*\\(?(${DAY}(?:\\s*[、,/及和與跟]\\s*${WEEK}?\\s*${DAY}(?![面人塊場]))*)\\)?`;
const TIME = "(\\d{1,2}):(\\d{2})|(\\d{4})|(\\d{1,2})";
const MERIDIEM = "早上|早晨|上午|中午|下午|晚上|夜間|早|晚|AM|PM";

const TOKENS = new RegExp(
  [
    `(?<date>(?<!\\d)(?:\\d{2,4}\\s*[/年]\\s*)?\\d{1,2}\\s*[/月]\\s*\\d{1,2}(?!\\d|\\s*h)日?)`,
    `(?<except>每[日天]除\\s*${WEEK}?(?<exceptDay>${DAY}))`,
    `(?<daily>每[日天])`,
    `(?<dayRange>${WEEK}(?<from>${DAY})\\s*(?:到|至|~|-)\\s*${WEEK}(?<to>${DAY}))`,
    `(?<dayList>${DAY_LIST})`,
    `(?<paren>\\((?<parenDay>${DAY})\\))`,
    `(?<weekend>假日|(?<!小)[週周]末)`,
    `(?<weekday>平日)`,
    `(?<range>(?<!\\d)(?:${TIME})\\s*(?:-+|~|至|到)\\s*(?<endMark>${MERIDIEM})?\\s*(?:${TIME})(?!\\d))`,
    `(?<mark>${MERIDIEM})`,
  ].join("|"),
  "gi"
);

const HOUR_WORDS: [RegExp, string][] = [
  [/十二/g, "12"], [/十一/g, "11"], [/十/g, "10"], [/九/g, "9"], [/八/g, "8"], [/七/g, "7"],
  [/六/g, "6"], [/五/g, "5"], [/四/g, "4"], [/三/g, "3"], [/[二兩]/g, "2"], [/一/g, "1"],
];

/** Rewrites every way the entries write a clock time to H:MM, 4 digits, or a bare hour. */
function normalizeClock(text: string): string {
  return text
    .replace(/(十[一二]?|[一二兩三四五六七八九])(?=點)/g, (w) => HOUR_WORDS.reduce((s, [re, d]) => s.replace(re, d), w))
    .replace(/(\d{1,2})\s*點\s*半/g, "$1:30")
    .replace(/(\d{1,2})\s*點\s*(\d{2})(?!\d)/g, "$1:$2")
    .replace(/(\d{1,2})\s*點(?!\d)/g, "$1:00")
    .replace(/(\d{1,2})\s*:\s*(\d{2})/g, "$1:$2")
    .replace(/(\d{1,2})\.(?=\s*-|\s*$)/g, "$1")
    .replace(/(\d{4})\s*進場\s*,\s*(\d{4})\s*結束/, "$1-$2");
}

interface Clock {
  minutes: number;
  hour: number;
  /** Written as 09 or 0900, which only a 24-hour clock does. */
  padded: boolean;
}

function readClock(hm: string | undefined, mm: string | undefined, four: string | undefined, bare: string | undefined): Clock | null {
  const h = four ? four.slice(0, 2) : (hm ?? bare ?? "");
  const m = Number(four ? four.slice(2) : (mm ?? 0));
  const hour = Number(h);
  if (h === "" || hour > 24 || m > 59) return null;
  return { hour, minutes: hour * 60 + m, padded: h.length === 2 && h.startsWith("0") };
}

type Mark = "am" | "noon" | "pm" | null;
const markOf = (word: string): Mark =>
  /早|上午|AM/i.test(word) ? "am" : word === "中午" ? "noon" : "pm";

const HALF_DAY = 720;

function toRange(a: Clock, b: Clock, mark: Mark, endMark: Mark): { start: number; end: number; ambiguous: boolean } {
  let start = a.minutes;
  let end = b.minutes;
  const ambiguous = mark === null && a.hour < 9 && !a.padded;
  if (mark === "pm" && a.hour < 12) start += HALF_DAY;
  if (endMark === "pm" && b.hour < 12) end += HALF_DAY;
  else if (mark === "pm" && end <= HALF_DAY && end + HALF_DAY > start) end += HALF_DAY;
  if (end <= start) end += start < HALF_DAY && end + HALF_DAY > start && !a.padded ? HALF_DAY : 1440;
  return { start, end, ambiguous };
}

interface Parsed {
  days: Day[];
  blocks: TimeBlock[];
  dates: string[];
  weekendWord: boolean;
}

function scan(value: string): Parsed {
  const text = normalizeClock(value);
  const allDays = new Set<Day>();
  const dates: string[] = [];
  const blocks: TimeBlock[] = [];
  let current: Day[] = [];
  let collecting = false;
  let mark: Mark = null;
  let weekendWord = false;

  const addDays = (days: Day[]) => {
    if (!collecting) current = [];
    collecting = true;
    mark = null;
    current = sortDays([...current, ...days]);
    days.forEach((d) => allDays.add(d));
  };

  for (const m of text.matchAll(TOKENS)) {
    const g = m.groups!;
    if (g.date) dates.push(g.date.replace(/\s/g, ""));
    else if (g.except) addDays(DAYS.filter((d) => d !== dayOf(g.exceptDay)));
    else if (g.daily) addDays(DAYS);
    else if (g.dayRange) {
      const from = DAYS.indexOf(dayOf(g.from));
      const to = DAYS.indexOf(dayOf(g.to));
      addDays(from <= to ? DAYS.slice(from, to + 1) : [dayOf(g.from), dayOf(g.to)]);
    } else if (g.dayList) addDays([...g.dayList.replace(/星期|禮拜|週|周/g, "").matchAll(new RegExp(DAY, "g"))].map((x) => dayOf(x[0])));
    else if (g.paren) addDays([dayOf(g.parenDay)]);
    else if (g.weekend) {
      weekendWord = true;
      addDays(WEEKEND);
    } else if (g.weekday) addDays(WEEKDAYS);
    else if (g.mark) mark = markOf(g.mark);
    else if (g.range) {
      const parts = g.range.match(new RegExp(`^(?:${TIME})\\s*(?:-+|~|至|到)\\s*(?:${MERIDIEM})?\\s*(?:${TIME})$`, "i"));
      if (!parts) continue;
      const a = readClock(parts[1], parts[2], parts[3], parts[4]);
      const b = readClock(parts[5], parts[6], parts[7], parts[8]);
      if (!a || !b) continue;
      const { start, end, ambiguous } = toRange(a, b, mark, g.endMark ? markOf(g.endMark) : null);
      blocks.push({ days: current, start, end, ambiguous });
      collecting = false;
    }
  }

  if (!blocks.length) {
    const only = text.match(new RegExp(`(${MERIDIEM})?\\s*(?<!\\d)(\\d{1,2}):(\\d{2})(?!\\d)`, "i"));
    const a = only && readClock(only[2], only[3], undefined, undefined);
    if (only && a) {
      const m: Mark = only[1] ? markOf(only[1]) : null;
      blocks.push({
        days: current,
        start: a.minutes + (m === "pm" && a.hour < 12 ? HALF_DAY : 0),
        end: null,
        ambiguous: m === null && a.hour < 9 && !a.padded,
      });
    }
  }
  return { days: sortDays(allDays), blocks, dates, weekendWord };
}

export function formatClock(minutes: number): string {
  const m = minutes > 1440 ? minutes - 1440 : minutes;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export function formatBlock(block: Pick<TimeBlock, "start" | "end" | "ambiguous">): string {
  const range = block.end === null ? `${formatClock(block.start)} 開始` : `${formatClock(block.start)}–${formatClock(block.end)}`;
  return block.ambiguous ? `${range}（未註明上午或下午）` : range;
}

export function formatDays(days: Day[]): string {
  if (days.length === 7) return "每日";
  if (days.length === 5 && days.every((d) => WEEKDAYS.includes(d))) return "週一至週五";
  return `週${days.map((d) => d[1]).join("、")}`;
}

const SLOT_RANGES: [Slot, number, number][] = [
  ["morning", 300, 720],
  ["afternoon", 720, 1080],
  ["evening", 1080, 1740],
  ["morning", 1740, 2160],
];

/** Slots a block covers for at least 30 minutes; none when the text leaves morning or evening open. */
export function blockSlots(block: Pick<TimeBlock, "start" | "end" | "ambiguous">): Slot[] {
  if (block.ambiguous) return [];
  const start = block.start < 300 ? block.start + 1440 : block.start;
  const end = block.end === null ? start + 60 : block.end + (start - block.start);
  const hit = SLOT_RANGES.filter(([, from, to]) => Math.min(end, to) - Math.max(start, from) >= 30).map(([s]) => s);
  return [...new Set(hit)];
}

const RECURRING = /每|固定/;
const RECURRING_DAYS = new RegExp(`(?:每個?|固定每?)${DAY_LIST}`, "g");

export function parseSchedule(name: string, introduce: string): Schedule {
  const raw = field(introduce, "時間");
  const parsed = scan(raw ?? "");
  let { days, blocks } = parsed;

  // "時間：6/15（一）" followed by "場地：18:50-21:00": accept a strict H:MM range elsewhere in the text.
  if (!blocks.length) {
    const other = normalize(introduce).match(/\d{1,2}:\d{2}\s*[-~]+\s*\d{1,2}:\d{2}/);
    if (other) blocks = scan(other[0]).blocks;
  }
  // Weekdays stated outside the 時間 line: a "每個禮拜二、四" sentence, or the entry's own name.
  if (!days.length) {
    const sentence = [...normalize(introduce).matchAll(RECURRING_DAYS)].map((m) => m[0]).join(" ");
    days = scan(sentence).days;
    if (!days.length) days = scan(normalize(name).replace(/\d+/g, " ")).days;
  }
  if (days.length) blocks = blocks.map((b) => (b.days.length ? b : { ...b, days }));

  const bareDate = raw?.match(/^(0?\d|1[0-2])([0-3]\d)$/);
  const nameDate = normalize(name).match(/(?<!\d)(\d{1,2}\/\d{1,2})(?!\d)|(?<!\d)(0\d)([0-3]\d)(?!\d)/);
  const date =
    parsed.dates[0] ??
    (bareDate ? `${Number(bareDate[1])}/${Number(bareDate[2])}` : null) ??
    (nameDate ? (nameDate[1] ?? `${Number(nameDate[2])}/${Number(nameDate[3])}`) : null);

  const times = [...new Set(blocks.map(formatBlock))];
  return {
    days,
    blocks,
    slots: [...new Set(blocks.flatMap(blockSlots))],
    daysLabel: !days.length ? null : parsed.weekendWord && days.length === 2 ? "假日（週六、日）" : formatDays(days),
    timeLabel: times.length ? times.join("、") : null,
    datedText: date && !RECURRING.test(raw ?? "") ? date : null,
    raw,
  };
}

const NEGATED_BEGINNER =
  /(?:不(?!限|拘|用|怕)|謝絕|勿|非(?!常))[^,。;、!|()\n]{0,5}(?:新手|初學)[^,。;、!()\n]{0,3}|(?:新手|初學)[^,。;、!()\n]{0,3}(?:勿|不適合|慎入|請勿)[^,。;!()\n]*/g;
const WELCOME_BETTER = /(?:也?歡迎)?高手[^,。;()\n]*|高階慎入/g;
const NO_LEVEL = /^(?:用球|球|以上|\)|團主決定)?$/;

/** 1–5 beginner, 6–9 intermediate, 10+ advanced on the common Taiwanese badminton scale. */
const gradeBucket = (n: number): Level => (n <= 5 ? "beginner" : n <= 9 ? "intermediate" : "advanced");
const LEVELS: Level[] = ["beginner", "intermediate", "advanced"];

const GRADE_WORDS: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

export function parseLevel(sport: string, name: string, introduce: string): TeamLevel {
  const raw = field(introduce, "程度");
  const text = raw && !NO_LEVEL.test(raw) ? raw : null;
  const everything = normalize(`${name}\n${introduce}`);
  const noBeginners = (everything.match(NEGATED_BEGINNER) ?? []).length > 0;

  const t = (text ?? "")
    .replace(/不限男女|男女不拘|男女皆可|不限插拍/g, " ")
    .replace(NEGATED_BEGINNER, " ")
    .replace(WELCOME_BETTER, " ");
  const found = new Set<Level>();
  const open = /不限|不拘|各種程度/.test(t);
  if (open) LEVELS.forEach((l) => found.add(l));
  if (/新手|初學/.test(t)) found.add("beginner");
  if (/初中|初-中|初~中|初\/中/.test(t)) (["beginner", "intermediate"] as Level[]).forEach((l) => found.add(l));
  if (/初/.test(t)) found.add("beginner");
  if (/中(?!心|正|山)/.test(t.replace(/初中/g, ""))) found.add("intermediate");
  if (/中上|中高|高階|高級|進階|競技|\/高/.test(t)) found.add("advanced");

  if (sport === "羽球") {
    const digits = t.replace(/第?([一二三四五六七八九])級/g, (_, c: string) => `${GRADE_WORDS[c]}級`);
    const range = digits.matchAll(/(?<![\d年/])(\d{1,2})\s*(?:級|階)?\s*(?:-|~|到|至)\D{0,2}(\d{1,2})(?![\d年%])/g);
    for (const m of range) {
      const [lo, hi] = [Number(m[1]), Number(m[2])];
      if (lo < hi && hi <= 18) for (let n = lo; n <= hi; n++) found.add(gradeBucket(n));
    }
    for (const m of digits.matchAll(/(?<!\d)(\d{1,2})\s*(?:級|階|up|以上)/gi)) {
      if (Number(m[1]) >= 1 && Number(m[1]) <= 18) found.add(gradeBucket(Number(m[1])));
    }
  }
  const lowest = LEVELS.findIndex((l) => found.has(l));
  if (lowest >= 0) {
    const highest = /[初中等階級\d]\s*以上|up|級起/i.test(t) ? 2 : LEVELS.findLastIndex((l) => found.has(l));
    LEVELS.slice(/[階級]以下/.test(t) ? 0 : lowest, highest + 1).forEach((l) => found.add(l));
  }
  if (noBeginners && !/初/.test(t) && !/[1-5]\s*(?:-|~|級|階)/.test(t)) found.delete("beginner");

  return {
    text,
    buckets: LEVELS.filter((l) => found.has(l)),
    beginnerFriendly: !noBeginners && (open || /新手|初學/.test(t) || /新手/.test(name)),
    noBeginners,
  };
}

const SHARED_COST = /均攤|平分|平均|均分|依人數|視人數/;

export function parseFee(label: string, amount: number | null): TeamFee {
  const shown = label
    .trim()
    .replace(/^[】\]:：\s]+/, "")
    .replace(/^用\s*[:：]\s*/, "")
    .replace(/^為(?=\d)/, "")
    .replace(/[／/]人\s*[／/]人$/, "/人")
    .trim();
  if (!shown) return { label: null, min: null, max: null };
  const t = normalize(shown);
  const unknown = { label: shown, min: null, max: null };
  if (/^免費|暫無收費/.test(t)) return { label: shown, min: 0, max: 0 };
  if (SHARED_COST.test(t) || amount === null) return unknown;

  // The site takes the first digits of the wording as the amount ("1點~4點…180" → 1, "1503小時" → 1503),
  // so it only counts when the wording shows that same number as a price.
  const prices = [...t.matchAll(/(?<![\d.])(\d{1,4})(?!\d|\.|\s*(?:小時|小|hr|h(?![a-z])|點|點|位|塊|個))/gi)].map((m) => Number(m[1]));
  if (amount === 0) return prices.includes(0) ? { label: shown, min: 0, max: Math.max(0, ...groupPrices(t)) } : unknown;
  if (amount < 30 || amount > 1000 || !prices.includes(amount)) return unknown;
  const group = [amount, ...groupPrices(t)];
  return { label: shown, min: Math.min(...group), max: Math.max(...group) };
}

/** Prices that apply to a group or a time of day: 男250/女200, 下午$220元，晚上$280元. */
const groupPrices = (t: string): number[] =>
  [...t.matchAll(/(?:男(?!女)|(?<!男)女|學生|會員|上午|下午|晚上|沒球拍)[^\d,。/]{0,5}(\d{2,4})(?!\d)/g)]
    .map((m) => Number(m[1]))
    .filter((n) => n >= 30 && n <= 1000);

/** True when the 地點 line names a different city or district from the address. */
function namesOtherPlace(place: string, city: string, district: string | null): boolean {
  const named = findCity(place);
  if (named && named !== city) return true;
  if (!district) return false;
  const local = place.replace(city, "");
  const other = DISTRICTS[city]?.find((d) => d.length > 2 && local.startsWith(shortDistrict(d)));
  return Boolean(other && other !== district);
}

const collapse = (text: string) => normalize(toTai(text)).replace(/\s+/g, "").toLowerCase();

/** Photos the site reuses for many entries are its stock picture, not a photo of the team. */
const STOCK_PHOTO_USES = 10;

export function buildTeams(rows: RawTeam[], origin: string): Team[] {
  const photoUses = new Map<string, number>();
  rows.forEach((r) => photoUses.set(r.photo, (photoUses.get(r.photo) ?? 0) + 1));

  const byKey = new Map<string, Team>();
  for (const row of [...rows].sort((a, b) => a.sheet_row - b.sheet_row)) {
    // Same name, address and full text (which holds the times and price) means the same entry posted twice.
    const key = [row.sport, row.region, row.arena_name, row.location, row.introduce, row.fee_label].map(collapse).join("|");
    const existing = byKey.get(key);
    if (existing) {
      existing.duplicateIds.push(row.id);
      continue;
    }
    const name = row.arena_name.trim().replace(/^[[［]/, "").replace(/[-,，]$/, "");
    const city = toTai(row.region.trim());
    const address = row.location.trim();
    const named = findCity(address);
    const addressCity = named && named !== city && address.includes(named.slice(0, 2)) && /[市縣]/.test(address) ? named : null;
    const place = field(row.introduce, "地點");
    const district = findDistrict(address, addressCity ?? city);
    byKey.set(key, {
      id: row.id,
      duplicateIds: [],
      order: row.sheet_row,
      sport: row.sport.trim(),
      name,
      city,
      district,
      address,
      addressCity,
      place: place && collapse(place) !== collapse(address) ? place : null,
      placeConflict: Boolean(place) && namesOtherPlace(toTai(place!), addressCity ?? city, district),
      introduce: row.introduce.trim(),
      photo:
        !row.photo || (photoUses.get(row.photo) ?? 0) >= STOCK_PHOTO_USES ? null : new URL(row.photo, origin).toString(),
      featured: row.is_featured,
      schedule: parseSchedule(row.arena_name, row.introduce),
      level: parseLevel(row.sport.trim(), row.arena_name, row.introduce),
      fee: parseFee(row.fee_label, row.fee_amount),
    });
  }
  return [...byKey.values()];
}

/** Reads the booking block of a team's public page. Throws when the page no longer looks like a team page. */
export function parseBookingPage(html: string): BookingInfo {
  const text = html
    .replace(/<(script|style)[\s\S]*?<\/\1>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");
  if (!text.includes("目前報名") && !text.includes("最近可約場次")) throw new Error("team page layout changed");

  const count = text.match(/目前報名\s*(\d+)\s*\/\s*(\d+)\s*人/);
  const slot = text.match(/最近可約場次\s*(\d{4})\/(\d{2})\/(\d{2})[（(]([一二三四五六日])[）)]\s*(?:(\d{2}:\d{2})(?:\s*[–-]\s*(\d{2}:\d{2}))?)?/);
  return {
    next: slot
      ? {
          date: `${slot[1]}-${slot[2]}-${slot[3]}`,
          weekday: dayOf(slot[4]),
          start: slot[5] ?? null,
          end: slot[6] ?? null,
          label: `${slot[1]}/${slot[2]}/${slot[3]}（${slot[4]}）${slot[5] ? `${slot[5]}${slot[6] ? `–${slot[6]}` : ""}` : ""}`,
        }
      : null,
    registered: count ? Number(count[1]) : null,
    capacity: count ? Number(count[2]) : null,
  };
}

/** Differences between the site's calculated slot and the organiser's own text, worded for players. */
export function bookingWarnings(team: Team, info: BookingInfo | null): string[] {
  const { schedule } = team;
  const warnings: string[] = [];
  if (schedule.datedText) {
    warnings.push(`介紹文字寫的是 ${schedule.datedText}，可能是單次或較早的活動，請先向團主確認是否還有開團。`);
  }
  if (team.placeConflict) {
    warnings.push(`介紹文字的地點寫「${team.place}」，和地址不一致，請先向團主確認地點。`);
  }
  if (!schedule.days.length) {
    warnings.push("介紹文字沒有寫星期幾，請先向團主確認日期。");
  }
  const next = info?.next;
  if (next) {
    if (schedule.days.length && !schedule.days.includes(next.weekday)) {
      warnings.push(`官網場次是${next.weekday}，但介紹文字寫${schedule.daysLabel}，請先向團主確認。`);
    }
    const sameDay = schedule.blocks.filter((b) => b.days.includes(next.weekday) || !b.days.length);
    const blocks = sameDay.length ? sameDay : schedule.blocks;
    if (next.start && blocks.length) {
      const [h, m] = next.start.split(":").map(Number);
      const start = h * 60 + m;
      const agrees = blocks.some((b) => b.start % 1440 === start || (b.ambiguous && b.start % HALF_DAY === start % HALF_DAY));
      if (!agrees) {
        warnings.push(`官網時段是 ${next.start}${next.end ? `–${next.end}` : ""}，但介紹文字寫 ${blocks.map(formatBlock).join("、")}，請先向團主確認。`);
      }
    }
  }
  return warnings;
}
