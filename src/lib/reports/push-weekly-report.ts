import {
  getStaleThresholds,
  recordWeeklyReportPushFailure,
  recordWeeklyReportPushSuccess,
} from "@/lib/data/settings";
import { sendLineNotifyMessage } from "@/lib/line/notify";
import { generateWeeklyReport } from "@/lib/reports/weekly-summary";
import type { WeeklyReportInput } from "@/lib/reports/weekly-summary";
import { getWeeklyReportInput } from "@/lib/reports/weekly-report-data";
import type { WeeklyReportPushSource } from "@/lib/reports/push-log";

export async function pushWeeklyReportToLineNotify(
  options: {
    data?: WeeklyReportInput;
    source?: WeeklyReportPushSource;
  } = {}
): Promise<
  | { ok: true; pushedAt: string; source: WeeklyReportPushSource }
  | { ok: false; error: string }
> {
  const source = options.source ?? "manual";

  if (!process.env.LINE_NOTIFY_TOKEN?.trim()) {
    const error = "未設定 LINE_NOTIFY_TOKEN";
    await recordWeeklyReportPushFailure(source, error);
    return { ok: false, error };
  }

  const [reportData, thresholds] = await Promise.all([
    options.data ?? getWeeklyReportInput(),
    getStaleThresholds(),
  ]);

  const report = generateWeeklyReport(reportData, thresholds);
  const result = await sendLineNotifyMessage(report);

  if (!result.ok) {
    await recordWeeklyReportPushFailure(source, result.error);
    return { ok: false, error: result.error };
  }

  const pushedAt = new Date().toISOString();
  await recordWeeklyReportPushSuccess(source);

  return { ok: true, pushedAt, source };
}
