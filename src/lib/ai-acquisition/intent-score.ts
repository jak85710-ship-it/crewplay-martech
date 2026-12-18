import type { ExtractionResult, IntentScore } from "./types";

export function scoreIntent(
  extraction: ExtractionResult,
  contact?: string
): IntentScore {
  const { profile } = extraction;
  const reasons: string[] = [];
  let score = 0;

  const add = (points: number, reason: string) => {
    score += points;
    reasons.push(`+${points} ${reason}`);
  };

  if (profile.persona === "venue") add(20, "場館經營者（B2B 高價值）");
  else if (profile.persona === "organizer") add(15, "團主（可帶動多位球友）");
  else add(5, "一般球友");

  if (profile.sport) add(profile.persona === "player" ? 15 : 8, `明確運動項目：${profile.sport}`);
  if (profile.city) add(profile.persona === "player" ? 12 : 6, `提供地區：${profile.district ?? profile.city}`);

  if (profile.persona === "player") {
    if (profile.days.length || profile.slots.length) add(10, "提供可打球時段");
    if (profile.level) add(8, "提供程度");
    if (profile.budgetMax !== null) add(8, `提供預算：${profile.budgetMax} 元以內`);
  } else if (profile.painPoints.length) {
    add(Math.min(36, profile.painPoints.length * 12), `說出痛點：${profile.painPoints.join("、")}`);
  }

  if (profile.urgent) add(15, "有時間急迫性");
  if (contact?.trim()) add(10, "留下聯絡方式");

  score = Math.min(100, score);
  const label = score >= 70 ? "hot" : score >= 40 ? "warm" : "cold";
  const suggestedAction =
    label === "hot"
      ? "立即發送推薦，並由真人於 24 小時內接手"
      : label === "warm"
        ? "進入自動跟進序列，72 小時未回覆再提醒業務"
        : "加入培養序列，先補問缺少的偏好資訊";

  return { score, label, reasons, suggestedAction };
}
