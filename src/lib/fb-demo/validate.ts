import type { Persona, Sport } from "@/lib/ai-acquisition/types";
import type { CampaignInput } from "./types";

export const PERSONAS: Persona[] = ["player", "organizer", "venue"];
export const SPORTS: Sport[] = ["羽球", "桌球", "籃球", "匹克球"];

export function parseCampaignInput(body: unknown): CampaignInput | string {
  const b = (body ?? {}) as Record<string, unknown>;
  if (!PERSONAS.includes(b.persona as Persona)) return "persona 無效";
  if (!SPORTS.includes(b.sport as Sport)) return "sport 無效";
  if (typeof b.city !== "string" || !b.city.trim() || b.city.length > 20) {
    return "city 無效";
  }
  const dailyBudget = Number(b.dailyBudget);
  const durationDays = Number(b.durationDays);
  if (!Number.isFinite(dailyBudget) || dailyBudget < 100 || dailyBudget > 50000) {
    return "dailyBudget 需介於 100 到 50000";
  }
  if (!Number.isInteger(durationDays) || durationDays < 1 || durationDays > 30) {
    return "durationDays 需介於 1 到 30";
  }
  return {
    persona: b.persona as Persona,
    sport: b.sport as Sport,
    city: b.city.trim(),
    dailyBudget,
    durationDays,
  };
}
