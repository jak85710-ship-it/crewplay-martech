import { extractProfile } from "@/lib/ai-acquisition/extract-profile";
import { scoreIntent } from "@/lib/ai-acquisition/intent-score";
import { LEVEL_LABEL, SLOT_LABEL } from "@/lib/ai-acquisition/labels";
import { recommendFeatures, recommendSessions } from "@/lib/ai-acquisition/recommend";
import type { Profile, Recommendation } from "@/lib/ai-acquisition/types";

const SITE_URL =
  process.env.NEXT_PUBLIC_CREWPLAY_SITE_URL ?? "https://www.crewplay.tw";

export interface AssistantDefaults {
  sport?: Profile["sport"];
  city?: string | null;
  district?: string | null;
  level?: Profile["level"];
  budgetMax?: number | null;
}

export interface AssistantReply {
  reply: string;
  profile: Profile;
  recommendations: Recommendation[];
  nextQuestion: string | null;
  quickReplies: string[];
  intentScore: number;
  webUrl: string | null;
}

function describe(profile: Profile): string {
  const place = profile.district ?? profile.city ?? "";
  const days = profile.days.join("、");
  const slots = profile.slots.map((s) => SLOT_LABEL[s]).join("、");
  const level = profile.level ? LEVEL_LABEL[profile.level] : "";
  const budget = profile.budgetMax !== null ? `，${profile.budgetMax} 元以內` : "";
  return `${place}${days}${slots}${level}${profile.sport ?? ""}${budget}`;
}

export function runAssistant(
  history: string[],
  text: string,
  defaults: AssistantDefaults = {}
): AssistantReply {
  const extraction = extractProfile([...history, text].join("，"));
  const p = extraction.profile;
  const profile: Profile = {
    ...p,
    sport: p.sport ?? defaults.sport ?? null,
    city: p.city ?? defaults.city ?? null,
    district: p.district ?? (p.city ? null : (defaults.district ?? null)),
    level: p.level ?? defaults.level ?? null,
    budgetMax: p.budgetMax ?? defaults.budgetMax ?? null,
  };
  const intent = scoreIntent({ ...extraction, profile });
  const base = { profile, intentScore: intent.score };

  if (profile.persona !== "player") {
    const recommendations = recommendFeatures(profile);
    return {
      ...base,
      reply: `了解，你是${profile.persona === "venue" ? "場館經營者" : "團主"}。管理球局、收費與場館需要使用網頁版後台，我先幫你整理適合的功能：`,
      recommendations,
      nextQuestion: null,
      quickReplies: [],
      webUrl: `${SITE_URL}/demo`,
    };
  }

  if (!profile.sport) {
    return {
      ...base,
      reply: "想打哪一種運動呢？告訴我之後，我就能幫你配對球局。",
      recommendations: [],
      nextQuestion: "你想打哪一種運動？",
      quickReplies: ["羽球", "桌球", "籃球", "匹克球"],
      webUrl: null,
    };
  }

  const recommendations = recommendSessions(profile);
  if (!recommendations.length) {
    return {
      ...base,
      reply: `目前沒有完全符合「${describe(profile)}」的球局。換個地區或時段試試，我可以再幫你找。`,
      recommendations: [],
      nextQuestion: null,
      quickReplies: ["週六下午", "放寬地區", "不限預算"],
      webUrl: null,
    };
  }

  const missing = !profile.days.length && !profile.slots.length
    ? "你通常哪天、什麼時段方便？"
    : !profile.level
      ? "你的程度是初階、中階還是進階？"
      : profile.budgetMax === null
        ? "每次預算大概多少？"
        : null;

  return {
    ...base,
    reply: `依「${describe(profile)}」幫你挑了 ${recommendations.length} 個球局。${missing ? `想挑得更準的話：${missing}` : "點卡片可以查看詳情並直接報名。"}`,
    recommendations,
    nextQuestion: missing,
    quickReplies: missing?.includes("哪天") ? ["週三晚上", "週六下午", "平日晚上"] : missing?.includes("程度") ? ["新手", "中階", "進階"] : missing ? ["150 元以內", "200 元以內"] : [],
    webUrl: null,
  };
}
