import type { Day, Level, Slot } from "@/lib/ai-acquisition/types";
import { ALL_CITIES, DISTRICTS, shortDistrict, toTai } from "@/lib/crewplay/districts";
import { DAYS, formatClock, formatDays, normalize } from "@/lib/crewplay/parse";

/** What the player asked for so far. Empty arrays and nulls mean "not asked", never "any" as an answer. */
export interface Conditions {
  sports: string[];
  excludeSports: string[];
  cities: string[];
  excludeCities: string[];
  district: string | null;
  excludeDistricts: string[];
  days: Day[];
  excludeDays: Day[];
  slots: Slot[];
  /** Start-time window and latest end, in minutes after midnight. */
  startFrom: number | null;
  startTo: number | null;
  endBy: number | null;
  level: Level | null;
  budgetMax: number | null;
  /** Team or venue wording found in the live list. */
  keyword: string | null;
  /** Something only the organiser's text can confirm, such as 停車 or 冷氣. */
  topic: string | null;
  cheapest: boolean;
  /** Set when the player said any place or any sport will do, so the saved preference is not applied. */
  anyCity: boolean;
  anySport: boolean;
}

export const EMPTY: Conditions = {
  sports: [], excludeSports: [], cities: [], excludeCities: [], district: null, excludeDistricts: [], days: [], excludeDays: [], slots: [],
  startFrom: null, startTo: null, endBy: null, level: null, budgetMax: null, keyword: null, topic: null,
  cheapest: false, anyCity: false, anySport: false,
};

export interface Understood {
  conditions: Conditions;
  /** The message changed or restated at least one condition. */
  changed: boolean;
  /** A calendar day such as 今天 or 1/3 that was turned into a weekday. */
  dateNote: { label: string; daysAhead: number } | null;
  /** The message with everything understood blanked out. */
  rest: string;
  unknownSport: string | null;
  /** 東區, 北區 and the like, named without a city that has one. */
  ambiguousDistrict: string | null;
}

const SPORTS: [string, RegExp][] = [
  ["羽球", /羽毛球|羽球|badminton/gi],
  ["匹克球", /匹克球|皮克球|匹克|pickle\s*ball/gi],
  ["排球", /沙灘排球|排球|volleyball/gi],
  ["桌球", /桌球|乒乓球?|table tennis/gi],
  ["籃球", /籃球|鬥牛|basketball/gi],
  ["棒球", /棒球|baseball/gi],
  ["玉米洞", /玉米洞|沙包|cornhole/gi],
];
const OTHER_SPORTS = /網球|足球|壘球|撞球|高爾夫球?|保齡球|游泳|跑步|壁球|手球|曲棍球|飛盤|瑜珈|健身|單車|登山|衝浪|拳擊/;

const AREAS: Record<string, string[]> = {
  雙北: ["台北市", "新北市"], 大台北: ["台北市", "新北市"],
  北部: ["台北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣"],
  中部: ["苗栗縣", "台中市", "彰化縣", "南投縣", "雲林縣"],
  南部: ["嘉義市", "嘉義縣", "台南市", "高雄市", "屏東縣"],
  東部: ["宜蘭縣", "花蓮縣", "台東縣"],
  新竹: ["新竹市", "新竹縣"], 嘉義: ["嘉義市", "嘉義縣"],
};

/** Short names that are everyday words or school names; they need their 區/鄉/鎮 to count as a place. */
const FULL_NAME_ONLY = new Set(["和平", "成功", "大同", "安定", "新社", "水上", "元長", "光復", "復興", "中正", "仁愛", "池上", "大社", "新市", "大樹", "東山", "內門"]);
const DISTRICT_CITY_ORDER = ["台北市", "新北市", "高雄市", "台中市", "台南市", "桃園市", ...ALL_CITIES];

const DISTRICT_WORD = `(?:${[
  ...new Set(Object.values(DISTRICTS).flat().flatMap((d) => (d.length > 2 && !FULL_NAME_ONLY.has(shortDistrict(d)) ? [d, shortDistrict(d)] : [d]))),
]
  .sort((a, b) => b.length - a.length)
  .join("|")})`;
