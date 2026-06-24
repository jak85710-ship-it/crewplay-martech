"use server";

import { revalidatePath } from "next/cache";
import {
  validateStaleThresholdInput,
  type StaleThresholds,
} from "@/lib/crm/stale-config";
import { saveStaleThresholds } from "@/lib/data/settings";
import { LEAD_STAGES, type LeadStage } from "@/types/database";

type StaleStage = Exclude<LeadStage, "converted">;

export async function updateStaleThresholds(formData: FormData) {
  const fields: StaleStage[] = ["initial_contact", "pain_point", "trial"];
  const updates: Partial<StaleThresholds> = {};

  for (const stage of fields) {
    const raw = formData.get(stage);
    const value = Number.parseInt(String(raw ?? ""), 10);
    const error = validateStaleThresholdInput(stage, value);
    const label =
      LEAD_STAGES.find((s) => s.value === stage)?.label ?? stage;
    if (error) {
      return { error: `${label}：${error}` };
    }
    updates[stage] = value;
  }

  await saveStaleThresholds(updates);
  revalidatePath("/");
  revalidatePath("/crm");

  return { success: true as const };
}
