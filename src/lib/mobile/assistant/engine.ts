import { bookingWarnings, normalize } from "@/lib/crewplay/parse";
import { bookingUrl, teamUrl } from "@/lib/crewplay/source";
import type { BookingInfo, Team } from "@/lib/crewplay/types";
import { DISTRICTS } from "@/lib/crewplay/districts";
import { describe, EMPTY, understand, type Conditions } from "./conditions";
import { FAQS } from "./faq";
import { findKeyword, findName, squash } from "./names";
import { placeText, search, topicPattern, whenText, type Hit, type Preferences, type SearchResult } from "./search";

export const PAGE = 3;

export interface Memory {
  conditions: Conditions;
  offset: number;
  /** Team ids of the cards last shown, in order, so 第一個 can be answered. */
  shown: string[];
  focus: string | null;
  searched: boolean;
}

export const NEW_MEMORY: Memory = { conditions: EMPTY, offset: 0, shown: [], focus: null, searched: false };

export type Ask = "fee" | "place" | "time" | "level" | "ball" | "book" | "spots" | "contact" | "topic" | "all";

export interface Turn {
  kind: "search" | "team" | "faq" | "chat" | "unclear";
  reply: string;
  cards: Hit[];
  /** More teams our search considers suitable; the optional model may pick from these and `cards` only. */
  pool: Hit[];
  quickReplies: string[];
  nextQuestion: string | null;
  link: { label: string; url: string } | null;
  question: { teams: Team[]; asks: Ask[]; topic: string | null } | null;
}

const ASKS: [Ask, RegExp][] = [
  ["fee", /多少錢|費用|價格|價錢|團費|收費|幾元|幾塊|貴不貴|便宜|要錢/],
  ["place", /在哪|哪裡|地址|地點|位置|怎麼去|怎麼走|地圖|導航/],
  ["time", /幾點|什麼時候|何時|時間|星期幾|禮拜幾|週幾|哪天|哪一天|下一場|打多久|幾小時/],
  ["level", /程度|等級|新手|初學|適合我|很強|難不難|強度/],
  ["ball", /用球|什麼球|哪種球|球是|塑膠球|羽毛球是/],
  ["spots", /名額|還有位|有位子|額滿|滿了|剩.{0,2}[位個人]|幾個人|幾人|多少人|人數/],
  ["book", /報名|預約|參加|加入|訂位/],
  ["contact", /團主|主揪|聯絡|電話|誰開/],
];
/** Things people ask about that only the organiser's own text can answer. */
const TOPICS = /停車|冷氣|空調|球拍|租借|淋浴|洗澡|飲水|球鞋|鞋子|穿|女生|男生|小孩|兒童|親子|單打|雙打|混雙|幾面|場地數|遲到|請假|取消|規則|規定|注意|教練|教學|廁所|更衣|捷運|會員|網高/;

/** Topics that also make sense as a search condition. */
const SEARCHABLE = /停車|冷氣|空調|球拍|租借|淋浴|洗澡|小孩|兒童|親子|單打|雙打|混雙|教練|教學|捷運/;

const BLANK = { cards: [], pool: [], quickReplies: [], nextQuestion: null, link: null, question: null };
const START = ["週末想打羽球", "新手友善的匹克球", "平日晚上的排球"];

const applyPreferences = (c: Conditions, prefs: Preferences): { conditions: Conditions; assumed: string[] } => {
  const sport = !c.sports.length && !c.anySport && !c.keyword && prefs.sport;
  const city = !c.cities.length && !c.anyCity && !c.keyword && prefs.city;
  return {
    conditions: { ...c, sports: sport ? [sport] : c.sports, cities: city ? [city] : c.cities },
    assumed: [sport, city].filter((x): x is string => Boolean(x)),
  };
};

