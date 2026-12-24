import { LEVEL_LABEL, SLOT_LABEL } from "./labels";
import { MOCK_CRM_FEATURES, MOCK_SESSIONS, type MockSession } from "./mock-data";
import type { Level, Profile, Recommendation } from "./types";

const LEVEL_ORDER: Level[] = ["beginner", "intermediate", "advanced"];

export interface SessionPrefs {
  sport: Profile["sport"];
  level: Profile["level"];
  city: Profile["city"];
  district: Profile["district"];
  days: Profile["days"];
  slots: Profile["slots"];
  budgetMax: Profile["budgetMax"];
}

export function scoreSession(
  session: MockSession,
  prefs: SessionPrefs
): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  if (prefs.sport) {
    if (session.sport !== prefs.sport) return { score: 0, reasons: [] };
    score += 35;
    reasons.push(`符合你想打的${session.sport}`);
  }

  if (prefs.district && session.district === prefs.district) {
    score += 25;
    reasons.push(`就在${session.district}，通勤最近`);
  } else if (prefs.city && session.city === prefs.city) {
    score += 15;
    reasons.push(`同在${session.city}`);
  }

  const dayHit = prefs.days.includes(session.day);
  const slotHit = prefs.slots.includes(session.slot);
  if (dayHit) {
    score += 8;
    reasons.push(`${session.day}正好是你方便的日子`);
  }
  if (slotHit) {
    score += 7;
    reasons.push(`${SLOT_LABEL[session.slot]}時段符合你的偏好`);
  }

  if (prefs.level) {
    const gap = Math.abs(
      LEVEL_ORDER.indexOf(prefs.level) - LEVEL_ORDER.indexOf(session.level)
    );
    if (gap === 0) {
      score += 15;
      reasons.push(`${LEVEL_LABEL[session.level]}程度與你相符`);
    } else if (gap === 1) {
      score += 6;
      reasons.push(`程度接近（${LEVEL_LABEL[session.level]}）`);
    }
  }

  if (prefs.budgetMax !== null) {
    if (session.price <= prefs.budgetMax) {
      score += 10;
      reasons.push(`每次 ${session.price} 元，在預算內`);
    } else {
      score -= 8;
    }
  }

  if (session.spotsLeft <= 3) {
    score += 3;
    reasons.push(`僅剩 ${session.spotsLeft} 個名額`);
  }

  return { score: Math.max(0, score), reasons };
}

export function recommendSessions(
  prefs: SessionPrefs,
  limit = 3
): Recommendation[] {
  return MOCK_SESSIONS.map((session) => ({ session, ...scoreSession(session, prefs) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ session, score, reasons }) => ({
      kind: "session" as const,
      id: session.id,
      title: session.venue,
      subtitle: `${session.day} ${session.timeLabel} · ${session.district} · ${LEVEL_LABEL[session.level]} · ${session.price} 元 · 主揪 ${session.host}`,
      score: Math.min(100, score),
      reasons,
      spotsLeft: session.spotsLeft,
    }));
}

export function recommendFeatures(profile: Profile, limit = 3): Recommendation[] {
  const matched = MOCK_CRM_FEATURES.filter((f) =>
    profile.painPoints.includes(f.pain)
  );
  const picks = matched.length
    ? matched
    : MOCK_CRM_FEATURES.filter((f) =>
        ["f-billing", "f-schedule", "f-fill"].includes(f.id)
      );

  return picks.slice(0, limit).map((f, index) => ({
    kind: "feature" as const,
    id: f.id,
    title: f.title,
    subtitle: f.desc,
    score: matched.length ? 95 - index * 5 : 60 - index * 5,
    reasons: matched.length
      ? [`對應你提到的痛點：${f.pain}`]
      : ["常見經營痛點的預設建議，待確認實際需求"],
  }));
}

export function recommend(profile: Profile): Recommendation[] {
  return profile.persona === "player"
    ? recommendSessions(profile)
    : recommendFeatures(profile);
}
