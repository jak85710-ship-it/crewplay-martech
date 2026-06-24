import type { Lead, LeadStage } from "@/types/database";

export type StaleThresholds = Record<LeadStage, number | null>;

export const DEFAULT_STALE_THRESHOLDS: StaleThresholds = {
  initial_contact: 3,
  pain_point: 7,
  trial: 14,
  converted: null,
};

const ENV_KEYS: Record<Exclude<LeadStage, "converted">, string> = {
  initial_contact: "STALE_THRESHOLD_INITIAL_CONTACT",
  pain_point: "STALE_THRESHOLD_PAIN_POINT",
  trial: "STALE_THRESHOLD_TRIAL",
};

function parseEnvThresholds(): Partial<StaleThresholds> {
  const result: Partial<StaleThresholds> = {};

  for (const stage of Object.keys(ENV_KEYS) as Exclude<LeadStage, "converted">[]) {
    const raw = process.env[ENV_KEYS[stage]];
    if (!raw) continue;
    const value = Number.parseInt(raw, 10);
    if (Number.isFinite(value) && value > 0) {
      result[stage] = value;
    }
  }

  return result;
}

export function mergeStaleThresholds(
  stored?: Partial<StaleThresholds> | null
): StaleThresholds {
  return {
    ...DEFAULT_STALE_THRESHOLDS,
    ...parseEnvThresholds(),
    ...stored,
    converted: null,
  };
}

export function getDaysInStage(lead: Lead): number {
  const changed = new Date(lead.stage_changed_at);
  const now = new Date();
  return Math.floor(
    (now.getTime() - changed.getTime()) / (1000 * 60 * 60 * 24)
  );
}

export function getStaleThreshold(
  lead: Lead,
  thresholds: StaleThresholds
): number | null {
  return thresholds[lead.stage];
}

export function isStaleLead(
  lead: Lead,
  thresholds: StaleThresholds = DEFAULT_STALE_THRESHOLDS
): boolean {
  if (lead.stage === "converted") return false;
  const threshold = getStaleThreshold(lead, thresholds);
  if (threshold === null) return false;
  return getDaysInStage(lead) >= threshold;
}

export function getStaleLeads(
  leads: Lead[],
  thresholds: StaleThresholds = DEFAULT_STALE_THRESHOLDS
): (Lead & { daysInStage: number })[] {
  return leads
    .filter((lead) => isStaleLead(lead, thresholds))
    .map((lead) => ({ ...lead, daysInStage: getDaysInStage(lead) }))
    .sort((a, b) => b.daysInStage - a.daysInStage);
}

export function validateStaleThresholdInput(
  stage: Exclude<LeadStage, "converted">,
  value: number
): string | null {
  if (!Number.isFinite(value) || value < 1) {
    return "請輸入 1 以上的整數天數";
  }
  if (value > 365) {
    return "天數不可超過 365";
  }
  return null;
}