const countBy = (values: string[]) =>
  [...values.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
const listCounts = (counts: [string, number][]) => counts.map(([name, n]) => `${name} ${n} 團`).join("、");

/** One message. Pure, so earlier messages can be replayed to rebuild the conversation without storing it. */
export function step(teams: Team[], memory: Memory, message: string, prefs: Preferences, now: number): { memory: Memory; turn: Turn } {
  const text = normalize(message).trim();
  const byId = new Map(teams.map((t) => [t.id, t]));
  const shown = memory.shown.map((id) => byId.get(id)).filter((t): t is Team => Boolean(t));
  const say = (turn: Partial<Turn> & Pick<Turn, "kind" | "reply">, next: Partial<Memory> = {}) => ({
    memory: { ...memory, ...next },
    turn: { ...BLANK, ...turn },
  });

  const reset = /重新開始|重新來|從頭|清除條件|重設|全部清除|reset/i.exec(text);
  if (reset && text.length <= reset[0].length + 6) {
    return say({ kind: "chat", reply: "好，條件都清掉了。想打什麼運動、在哪裡、什麼時候？", quickReplies: START }, NEW_MEMORY);
  }
  if (/^(?:你好|妳好|嗨|哈囉|hi|hello|安安|早安|午安|晚安|在嗎)[!~。.\s]*$/i.test(text)) {
    return say({ kind: "chat", reply: "你好，告訴我想打什麼運動、在哪裡、什麼時候，我從 CrewPlay 官網的揪團裡幫你找。", quickReplies: START });
  }
  if (/^(?:謝謝|感謝|感恩|多謝|3q|thanks?|thank you|好的?|ok|了解|知道了|收到)(?:你|妳|您|喔|啦|囉|!|~|。|\s)*$/i.test(text)) {
    return say({ kind: "chat", reply: "不客氣，要換條件或想問某一團的細節，直接說就可以。", quickReplies: memory.searched ? ["換一批", "重新開始"] : START });
  }
  if (/你(?:是誰|會什麼|能做什麼|可以做什麼|能幫)|怎麼用|使用說明/.test(text)) {
    return say({
      kind: "chat",
      reply: "我可以依運動、縣市或行政區、星期、時段、程度、預算和場館名稱找揪團，也能回答某一團的費用、地點、時間，以及報名、取消和付款的規則。條件可以一次說完，也可以之後再改。",
      quickReplies: START,
    });
  }

  // ── A question about one or more teams ──
  const ordinals = [...text.matchAll(/第\s*([一二三四五1-5])\s*(?:個|團|張|家|間|場)/g)].map((m) => ("一二三四五".indexOf(m[1]) + 1 || Number(m[1])) - 1);
  const pointing = /(?:這|那)(?:一)?(?:團|場|家|間)|(?:這|那)個(?!週|周|禮拜|星期|月|假|時)|(?:它|他)(?:們)?(?:的|在|有|是|要)|剛剛(?:那|的)|上面(?:那|的)/.test(text);
  const topic = text.match(TOPICS)?.[0] ?? null;
  const asks: Ask[] = ASKS.filter(([, re]) => re.test(text)).map(([a]) => a);
  if (topic) asks.push("topic");

  const about = (list: Team[], wanted: Ask[] = asks) =>
    say(
      {
        kind: "team",
        reply: "",
        question: { teams: list, asks: wanted.length ? wanted : ["all"], topic },
        pool: list.map((team) => ({ team, score: 100, reasons: [], differs: [], misses: [], unknown: [] })),
        cards: list.map((team) => ({ team, score: 100, reasons: [], differs: [], misses: [], unknown: [] })),
        quickReplies: list.length === 1 ? ["費用多少？", "在哪裡？", "新手可以嗎？", "怎麼報名？"].filter((q) => !asks.some((a) => ASKS.find(([k]) => k === a)?.[1].test(q))) : [],
        link: list.length === 1 ? { label: "前往官網預約", url: bookingUrl(list[0].id) } : null,
      },
      { focus: list.length === 1 ? list[0].id : memory.focus }
    );

  if (ordinals.length) {
    const picked = ordinals.map((i) => shown[i]).filter((t): t is Team => Boolean(t));
    if (picked.length) return about(picked);
    return say({
      kind: "unclear",
      reply: shown.length ? `剛剛只列出 ${shown.length} 團，請說「第一個」到「第${"一二三四五"[shown.length - 1]}個」。` : "目前還沒有列出揪團。先告訴我想打什麼、在哪裡，我找到後你就可以問「第一個多少錢」。",
      quickReplies: shown.length ? ["第一個多少錢？"] : START,
    });
  }
  if (pointing && (asks.length || !/[^這那個團場一嗎呢?？\s]/.test(text))) {
    const focus = memory.focus ? byId.get(memory.focus) : shown.length === 1 ? shown[0] : null;
    if (focus) return about([focus]);
    if (shown.length) return about(shown);
  }

  const named = findName(text, teams);
  if (named) {
    const exact = teams.filter((t) => squash(t.name) === named.alias);
    const holding = teams.filter((t) => squash(`${t.name}${t.place ?? ""}`).includes(named.alias));
    const only = holding.length === 1 ? holding : exact.length === 1 && holding.length === exact.length ? exact : null;
    if (only) return about(only);
    // The name covers several entries of the same venue, so it becomes a filter, starting a new search.
    const u = understand(named.rest, { ...EMPTY, anyCity: true, anySport: true }, now, prefs.city);
    return find({ ...u.conditions, keyword: named.alias }, u.dateNote);
  }

  // ── How the app and the site work ──
  const faq = FAQS.find((f) => f.pattern.test(text));
  const u = understand(text, memory.conditions, now, prefs.city);
  const focused = memory.focus ? byId.get(memory.focus) : undefined;
  if (/天氣|下雨|氣溫|新聞|股票|笑話/.test(text)) return unclear();
  if (focused && asks.length && !(faq && ["cancel", "refund", "payment", "credit", "duel", "mine", "host", "support"].includes(faq.id))) {
    const onlyLevel = u.changed && asks.includes("level") && describe({ ...u.conditions, level: null }) === describe({ ...memory.conditions, level: null });
    if (!u.changed || (onlyLevel && /嗎|可不可以|適合|能不能|\?/.test(text))) return about([focused]);
  }
  if (faq && !(u.changed && !["cancel", "refund", "payment", "howto", "host", "duel"].includes(faq.id))) {
    return say({ kind: "faq", reply: faq.answer, link: faq.link ?? null, quickReplies: faq.quickReplies ?? [] });
  }
  if (/(?:哪些|什麼|哪幾種).{0,2}(?:運動|球類|項目)|不知道.{0,4}(?:打|玩)(?:什麼|哪)/.test(text)) {
    const at = u.conditions.cities.length && u.changed ? teams.filter((t) => u.conditions.cities.includes(t.city)) : teams;
    return say({
      kind: "chat",
      reply: `目前${at === teams ? "官網" : u.conditions.cities.join("、")}有 ${at.length} 團：${listCounts(countBy(at.map((t) => t.sport)))}。想打哪一種？`,
      quickReplies: countBy(at.map((t) => t.sport)).slice(0, 4).map(([s]) => s),
    });
  }
  if (/(?:哪些|哪個|哪幾個|什麼)(?:縣市|城市|地區|地方).{0,6}(?:有|可以)|(?:縣市|地區)有哪些/.test(text)) {
    const at = u.conditions.sports.length ? teams.filter((t) => u.conditions.sports.includes(t.sport)) : teams;
    const counts = countBy(at.map((t) => t.city));
    return say(
      {
        kind: "chat",
        reply: `${u.conditions.sports.join("、") || "全部運動"}目前在這些縣市有揪團：${listCounts(counts)}。`,
        quickReplies: counts.slice(0, 4).map(([c]) => `${c}${u.conditions.sports[0] ?? ""}`),
      },
      { conditions: u.conditions }
    );
  }

  if (u.ambiguousDistrict) {
    const cities = countBy(teams.map((t) => t.city).filter((city) => DISTRICTS[city]?.includes(u.ambiguousDistrict!)));
    return say(
      {
        kind: "chat",
        reply: `很多縣市都有${u.ambiguousDistrict}，你說的是哪一個？`,
        nextQuestion: "哪個縣市？",
        quickReplies: cities.slice(0, 5).map(([c]) => `${c}${u.ambiguousDistrict}`),
      },
      { conditions: { ...u.conditions, cities: [], excludeCities: [], district: null } }
    );
  }

  if (/太遠|近一點|近一些|離我近|我家附近|附近有/.test(text) && !u.changed) {
    const city = u.conditions.cities[0] ?? prefs.city;
    const near = city ? countBy(teams.filter((t) => t.city === city && t.district).map((t) => t.district!)) : countBy(teams.map((t) => t.city));
    return say({
      kind: "chat",
      reply: "我看不到你的位置。告訴我縣市或行政區，我就從那裡找。",
      nextQuestion: "你在哪個縣市或行政區？",
      quickReplies: near.slice(0, 5).map(([name]) => name),
    });
  }

  if (u.unknownSport) {
    const sports = countBy(teams.map((t) => t.sport));
    return say({
      kind: "chat",
      reply: `官網目前沒有${u.unknownSport}的揪團。現有的是${listCounts(sports)}，要不要看看其他運動？`,
      quickReplies: sports.slice(0, 3).map(([s]) => s),
    });
  }

  // ── Follow-ups ──
  if (/換一批|換一組|下一批|還有(?:沒有)?(?:別的|其他|嗎|更多)|其他的?(?:呢|嗎)?$|更多|不喜歡(?:這些)?$|都不(?:要|喜歡)/.test(text) && memory.searched && !u.changed) {
    return find(memory.conditions, null, memory.offset + PAGE);
  }

  if (!u.changed && topic && (focused || shown.length)) return about(focused ? [focused] : shown);
  if (topic && SEARCHABLE.test(topic)) return find({ ...u.conditions, topic }, u.dateNote);

  const keyword = findKeyword(u.rest, teams);
  if (keyword) {
    const conditions = u.changed ? { ...u.conditions, keyword } : { ...EMPTY, anyCity: true, anySport: true, keyword };
    const holding = teams.filter((t) => squash(`${t.name}${t.place ?? ""}`).includes(keyword));
    if (!u.changed && holding.length === 1) return about(holding);
    return find(conditions, u.dateNote);
  }
  if (!u.changed && asks.length && (memory.focus || shown.length)) {
    return about(focused ? [focused] : shown);
  }
  if (u.changed || /推薦|找|揪團|球局|打球|隨便|都可以|都行|你決定/.test(text)) return find(u.conditions, u.dateNote);

  return unclear();

  function unclear() {
    const venue = text.match(/([\p{Script=Han}A-Za-z0-9]{2,12}?)(?:還|現在|目前)?(?:有(?:沒有)?(?:開)?團|有開嗎|有嗎)/u)?.[1];
    return say({
      kind: "unclear",
      reply: venue
        ? `官網清單裡找不到名稱或地點含「${venue}」的揪團。可以改說縣市、行政區或運動，我幫你找附近的。`
        : "這句我沒看懂。我只能查 CrewPlay 官網上的揪團和報名規則，你可以說運動、地區、星期或時段，例如「週六下午左營羽球」。",
      quickReplies: memory.searched ? ["換一批", "重新開始"] : START,
    });
  }

  function find(asked: Conditions, dateNote: { label: string; daysAhead: number } | null, offset = 0) {
    const { conditions, assumed } = applyPreferences(asked, prefs);
    if (!describe(conditions) && !conditions.anySport && !conditions.cheapest) {
      return say(
        { kind: "chat", reply: "想打哪一種運動呢？告訴我之後，我就能幫你找揪團。", nextQuestion: "你想打哪一種運動？", quickReplies: ["羽球", "匹克球", "排球", "桌球"] },
        { conditions: asked, offset: 0 }
      );
    }
    const result = search(teams, conditions, prefs);
    const fitting = [...result.exact, ...result.open];
    const list = fitting.length ? fitting : result.nearest;
    const wrapped = offset >= list.length;
    const start = wrapped ? 0 : offset;
    const cards = list.slice(start, start + PAGE);
    const turn = searchTurn({ conditions, assumed, result, cards, start, wrapped: wrapped && offset > 0, dateNote });
    return say(
      { ...turn, pool: list.slice(start, start + 8), cards },
      { conditions: asked, offset: start, shown: cards.map((h) => h.team.id), focus: cards.length === 1 ? cards[0].team.id : null, searched: true }
    );
  }
}

const UNKNOWN_WORD = { sport: "", city: "", keyword: "", district: "行政區", days: "星期幾", time: "時段", level: "程度", budget: "明確費用", topic: "相關設施或說明" } as const;

function searchTurn(input: {
  conditions: Conditions;
  assumed: string[];
  result: SearchResult;
  cards: Hit[];
  start: number;
  wrapped: boolean;
  dateNote: { label: string; daysAhead: number } | null;
}): Pick<Turn, "kind" | "reply" | "quickReplies" | "nextQuestion"> {
  const { conditions: c, assumed, result, cards, start, wrapped, dateNote } = input;
  const what = describe(c) || "全部揪團";
  const { exact, open, nearest, relax } = result;
  const lines: string[] = [];
  let quickReplies: string[] = [];
  let nextQuestion: string | null = null;

  if (exact.length || open.length) {
    const total = exact.length + open.length;
    if (wrapped) lines.push(total > PAGE ? "符合的都看過了，從頭再列一次。" : "沒有其他符合的了，還是這幾團。");
    lines.push(
      exact.length
        ? start
          ? `「${what}」的第 ${start + 1} 到 ${start + cards.length} 團，共 ${total} 團。`
          : `有 ${exact.length} 團符合「${what}」${exact.length > PAGE ? `，先看這 ${cards.length} 團` : ""}。`
        : `沒有揪團寫明完全符合「${what}」，但有 ${open.length} 團可能可以，要先向團主確認。`
    );
    if (exact.length && open.length && !start) {
      const keys = [...new Set(open.flatMap((h) => h.unknown))].map((k) => UNKNOWN_WORD[k]).filter(Boolean);
      lines.push(`另外 ${open.length} 團沒寫${keys.join("或")}，要先向團主確認。`);
    }
    if (total > start + PAGE) quickReplies.push("換一批");
    if (total > PAGE) {
      if (!c.sports.length && !c.keyword && !c.anySport) {
        nextQuestion = "你想打哪一種運動？";
        quickReplies.push("羽球", "匹克球", "排球");
      } else if (!c.days.length && !c.excludeDays.length) {
        nextQuestion = "你哪天方便？";
        quickReplies.push("週末", "平日晚上");
      } else if (!c.slots.length && c.startFrom === null && c.endBy === null) {
        nextQuestion = "偏好早上、下午還是晚上？";
        quickReplies.push("下午", "晚上");
      } else if (!c.level) {
        nextQuestion = "你的程度大概在哪？";
        quickReplies.push("新手", "中階");
      } else if (c.budgetMax === null) {
        nextQuestion = "每次預算大概多少？";
        quickReplies.push("200 元以內");
      }
      if (nextQuestion) lines.push(`想縮小範圍的話，${nextQuestion}`);
    }
    if (!nextQuestion && cards.length) quickReplies.push("第一個多少錢？", "第一個在哪裡？");
  } else {
    lines.push(wrapped ? `最接近「${what}」的就是這些了。` : `目前沒有符合「${what}」的揪團。`);
    if (relax.length) {
      lines.push(`最接近的做法是${relax.slice(0, 2).map((r) => `${r.label}，就有 ${r.count} 團`).join("；或")}。`);
      if (nearest.length) lines.push("先列出最接近的，和你的條件不同的地方寫在卡片上。");
      quickReplies = relax.slice(0, 3).map((r) => r.reply);
    } else if (nearest.length) {
      lines.push("只放寬一個條件也找不到，先列出最接近的，和你的條件不同的地方寫在卡片上。");
      quickReplies = ["不限地區", "不限星期幾"];
    }
  }
  if (assumed.length) lines.push(`你沒提到的部分，先用你的偏好（${assumed.join("、")}）來找。`);
  if (dateNote && dateNote.daysAhead < 7) {
    lines.push(`官網只開放至少 7 天後的場次，所以${dateNote.label}的不能在官網報名，這裡是同樣星期幾的揪團。`);
  }
  if (cards.some((h) => h.team.schedule.datedText)) lines.push("標示日期較舊的揪團，請先確認是否還有開。");
  return { kind: "search", reply: lines.join(""), quickReplies: [...new Set(quickReplies)].slice(0, 5), nextQuestion };
}

/** Lines of the organiser's text that mention a word. */
const linesWith = (team: Team, word: RegExp) =>
  [...new Set(team.introduce.split(/\n|(?<=[。！!])/).map((l) => l.trim()).filter((l) => word.test(normalize(l))))].slice(0, 3);

const trim = (text: string) => text.replace(/[。.,，;；\s]+$/, "");
const quote = (text: string) => `「${text.length > 90 ? `${text.slice(0, 90)}…` : text}」`;

/** Answers from the team's own text; whatever it does not say is reported as not stated. */
export function answerTeam(team: Team, asks: Ask[], topic: string | null, info: BookingInfo | null | undefined): string {
  const out: string[] = [];
  const all = asks.includes("all");
  if (all || asks.includes("time")) {
    out.push(`時間：${whenText(team)}。`);
    if (info?.next) out.push(`官網下一個可約場次是 ${info.next.label}。`);
  }
  if (all || asks.includes("place")) {
    out.push(`地點：${team.place ? `${team.place}，` : ""}${team.address}${team.address.includes(team.city.slice(1, 2)) ? "" : `（${placeText(team)}）`}。`);
  }
  if (all || asks.includes("fee")) {
    out.push(team.fee.label ? `費用：${trim(team.fee.label)}${team.fee.max === 0 ? "" : "，直接交給團主"}。` : "介紹沒有寫費用，請先問團主。");
  }
  if (all || asks.includes("level")) {
    const newcomer = /新手|初學/.test(topic ?? "") || asks.includes("level");
    out.push(team.level.text ? `程度：${trim(team.level.text)}。` : "介紹沒有寫程度。");
    if (newcomer && !all) {
      if (team.level.noBeginners) out.push("介紹寫明不適合新手。");
      else if (team.level.beginnerFriendly) out.push("介紹寫到歡迎新手或不限程度。");
      else if (!team.level.buckets.includes("beginner")) out.push("介紹沒說收不收新手，請先問團主。");
    }
  }
  if (asks.includes("ball")) {
    const line = linesWith(team, /用\s*球/)[0];
    out.push(line ? `${trim(line.replace(/^用\s*球\s*[:：]\s*/, "用球："))}。` : "介紹沒有寫用球。");
  }
  if (asks.includes("spots")) {
    out.push(
      info?.registered != null && info.capacity != null
        ? `官網目前顯示報名 ${info.registered} / ${info.capacity} 人，這個數字只算官網報名，實際名額請問團主。`
        : "目前讀不到官網的報名人數，請到官網預約頁查看。"
    );
    const line = linesWith(team, /\d+\s*(?:人|位)|滿團|額滿/)[0];
    if (line) out.push(`介紹寫到${quote(line)}。`);
  }
  if (asks.includes("contact")) {
    out.push(`團主的聯絡方式要到官網這一團的頁面或報名後查看：${teamUrl(team.id).replace("https://", "")}。`);
  }
  if (asks.includes("topic") && topic && !(asks.includes("level") && /新手|初學/.test(topic))) {
    const lines = linesWith(team, topicPattern(topic));
    out.push(lines.length ? `關於${topic}，介紹寫：${lines.map(quote).join("")}。` : `介紹沒有提到${topic}，請先問團主。`);
    if (topic === "取消" || topic === "請假") out.push("在官網取消已報名的揪團會扣 20 分信用分。");
  }
  if (asks.includes("book")) {
    out.push("點「前往官網預約」會打開官網這一團的預約頁，用官網的 LINE 或 Email 登入後報名，結果以官網為準。");
    if (info?.next && !asks.includes("time")) out.push(`官網下一個可約場次是 ${info.next.label}。`);
  }
  const warnings = bookingWarnings(team, info ?? null);
  if ((all || asks.includes("time") || asks.includes("book")) && warnings.length) out.push(`提醒：${warnings[0]}`);
  return `${team.name}\n${out.join("\n")}`;
}
