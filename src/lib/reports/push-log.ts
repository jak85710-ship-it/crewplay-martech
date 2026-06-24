export type WeeklyReportPushSource = "manual" | "cron";

export interface WeeklyReportPushLog {
  last_success_at?: string;
  last_success_source?: WeeklyReportPushSource;
  last_failure_at?: string;
  last_failure_error?: string;
  last_failure_source?: WeeklyReportPushSource;
}

export interface WeeklyReportPushStatus {
  lastSuccessAt: string | null;
  lastSuccessSource: WeeklyReportPushSource | null;
  lastFailureAt: string | null;
  lastFailureError: string | null;
  lastFailureSource: WeeklyReportPushSource | null;
}

export function formatPushTimestamp(iso: string): string {
  return new Date(iso).toLocaleString("zh-TW", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function pushSourceLabel(source: WeeklyReportPushSource): string {
  return source === "cron" ? "定時任務" : "手動推送";
}

export function toPushStatus(log?: WeeklyReportPushLog): WeeklyReportPushStatus {
  return {
    lastSuccessAt: log?.last_success_at ?? null,
    lastSuccessSource: log?.last_success_source ?? null,
    lastFailureAt: log?.last_failure_at ?? null,
    lastFailureError: log?.last_failure_error ?? null,
    lastFailureSource: log?.last_failure_source ?? null,
  };
}
