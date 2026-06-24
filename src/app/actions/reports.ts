"use server";

import { revalidatePath } from "next/cache";
import type { WeeklyReportInput } from "@/lib/reports/weekly-summary";
import { pushWeeklyReportToLineNotify } from "@/lib/reports/push-weekly-report";

export async function pushWeeklyReportToLine(data: WeeklyReportInput) {
  const result = await pushWeeklyReportToLineNotify({
    data,
    source: "manual",
  });

  if (result.ok) {
    revalidatePath("/");
  }

  return result;
}