const districtsIn = (text: string) => (text.match(new RegExp(DISTRICT_WORD, "g")) ?? []).map((d) => shortDistrict(d.length === 2 && !/區$/.test(d) ? `${d}區` : d));

const DIGITS: Record<string, number> = { 零: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

/** 兩百五 → 250, 十二 → 12. */
function chineseNumber(word: string): number | null {
  let m = word.match(/^([一二兩三四五六七八九])百(?:零?([一二三四五六七八九])(十)?)?$/);
  if (m) return DIGITS[m[1]] * 100 + (m[2] ? DIGITS[m[2]] * (word.includes("零") ? 1 : 10) : 0);
  m = word.match(/^([一二兩三四五六七八九])?十([一二三四五六七八九])?$/);
  if (m) return (m[1] ? DIGITS[m[1]] : 1) * 10 + (m[2] ? DIGITS[m[2]] : 0);
  return word.length === 1 ? (DIGITS[word] ?? null) : null;
}

const SLOT_ORDER: Slot[] = ["morning", "afternoon", "evening"];

const NUM = "(?:\\d{1,4}|[一二兩三四五六七八九]百(?:零?[一二三四五六七八九]十?)?)";
const toNumber = (s: string) => (/^\d+$/.test(s) ? Number(s) : chineseNumber(s));

const NOT = "(?:不要|不想(?:打|去)?|不喜歡|不打|不去|除了|扣掉|排除|避開|別)\\s*(?:在|去|打|是|找)?\\s*";
const WEEK = "(?:星期|禮拜|週|周|拜)";
const DAY_GROUP = `${WEEK}\\s*[一二三四五六日天](?:\\s*[、,/及和跟或與]?\\s*(?:${WEEK})?\\s*[一二三四五六日天](?![點百十級個位人面]))*`;

const dayOf = (c: string): Day => DAYS["一二三四五六日".indexOf(c === "天" ? "日" : c)];
const daysIn = (text: string) => {
  const found = [...text.replace(new RegExp(WEEK, "g"), "").matchAll(/[一二三四五六日天]/g)].map((m) => dayOf(m[0]));
  return DAYS.filter((d) => found.includes(d));
};

const TAIPEI_OFFSET = 8 * 3_600_000;

/** Weekday and distance of a calendar day, counted in Taiwan time. */
function resolveDate(text: string, now: number): { match: string; day: Day; daysAhead: number } | null {
  const today = new Date(now + TAIPEI_OFFSET);
  const weekday = (today.getUTCDay() + 6) % 7;
  const at = (match: string, ahead: number) => ({ match, day: DAYS[(weekday + ahead) % 7], daysAhead: ahead });

  const near = text.match(/今天|今晚|今日|明天|明晚|明日|大後天|後天/)?.[0];
  if (near) return at(near, near.startsWith("今") ? 0 : near.startsWith("明") ? 1 : near === "後天" ? 2 : 3);

  const week = text.match(new RegExp(`(這|本|下下|下)(?:個)?${WEEK}([一二三四五六日天])`));
  if (week) {
    const ahead = DAYS.indexOf(dayOf(week[2])) - weekday + (week[1] === "下" ? 7 : week[1] === "下下" ? 14 : 0);
    if (ahead >= 0) return at(week[0], ahead);
  }
  const date = text.match(/(?<!\d)(1[0-2]|0?[1-9])\s*[/月]\s*(3[01]|[12]\d|0?[1-9])(?!\d)\s*[日號]?/);
  if (date) {
    const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
    let then = Date.UTC(today.getUTCFullYear(), Number(date[1]) - 1, Number(date[2]));
    if (then < start) then = Date.UTC(today.getUTCFullYear() + 1, Number(date[1]) - 1, Number(date[2]));
    return at(date[0], Math.round((then - start) / 86_400_000));
  }
  return null;
}

export function understand(message: string, before: Conditions, now: number, homeCity: string | null = null): Understood {
  let rest = toTai(normalize(message));
  // A facility question (停車, 冷氣) belongs to the message that asked it, not to the whole conversation.
  const c: Conditions = { ...before, topic: null };
  let changed = false;
  const take = (pattern: RegExp | string): string[] => {
    const found: string[] = [];
    rest = rest.replace(typeof pattern === "string" ? new RegExp(pattern, "g") : pattern, (m) => {
      found.push(m);
      return " ";
    });
    if (found.length) changed = true;
    return found;
  };
  const adding = /也(?:可以|行|能|ok|想)|加上|再加/i.test(rest);

  // ── Lifting a condition ──
  if (take(/(?:不限|不管|放寬|不拘)(?:制)?(?:預算|費用|價格|價錢)|(?:預算|價格|價錢|費用)(?:不限|沒差|無所謂|都可以|不拘|沒關係|放寬)/g).length) {
    c.budgetMax = null;
    c.cheapest = false;
  }
  if (take(/(?:不限|不管|放寬|不拘)(?:制)?(?:程度|等級)|程度(?:不限|沒差|無所謂|都可以|不拘|放寬)/g).length) c.level = null;
  if (take(/(?:不限|不管|不拘)(?:制)?(?:地區|縣市|地點|地方)|(?:地區|縣市|地點|哪裡)(?:不限|沒差|無所謂|都可以|都行|不拘)|全台灣?|全國|各地/g).length) {
    Object.assign(c, { cities: [], excludeCities: [], district: null, excludeDistricts: [], anyCity: true });
  }
  if (take(/放寬(?:到)?(?:整個|全)?(?:地區|縣市|(?=[^\s]{2}[市縣]))|(?:不限|不管)行政區/g).length) {
    if (c.district) c.district = null;
    else Object.assign(c, { cities: [], anyCity: true });
  }
  if (take(/(?:不限|不管|放寬|不拘)(?:制)?(?:星期|日子|日期)(?:幾)?|(?:星期幾|哪天|哪一天|每天|日期)(?:都可以|都行|不限|沒差|無所謂)/g).length) {
    Object.assign(c, { days: [], excludeDays: [] });
  }
  if (take(/(?:不限|不管|放寬|不拘)(?:制)?(?:時段|時間)|(?:時段|時間|幾點)(?:都可以|都行|不限|沒差|無所謂|不拘)/g).length) {
    Object.assign(c, { slots: [], startFrom: null, startTo: null, endBy: null });
    if (/時間/.test(message)) Object.assign(c, { days: [], excludeDays: [] });
  }
  if (take(/(?:不限|不管|不拘)(?:制)?(?:運動|球類)|(?:運動|球類|什麼球|什麼運動)(?:都可以|都行|不限|沒差|不拘)/g).length) {
    Object.assign(c, { sports: [], excludeSports: [], anySport: true });
  }

  // ── Sport ──
  const wanted: string[] = [];
  const refused: string[] = [];
  for (const [sport, pattern] of SPORTS) {
    if (take(`${NOT}(?:${pattern.source})`).length) refused.push(sport);
    // "羽球館" and "排球場" name the sport too, but the word stays readable as part of a venue name.
    if (take(new RegExp(pattern.source, pattern.flags)).length) wanted.push(sport);
  }
  if (refused.length) {
    if (/除了|以外|之外/.test(message)) c.sports = [];
    c.excludeSports = [...new Set([...c.excludeSports, ...refused])];
    c.sports = c.sports.filter((s) => !refused.includes(s));
    c.anySport = !c.sports.length;
  }
  if (wanted.length) {
    c.sports = adding ? [...new Set([...c.sports, ...wanted])] : wanted;
    c.excludeSports = c.excludeSports.filter((s) => !wanted.includes(s));
    c.keyword = null;
  }
  const unknownSport = wanted.length ? null : (rest.match(OTHER_SPORTS)?.[0] ?? null);

  // ── Place ──
  const cityNames = (text: string) =>
    ALL_CITIES.filter((city) => text.includes(city) || (!/^(?:新竹|嘉義)/.test(city) && text.includes(city.slice(0, 2))));
  const cityWord = `(?:${[...ALL_CITIES, ...ALL_CITIES.map((x) => x.slice(0, 2)), ...Object.keys(AREAS)].join("|")})`;
  const noCity = take(`${NOT}${cityWord}(?:\\s*[、,和跟或]\\s*${cityWord})*`).flatMap(cityNames);
  if (noCity.length) {
    c.excludeCities = [...new Set([...c.excludeCities, ...noCity])];
    c.cities = c.cities.filter((x) => !noCity.includes(x));
    if (!c.cities.length) Object.assign(c, { district: null, anyCity: true });
  }
  const noDistrict = take(`${NOT}${DISTRICT_WORD}(?:\\s*[、,和跟或]\\s*${DISTRICT_WORD})*`).flatMap(districtsIn);
  if (noDistrict.length) {
    c.excludeDistricts = [...new Set([...c.excludeDistricts, ...noDistrict])];
    if (c.district && noDistrict.includes(shortDistrict(c.district))) c.district = null;
  }
  const cityHits = take(cityWord);
  const cities = [...new Set(cityHits.flatMap((w) => AREAS[w] ?? cityNames(w)))];
  if (cities.length) {
    c.cities = adding ? [...new Set([...c.cities, ...cities])] : cities;
    c.excludeCities = c.excludeCities.filter((x) => !cities.includes(x));
    Object.assign(c, { district: null, excludeDistricts: [], anyCity: false, keyword: null });
  }
  const preferred = [...cities, ...(cities.length ? [] : c.cities), ...(homeCity ? [homeCity] : []), ...DISTRICT_CITY_ORDER];
  const inCity = (city: string) =>
    DISTRICTS[city]?.find((d) => rest.includes(d)) ??
    DISTRICTS[city]?.find((d) => d.length > 2 && !FULL_NAME_ONLY.has(shortDistrict(d)) && rest.includes(shortDistrict(d)));
  // 東區, 北區 and the like exist in many cities, so they only count inside a city we already know.
  const districtCity = preferred.find((city, i) => {
    const d = inCity(city);
    return d && (d.length > 2 || i < preferred.length - DISTRICT_CITY_ORDER.length);
  });
  if (districtCity && (!cities.length || cities.includes(districtCity))) {
    const d = inCity(districtCity)!;
    take(d.length > 2 ? `${shortDistrict(d)}[區鄉鎮市]?` : d);
    Object.assign(c, { cities: [districtCity], district: d, anyCity: false });
    c.excludeCities = c.excludeCities.filter((x) => x !== districtCity);
    c.excludeDistricts = c.excludeDistricts.filter((x) => x !== shortDistrict(d));
    if (!cities.length) c.keyword = null;
  }

  const ambiguousDistrict = rest.match(/(?<![\u4e00-\u9fff])[東西南北中]區|^[東西南北中]區/)?.[0] ?? null;

  // ── Day ──
  const refusedDays = [
    ...take(`${NOT}(?:每(?:個)?)?${DAY_GROUP}(?:以外|之外)?`),
    ...take(`${DAY_GROUP}\\s*(?:不行|不方便|沒空|不能|以外|除外|有事)`),
  ].flatMap(daysIn);
  if (take(`${NOT}(?:週末|周末|假日)|(?:週末|周末|假日)(?:不行|沒空|不方便)`).length) refusedDays.push("週六", "週日");
  if (take(`${NOT}平日|平日(?:不行|沒空|不方便)`).length) refusedDays.push(...DAYS.slice(0, 5));
  if (refusedDays.length) {
    c.excludeDays = DAYS.filter((d) => refusedDays.includes(d) || c.excludeDays.includes(d));
    c.days = c.days.filter((d) => !refusedDays.includes(d));
  }
  const date = resolveDate(rest, now);
  const days: Day[] = [];
  if (date) {
    if (/今晚|明晚/.test(date.match)) rest = rest.replace(/[今明]晚/, "$& 晚上");
    take(date.match.replace(/[/.]/g, "\\$&"));
    days.push(date.day);
  }
  const range = rest.match(new RegExp(`${WEEK}([一二三四五六日天])\\s*(?:到|至|~|-)\\s*${WEEK}?([一二三四五六日天])`));
  if (range) {
    const [from, to] = [DAYS.indexOf(dayOf(range[1])), DAYS.indexOf(dayOf(range[2]))];
    if (from < to) days.push(...DAYS.slice(from, to + 1));
    take(range[0]);
  }
  days.push(...take(DAY_GROUP).flatMap(daysIn));
  if (take(/平日|週間|上班日/g).length) days.push(...DAYS.slice(0, 5));
  if (take(/(?:這|本|下)?(?:個)?(?:週末|周末|假日|六日)/g).length) days.push("週六", "週日");
  if (days.length) {
    c.days = DAYS.filter((d) => days.includes(d) || (adding && c.days.includes(d)));
    c.excludeDays = c.excludeDays.filter((d) => !days.includes(d));
  }

  // ── Time ── (便宜一點 is read first, so that 一點 is not taken for one o'clock)
  if (take(/便宜(?:一?點)?(?:的)?|不要太貴|太貴(?:了)?|最便宜|省錢/g).length) c.cheapest = true;
  const HOUR = "(?:\\d{1,2}|十[一二]?|(?<![早晚近遠多少有快慢高低強弱])一|[二兩三四五六七八九])";
  const CLOCK = `(早上|上午|中午|下午|傍晚|晚上|晚間)?\\s*(${HOUR})(?:\\s*[:點]\\s*(半|\\d{2})?)`;
  const minutes = (mark: string | undefined, hour: string, half: string | undefined) => {
    const h = toNumber(hour) ?? 0;
    if (h > 24) return null;
    const morning = mark ? /早上|上午/.test(mark) : /早上|上午/.test(message);
    const pm = mark ? !morning : !morning && h < 9;
    return (pm && h < 12 ? h + 12 : h) * 60 + (half === "半" ? 30 : Number(half ?? 0));
  };
  let clockSet = false;
  const setClock = (values: Partial<Conditions>) => {
    clockSet = true;
    Object.assign(c, { startFrom: null, startTo: null, endBy: null, slots: [] }, values);
  };
  const between = rest.match(new RegExp(`${CLOCK}\\s*(?:到|至|~|-)\\s*${CLOCK}`));
  const after = rest.match(new RegExp(`${CLOCK}\\s*(?:以後|之後|過後|後|起)`));
  const until = rest.match(new RegExp(`${CLOCK}\\s*(?:以前|之前|前)`));
  const around = rest.match(new RegExp(CLOCK));
  if (between) {
    const from = minutes(between[1], between[2], between[3]);
    const to = minutes(between[4] ?? between[1], between[5], between[6]);
    if (from !== null && to !== null && to > from) setClock({ startFrom: from, endBy: to });
    take(between[0]);
  } else if (after || until) {
    const from = after && minutes(after[1], after[2], after[3]);
    const to = until && minutes(until[1], until[2], until[3]);
    setClock({ startFrom: from ?? null, endBy: to ?? null });
    if (after) take(after[0]);
    if (until) take(until[0]);
  } else if (around) {
    const at = minutes(around[1], around[2], around[3]);
    if (at !== null) setClock({ startFrom: at - 30, startTo: at + 30 });
    take(around[0]);
  }
  const later = take(/晚(?:一)?點(?!\d)|再晚/g).length > 0;
  if (later || take(/早(?:一)?點|再早/g).length) {
    const at = SLOT_ORDER.indexOf(c.slots[0] ?? (later ? "afternoon" : "evening"));
    setClock({ slots: [SLOT_ORDER[Math.min(2, Math.max(0, at + (later ? 1 : -1)))]] });
  }
  const slots: Slot[] = [];
  const slotWords: [Slot, string][] = [
    ["morning", "早上|上午|早晨|清晨|一早|晨間"],
    ["afternoon", "下午|午後|中午"],
    ["evening", "晚上|晚間|夜間|傍晚|下班後?|放學後?"],
  ];
  for (const [slot, words] of slotWords) {
    if (take(`${NOT}(?:${words})`).length) c.slots = (c.slots.length ? c.slots : SLOT_ORDER).filter((s) => s !== slot);
    if (take(words).length) slots.push(slot);
  }
  if (slots.length && !clockSet) {
    c.slots = adding ? [...new Set([...c.slots, ...slots])] : slots;
    Object.assign(c, { startFrom: null, startTo: null, endBy: null });
  }

  // ── Level ──
  take(/(?:不是|非|不算)\s*(?:新手|初學者?)/g);
  if (take(/新手|初學者?|初階|初級|入門|零基礎|沒打過|沒經驗|第一次打?|剛(?:開始|學|接觸)[學打]?|不太會打|菜鳥/g).length) c.level = "beginner";
  else if (take(/中階|中級|中等|普通程度|中上|中下|有一點基礎/g).length) c.level = "intermediate";
  else if (take(/進階|高階|高級|高手|校隊|強度高|很強|競技/g).length) c.level = "advanced";
  else {
    const grade = rest.match(/(?:第)?(\d{1,2}|[一二三四五六七八九十])\s*級/);
    if (grade) {
      const n = toNumber(grade[1]) ?? 0;
      c.level = n <= 5 ? "beginner" : n <= 9 ? "intermediate" : "advanced";
      take(grade[0]);
    }
  }

  // ── Budget ──
  const money =
    rest.match(new RegExp(`(${NUM})\\s*(?:元|塊錢?|NT\\$?)?\\s*(?:以內|以下|內|之內|左右|上下)`)) ??
    rest.match(new RegExp(`(?:預算|最多|不(?:要|能)?超過|低於|\\$)\\D{0,4}?(${NUM})\\s*(?:元|塊錢?)?`)) ??
    rest.match(new RegExp(`(${NUM})\\s*(?:元|塊錢?)`));
  const amount = money && toNumber(money[1]);
  if (money && amount !== null && amount >= 10) {
    c.budgetMax = amount;
    take(money[0].replace(/\$/g, "\\$"));
  }
  if (take(/(?<!是)免費(?:的)?/g).length) c.budgetMax = 0;

  return { conditions: c, changed, dateNote: date && days.length ? { label: date.match, daysAhead: date.daysAhead } : null, rest, unknownSport, ambiguousDistrict };
}

const SLOT_WORD: Record<Slot, string> = { morning: "早上", afternoon: "下午", evening: "晚上" };
export const LEVEL_WORD: Record<Level, string> = { beginner: "新手／初階", intermediate: "中階", advanced: "進階" };

export function timeWord(c: Conditions): string {
  if (c.startFrom !== null && c.startTo !== null) return `${formatClock(c.startFrom + 30)} 左右`;
  const parts = [c.startFrom !== null && `${formatClock(c.startFrom)} 後`, c.endBy !== null && `${formatClock(c.endBy)} 前結束`].filter(Boolean);
  return parts.length ? parts.join("、") : c.slots.map((s) => SLOT_WORD[s]).join("、");
}

const cityWords = (cities: string[]) => {
  const area = Object.entries(AREAS).find(([, list]) => list.length === cities.length && list.every((x) => cities.includes(x)));
  return area ? area[0] : cities.join("、");
};

/** The conditions as one readable phrase. */
export function describe(c: Conditions): string {
  return [
    c.keyword,
    c.district ? `${c.cities[0]}${c.district}` : cityWords(c.cities),
    c.excludeCities.length && `不含${c.excludeCities.join("、")}`,
    c.excludeDistricts.length && `不含${c.excludeDistricts.join("、")}`,
    c.days.length && formatDays(c.days),
    c.excludeDays.length && `避開${formatDays(c.excludeDays)}`,
    timeWord(c),
    c.level && LEVEL_WORD[c.level],
    c.sports.join("或"),
    c.excludeSports.length && `不含${c.excludeSports.join("、")}`,
    c.topic && `有提到${c.topic}`,
    c.budgetMax !== null && (c.budgetMax === 0 ? "免費" : `${c.budgetMax} 元以內`),
  ]
    .filter(Boolean)
    .join("・");
}
