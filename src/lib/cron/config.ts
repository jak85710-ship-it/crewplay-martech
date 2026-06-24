/** Vercel Cron: every Monday 09:00 Asia/Taipei (01:00 UTC) */
export const WEEKLY_REPORT_CRON_SCHEDULE = "0 1 * * 1";

export const WEEKLY_REPORT_CRON_PATH = "/api/cron/weekly-report";

export const WEEKLY_REPORT_CRON_LABEL = "每週一 09:00（台灣時間）";

export function verifyCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;

  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}
