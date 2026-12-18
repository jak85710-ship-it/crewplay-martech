import type {
  Day,
  ExtractionResult,
  Level,
  Persona,
  Profile,
  ProfileField,
  Slot,
  Sport,
} from "./types";

const SPORT_PATTERNS: [Sport, RegExp][] = [
  ["羽球", /羽球|羽毛球|badminton/i],
  ["桌球", /桌球|乒乓/],
  ["籃球", /籃球|打球鬥牛|basketball/i],
  ["匹克球", /匹克球|pickleball/i],
];

const LEVEL_PATTERNS: [Level, RegExp][] = [
  ["advanced", /進階|高階|高級|高手|校隊/],
  ["beginner", /新手|初學|初階|入門|剛開始|零基礎|初級/],
  ["intermediate", /中階|中等|中級|普通程度/],
];

const DISTRICT_TO_CITY: Record<string, string> = {
  板橋: "新北市", 新莊: "新北市", 三重: "新北市", 中和: "新北市", 永和: "新北市",
  蘆洲: "新北市", 新店: "新北市", 土城: "新北市", 林口: "新北市",
  中山: "台北市", 大安: "台北市", 信義: "台北市", 內湖: "台北市", 松山: "台北市",
  士林: "台北市", 文山: "台北市", 南港: "台北市",
  西屯: "台中市", 北屯: "台中市", 南屯: "台中市",
  左營: "高雄市", 三民: "高雄市",
};

const CITY_PATTERNS: [string, RegExp][] = [
  ["台北市", /[台臺]北/],
  ["新北市", /新北/],
  ["桃園市", /桃園/],
  ["台中市", /[台臺]中/],
  ["台南市", /[台臺]南/],
  ["高雄市", /高雄/],
];

const DAY_BY_CHAR: Record<string, Day> = {
  一: "週一", 二: "週二", 三: "週三", 四: "週四", 五: "週五", 六: "週六", 日: "週日", 天: "週日",
};

const PAIN_PATTERNS: [string, RegExp][] = [
  ["人工對帳／收費", /對帳|收費|收款|帳務/],
  ["場地空檔難填", /空檔|閒置|沒人訂|訂不滿|場地.*空/],
  ["缺人湊團", /缺人|找不到人|湊不齊|人數不夠/],
  ["臨時取消／放鴿子", /放鴿子|臨時取消|臨時不來|爽約/],
  ["排程混亂", /排程|排班|行程.*亂/],
];

const FIELD_QUESTIONS: Partial<Record<ProfileField, string>> = {
  sport: "你想打哪一種運動呢？（羽球、桌球、籃球、匹克球）",
  location: "你方便在哪個地區或行政區打球呢？",
  time: "你通常哪一天、什麼時段方便？",
  level: "你覺得自己的程度是初階、中階還是進階？",
  budget: "每次打球的預算大概多少？",
  painPoints: "目前經營上最困擾你的是哪一件事？（對帳、空檔、缺人、放鴿子、排程）",
};

function detectPersona(text: string): { persona: Persona; hit: string | null } {
  const venue = text.match(/場館經營|場館業者|館長|場地出租|我的場地|我(?:是|有|經營|開|管理).{0,8}(?:館|場地)/);
  if (venue) return { persona: "venue", hit: venue[0] };
  const organizer = text.match(/團主|主揪|開團|球團的|我的球團|經營.{0,4}球團/);
  if (organizer) return { persona: "organizer", hit: organizer[0] };
  return { persona: "player", hit: null };
}

export function extractProfile(rawText: string): ExtractionResult {
  const text = rawText.trim();
  const evidence: ExtractionResult["evidence"] = {};

  const { persona, hit: personaHit } = detectPersona(text);
  if (personaHit) evidence.persona = [personaHit];

  let sport: Sport | null = null;
  for (const [name, pattern] of SPORT_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      sport = name;
      evidence.sport = [m[0]];
      break;
    }
  }

  let level: Level | null = null;
  for (const [name, pattern] of LEVEL_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      level = name;
      evidence.level = [m[0]];
      break;
    }
  }

  let district: string | null = null;
  let city: string | null = null;
  for (const [name, cityName] of Object.entries(DISTRICT_TO_CITY)) {
    if (text.includes(name)) {
      district = name;
      city = cityName;
      evidence.location = [name];
      break;
    }
  }
  if (!city) {
    for (const [name, pattern] of CITY_PATTERNS) {
      const m = text.match(pattern);
      if (m) {
        city = name;
        evidence.location = [m[0]];
        break;
      }
    }
  }

  const days = new Set<Day>();
  const timeEvidence: string[] = [];
  for (const m of text.matchAll(/(?:週|周|星期|禮拜)([一二三四五六日天])/g)) {
    days.add(DAY_BY_CHAR[m[1]]);
    timeEvidence.push(m[0]);
  }
  const weekday = text.match(/平日|週間/);
  if (weekday) {
    (["週一", "週二", "週三", "週四", "週五"] as Day[]).forEach((d) => days.add(d));
    timeEvidence.push(weekday[0]);
  }
  const weekend = text.match(/週末|周末|假日/);
  if (weekend) {
    days.add("週六");
    days.add("週日");
    timeEvidence.push(weekend[0]);
  }

  const slots = new Set<Slot>();
  const slotPatterns: [Slot, RegExp][] = [
    ["morning", /早上|早晨|上午/],
    ["afternoon", /下午/],
    ["evening", /晚上|晚間|下班後|夜間/],
  ];
  for (const [slot, pattern] of slotPatterns) {
    const m = text.match(pattern);
    if (m) {
      slots.add(slot);
      timeEvidence.push(m[0]);
    }
  }
  if (timeEvidence.length) evidence.time = timeEvidence;

  let budgetMax: number | null = null;
  const budgetMatch =
    text.match(/(\d{2,4})\s*(?:元|塊|NT\$?)?\s*(?:以內|以下|內|左右)/) ??
    text.match(/預算\D{0,4}(\d{2,4})/);
  if (budgetMatch) {
    budgetMax = Number(budgetMatch[1]);
    evidence.budget = [budgetMatch[0]];
  }

  const painPoints: string[] = [];
  const painEvidence: string[] = [];
  for (const [label, pattern] of PAIN_PATTERNS) {
    const m = text.match(pattern);
    if (m) {
      painPoints.push(label);
      painEvidence.push(m[0]);
    }
  }
  if (painPoints.length) evidence.painPoints = painEvidence;

  const urgentMatch = text.match(/這週|本週|今天|明天|馬上|盡快|急|立刻|下週/);
  if (urgentMatch) evidence.urgent = [urgentMatch[0]];

  const profile: Profile = {
    persona,
    sport,
    level,
    city,
    district,
    days: [...days],
    slots: [...slots],
    budgetMax,
    urgent: Boolean(urgentMatch),
    painPoints,
  };

  const missing: ProfileField[] = [];
  if (!sport) missing.push("sport");
  if (persona === "player") {
    if (!city) missing.push("location");
    if (!days.size && !slots.size) missing.push("time");
    if (!level) missing.push("level");
    if (budgetMax === null) missing.push("budget");
  } else {
    if (!painPoints.length) missing.push("painPoints");
    if (!city) missing.push("location");
  }

  const nextField = missing[0];
  return {
    profile,
    evidence,
    missing,
    nextQuestion: nextField ? (FIELD_QUESTIONS[nextField] ?? null) : null,
  };
}
