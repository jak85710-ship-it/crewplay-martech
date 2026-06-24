import { revalidatePath } from "next/cache";
import { verifyCronSecret } from "@/lib/cron/config";
import { pushWeeklyReportToLineNotify } from "@/lib/reports/push-weekly-report";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!verifyCronSecret(request)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const result = await pushWeeklyReportToLineNotify({ source: "cron" });

  if (!result.ok) {
    return Response.json({ ok: false, error: result.error }, { status: 500 });
  }

  revalidatePath("/");

  return Response.json({
    ok: true,
    pushedAt: result.pushedAt,
    source: result.source,
  });
}
