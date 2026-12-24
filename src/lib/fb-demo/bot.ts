import { extractProfile } from "@/lib/ai-acquisition/extract-profile";
import { scoreIntent } from "@/lib/ai-acquisition/intent-score";
import { LEVEL_LABEL, SLOT_LABEL } from "@/lib/ai-acquisition/labels";
import { recommendFeatures, recommendSessions } from "@/lib/ai-acquisition/recommend";
import type { Persona, Profile, Recommendation } from "@/lib/ai-acquisition/types";
import { qualify, type ConversationSignals } from "./qualify";
import type {
  AskedField,
  BotContext,
  BotTurn,
  ChatMessage,
} from "./types";

const SITE_URL =
  process.env.NEXT_PUBLIC_CREWPLAY_SITE_URL ?? "https://www.crewplay.tw";

const OPT_OUT = /不要再|不用再|停止|取消訂閱|別再|不要傳|不要推/;
const AFFIRM = /^(好|可以|要|行|沒問題|ok|願意)|好啊|好的|可以啊|要的|幫我(保位|安排|報名)|報名|保位/i;
const DECLINE = /再想想|考慮|不太方便|太貴|不用了|不需要/;
const EXPLICIT_PERSONA = /場館|館長|場地|團主|主揪|開團|球團/;

const QUESTIONS: Record<AskedField, { text: string; quickReplies: string[] }> = {
  time: { text: "你通常哪一天、什麼時段方便打球？", quickReplies: ["週三晚上", "週六下午", "平日晚上"] },
  level: { text: "你覺得自己的程度是初階、中階還是進階？", quickReplies: ["新手", "中階", "進階"] },
  budget: { text: "每次打球的預算大概多少？", quickReplies: ["150 元以內", "200 元以內", "不限"] },
  pain: { text: "目前經營上最困擾你的是哪一件事？（對帳、空檔、缺人、放鴿子、排程）", quickReplies: ["缺人", "對帳", "空檔", "放鴿子"] },
};

function trackedUrl(path: string, ctx: BotContext): string {
  const params = new URLSearchParams({
    utm_source: "facebook",
    utm_medium: "messenger",
    utm_campaign: "ai_acquisition_mvp",
    utm_content: ctx.postId,
  });
  return `${SITE_URL}${path}?${params.toString()}`;
}

function mergeProfile(text: string, ctx: BotContext) {
  const extraction = extractProfile(text);
  const explicit = Boolean(extraction.evidence.persona) || EXPLICIT_PERSONA.test(text);
  const persona: Persona = explicit ? extraction.profile.persona : ctx.persona;
  const profile: Profile = {
    ...extraction.profile,
    persona,
    sport: extraction.profile.sport ?? ctx.sport,
    city: extraction.profile.city ?? ctx.city,
  };
  return { extraction: { ...extraction, profile }, profile };
}

function describeProfile(profile: Profile): string {
  const place = profile.district ?? profile.city ?? "";
  const days = profile.days.join("、");
  const slots = profile.slots.map((s) => SLOT_LABEL[s]).join("、");
  const level = profile.level ? LEVEL_LABEL[profile.level] : "";
  const budget = profile.budgetMax !== null ? `，${profile.budgetMax} 元以內` : "";
  return `${place}${days}${slots}的${level}${profile.sport ?? ""}${budget}`;
}

function nextMissing(profile: Profile, asked: Set<AskedField>): AskedField | null {
  const missing: AskedField[] = [];
  if (profile.persona === "player") {
    if (!profile.days.length && !profile.slots.length) missing.push("time");
    if (!profile.level) missing.push("level");
    if (profile.budgetMax === null) missing.push("budget");
  } else if (!profile.painPoints.length) {
    missing.push("pain");
  }
  return missing.find((field) => !asked.has(field)) ?? null;
}

function formatSessions(recs: Recommendation[]): string {
  return recs
    .map((r, i) => `${i + 1}. ${r.title}｜${r.subtitle.split(" · ").slice(0, 4).join("，")}`)
    .join("\n");
}

