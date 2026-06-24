"use client";

import { useMemo, useState, useTransition } from "react";
import { generateWeeklyReport } from "@/lib/reports/weekly-summary";
import type { WeeklyReportInput } from "@/lib/reports/weekly-summary";
import type { StaleThresholds } from "@/lib/crm/stale-config";
import {
  formatPushTimestamp,
  pushSourceLabel,
  type WeeklyReportPushStatus,
} from "@/lib/reports/push-log";
import { pushWeeklyReportToLine } from "@/app/actions/reports";
import { WEEKLY_REPORT_CRON_LABEL } from "@/lib/cron/config";
import { Button } from "@/components/ui/Button";
import { ClipboardCopy, Check, Send, Clock, AlertCircle } from "lucide-react";

interface WeeklyReportPanelProps {
  data: WeeklyReportInput;
  staleThresholds: StaleThresholds;
  pushStatus: WeeklyReportPushStatus;
  lineNotifyEnabled?: boolean;
}

export function WeeklyReportPanel({
  data,
  staleThresholds,
  pushStatus: initialPushStatus,
  lineNotifyEnabled = false,
}: WeeklyReportPanelProps) {
  const [copied, setCopied] = useState(false);
  const [pushStatus, setPushStatus] = useState(initialPushStatus);
  const [lineStatus, setLineStatus] = useState<"idle" | "ok" | "error">("idle");
  const [lineError, setLineError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const report = useMemo(
    () => generateWeeklyReport(data, staleThresholds),
    [data, staleThresholds]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLinePush = () => {
    setLineStatus("idle");
    setLineError(null);
    startTransition(async () => {
      const result = await pushWeeklyReportToLine(data);
      if (!result.ok) {
        setLineStatus("error");
        setLineError(result.error);
        setPushStatus((prev) => ({
          ...prev,
          lastFailureAt: new Date().toISOString(),
          lastFailureError: result.error,
          lastFailureSource: "manual",
        }));
        return;
      }
      setLineStatus("ok");
      setPushStatus((prev) => ({
        ...prev,
        lastSuccessAt: result.pushedAt,
        lastSuccessSource: result.source,
      }));
      setTimeout(() => setLineStatus("idle"), 3000);
    });
  };

  return (
    <div className="rounded-xl border border-card-border bg-card p-5 shadow-sm">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-brand-900">每週營運摘要</h2>
          <p className="text-xs text-muted">
            一鍵複製週報，或推送至 LINE Notify
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-green-600" />
                已複製
              </>
            ) : (
              <>
                <ClipboardCopy className="h-4 w-4" />
                複製週報
              </>
            )}
          </Button>
          {lineNotifyEnabled && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleLinePush}
              disabled={pending}
            >
              <Send className="h-4 w-4" />
              {pending
                ? "推送中..."
                : lineStatus === "ok"
                  ? "已推送 LINE"
                  : "推送 LINE"}
            </Button>
          )}
        </div>
      </div>

      {(pushStatus.lastSuccessAt || pushStatus.lastFailureAt) && (
        <div className="mb-3 space-y-2">
          {pushStatus.lastSuccessAt && pushStatus.lastSuccessSource && (
            <p className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-800">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              上次成功推送：
              {formatPushTimestamp(pushStatus.lastSuccessAt)}（
              {pushSourceLabel(pushStatus.lastSuccessSource)}）
            </p>
          )}
          {pushStatus.lastFailureAt &&
            pushStatus.lastFailureError &&
            (!pushStatus.lastSuccessAt ||
              pushStatus.lastFailureAt > pushStatus.lastSuccessAt) && (
              <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  上次推送失敗（
                  {pushStatus.lastFailureSource
                    ? pushSourceLabel(pushStatus.lastFailureSource)
                    : "未知"}
                  · {formatPushTimestamp(pushStatus.lastFailureAt)}）：
                  {pushStatus.lastFailureError}
                </span>
              </p>
            )}
        </div>
      )}

      {lineStatus === "error" && lineError && (
        <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
          {lineError}
        </p>
      )}

      {lineNotifyEnabled && (
        <p className="mb-3 rounded-lg border border-brand-100 bg-brand-50 px-3 py-2 text-xs text-brand-800">
          已啟用 LINE 推送 · Netlify 部署後，{WEEKLY_REPORT_CRON_LABEL}{" "}
          自動推送週報（Scheduled Function）。
        </p>
      )}

      {!lineNotifyEnabled && (
        <p className="mb-3 text-xs text-muted">
          設定{" "}
          <code className="rounded bg-brand-50 px-1 py-0.5">LINE_NOTIFY_TOKEN</code>{" "}
          後可一鍵推送週報至 LINE 群組。
        </p>
      )}

      <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-card-border bg-brand-50/50 p-4 text-xs leading-relaxed text-foreground/90">
        {report}
      </pre>
    </div>
  );
}
