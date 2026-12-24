import { MOCK_SESSIONS } from "@/lib/ai-acquisition/mock-data";
import { recommendSessions } from "@/lib/ai-acquisition/recommend";
import type { IntentScore, Profile, Recommendation } from "@/lib/ai-acquisition/types";
import type { Criterion, CriterionStatus, Qualification, Verdict } from "./types";

export interface ConversationSignals {
  optedOut: boolean;
  reachedClosing: boolean;
  declined: boolean;
}

const VERDICT_LABEL: Record<Verdict, string> = {
  in_progress: "對話進行中",
  sales_ready: "合格：可轉真人／開通試用",
  nurture: "培養名單：持續自動跟進",
  disqualified: "不合格：停止觸達",
};

const NEXT_ACTION: Record<Verdict, string> = {
  in_progress: "AI 繼續補問缺漏條件，尚不需要真人介入",
  sales_ready: "加入 CRM「開通試用」階段，業務 24 小時內跟進",
  nurture: "加入培養序列，條件符合的新球局出現時再通知",
  disqualified: "標記為不再聯絡，不再發送任何訊息",
};

const c = (
  id: string,
  label: string,
  status: CriterionStatus,
  detail: string
): Criterion => ({ id, label, status, detail });

function playerCriteria(
  profile: Profile,
  signals: ConversationSignals
): Criterion[] {
  const sameCity = MOCK_SESSIONS.filter(
    (s) => s.sport === profile.sport && s.city === profile.city
  );
  const served =
    recommendSessions(
      { sport: profile.sport, level: null, city: profile.city, district: null, days: [], slots: [], budgetMax: null },
      1
    ).length > 0;
  const minPrice = sameCity.length ? Math.min(...sameCity.map((s) => s.price)) : null;

  let budget: Criterion;
  if (profile.budgetMax === null) {
    budget = c("budget", "預算相容", "unknown", "尚未提供預算");
  } else if (minPrice !== null && profile.budgetMax >= minPrice) {
    budget = c("budget", "預算相容", "pass", `預算 ${profile.budgetMax} 元，最低球局 ${minPrice} 元`);
  } else {
    budget = c("budget", "預算相容", "fail", `預算 ${profile.budgetMax} 元低於可選球局`);
  }

  return [
    c("need", "需求明確", profile.sport ? "pass" : "unknown", profile.sport ? `想打${profile.sport}` : "未確認運動"),
    c("region", "地區可服務", served ? "pass" : "fail", served ? `${profile.city}有${profile.sport}球局` : `${profile.city}目前沒有${profile.sport}球局`),
    c("time", "時段明確", profile.days.length || profile.slots.length ? "pass" : "unknown", profile.days.length || profile.slots.length ? "已提供可打球時段" : "尚未提供時段"),
    budget,
    c(
      "intent",
      "參與意願",
      signals.reachedClosing ? "pass" : signals.declined ? "fail" : "unknown",
      signals.reachedClosing ? "已同意保位" : signals.declined ? "表示再考慮" : "尚未表態"
    ),
  ];
}

function b2bCriteria(
  profile: Profile,
  recommendations: Recommendation[],
  signals: ConversationSignals
): Criterion[] {
  const matched = recommendations.some((r) => r.score >= 90);
  return [
    c("pain", "痛點明確", profile.painPoints.length ? "pass" : "unknown", profile.painPoints.length ? profile.painPoints.join("、") : "尚未說出痛點"),
    c("role", "決策角色", "pass", profile.persona === "venue" ? "場館經營者" : "團主"),
    c("timing", "時機急迫", profile.urgent ? "pass" : "unknown", profile.urgent ? "有近期需求" : "未表明時程"),
    c("fit", "方案匹配", matched ? "pass" : "unknown", matched ? "有功能對應其痛點" : "尚無明確對應"),
    c(
      "intent",
      "合作意願",
      signals.reachedClosing ? "pass" : signals.declined ? "fail" : "unknown",
      signals.reachedClosing ? "同意看 Demo／安排聯絡" : signals.declined ? "暫無意願" : "尚未表態"
    ),
  ];
}

export function qualify(
  profile: Profile,
  intent: IntentScore,
  recommendations: Recommendation[],
  signals: ConversationSignals
): Qualification {
  const criteria =
    profile.persona === "player"
      ? playerCriteria(profile, signals)
      : b2bCriteria(profile, recommendations, signals);

  const passes = criteria.filter((x) => x.status === "pass").length;
  const regionFail = criteria.some((x) => x.id === "region" && x.status === "fail");
  const budgetFail = criteria.some((x) => x.id === "budget" && x.status === "fail");

  let verdict: Verdict = "in_progress";
  if (signals.optedOut) verdict = "disqualified";
  else if (signals.reachedClosing) verdict = passes >= 3 && !regionFail ? "sales_ready" : "nurture";
  else if (signals.declined || regionFail || budgetFail) verdict = "nurture";

  return {
    verdict,
    verdictLabel: VERDICT_LABEL[verdict],
    criteria,
    intent,
    nextAction: NEXT_ACTION[verdict],
  };
}