export function runBot(messages: ChatMessage[], ctx: BotContext): BotTurn {
  const leadTexts = messages.filter((m) => m.role === "lead").map((m) => m.text);
  const lastLead = leadTexts[leadTexts.length - 1] ?? "";
  const botMessages = messages.filter((m) => m.role === "bot");
  const prevStage = botMessages[botMessages.length - 1]?.stage;
  const asked = new Set(
    botMessages.map((m) => m.asked).filter((x): x is AskedField => Boolean(x))
  );

  const { extraction, profile } = mergeProfile(leadTexts.join("，"), ctx);
  const intent = scoreIntent(extraction);

  const optedOut = leadTexts.some((t) => OPT_OUT.test(t));
  const reachedClosing = botMessages.some((m) => m.stage === "closing");
  const declinedNow = prevStage === "recommending" && DECLINE.test(lastLead);
  const declined = declinedNow || botMessages.some((m) => m.stage === "waitlist");
  const affirmNow = prevStage === "recommending" && AFFIRM.test(lastLead) && !declinedNow;

  const greeting =
    botMessages.length === 0
      ? `嗨 ${ctx.leadName}，謝謝你在貼文留言！我是 CrewPlay 的 AI 助理。`
      : "";
  const join = (...parts: string[]) => parts.filter(Boolean).join("\n");

  let recommendations: Recommendation[] = [];
  let reply: ChatMessage;
  let closingNow = reachedClosing;

  if (optedOut) {
    reply = {
      role: "bot",
      stage: "closed",
      text: "好的，已為你停止通知，之後不會再主動傳訊息給你。若想重新開始，隨時留言即可。",
    };
  } else if (reachedClosing) {
    reply = {
      role: "bot",
      stage: "closing",
      text: "已經幫你處理好了，有任何問題隨時回覆我，也會有專人協助。",
    };
  } else if (affirmNow) {
    closingNow = true;
    reply =
      profile.persona === "player"
        ? {
            role: "bot",
            stage: "closing",
            text: join(greeting, "太好了！點下方連結就能完成報名並開通試用，名額先幫你保留。"),
            cta: { label: "前往報名並開通試用", url: trackedUrl("/join", ctx) },
          }
        : {
            role: "bot",
            stage: "closing",
            text: join(greeting, "好的！已通知專人於 24 小時內聯絡你，也可以先看看示範與 ROI 試算。"),
            cta: { label: "查看 Demo 與 ROI 試算", url: trackedUrl("/demo", ctx) },
          };
  } else if (declinedNow) {
    reply = {
      role: "bot",
      stage: "waitlist",
      text: "沒問題！先幫你登記候補，之後有更符合條件的球局再通知你。想調整條件隨時告訴我。",
    };
  } else {
    const field = nextMissing(profile, asked);
    if (field) {
      const q = QUESTIONS[field];
      reply = {
        role: "bot",
        stage: "qualifying",
        asked: field,
        text: join(greeting, botMessages.length ? "" : `想找${ctx.city}的${ctx.sport}對吧？`, q.text),
        quickReplies: q.quickReplies,
      };
    } else if (profile.persona === "player") {
      recommendations = recommendSessions(profile);
      reply = recommendations.length
        ? {
            role: "bot",
            stage: "recommending",
            text: join(
              greeting,
              `依你的條件（${describeProfile(profile)}），幫你挑了 ${recommendations.length} 個球局：`,
              formatSessions(recommendations),
              "要不要幫你保位？"
            ),
            quickReplies: ["好，幫我保位", "再想想"],
          }
        : {
            role: "bot",
            stage: "waitlist",
            text: join(greeting, `目前還沒有完全符合「${describeProfile(profile)}」的球局，先幫你登記候補，有新球局馬上通知你。`),
          };
    } else {
      recommendations = recommendFeatures(profile);
      reply = {
        role: "bot",
        stage: "recommending",
        text: join(
          greeting,
          `聽起來你的重點是：${profile.painPoints.join("、") || "球局經營效率"}。CrewPlay 可以用這些功能協助：`,
          recommendations.map((r, i) => `${i + 1}. ${r.title}：${r.subtitle}`).join("\n"),
          "要不要安排 15 分鐘 Demo？"
        ),
        quickReplies: ["好，想看 Demo", "再想想"],
      };
    }
  }

  const signals: ConversationSignals = {
    optedOut,
    reachedClosing: closingNow,
    declined,
  };
  if (!recommendations.length && profile.persona !== "player") {
    recommendations = recommendFeatures(profile);
  }

  return {
    reply,
    profile,
    extraction,
    recommendations,
    qualification: qualify(profile, intent, recommendations, signals),
  };
}

export function commentReplyText(commentText: string): string {
  return OPT_OUT.test(commentText)
    ? "已收到，不會再主動聯絡你，謝謝！"
    : "謝謝你的留言！我已經私訊你囉，請到 Messenger 查看。";
}
