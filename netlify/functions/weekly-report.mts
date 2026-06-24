import type { Config } from "@netlify/functions";
import { pushWeeklyReportToLineNotify } from "../../src/lib/reports/push-weekly-report";

/** Netlify Scheduled Function — 每週自動推送 LINE 週報 */
export default async function handler() {
  const result = await pushWeeklyReportToLineNotify({ source: "cron" });

  return new Response(JSON.stringify(result), {
    status: result.ok ? 200 : 500,
    headers: { "Content-Type": "application/json" },
  });
}

export const config: Config = {
  schedule: "0 1 * * 1",
};
