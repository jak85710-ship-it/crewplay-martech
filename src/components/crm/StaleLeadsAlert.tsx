import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { getStaleLeads, type StaleThresholds } from "@/lib/crm/stale-config";
import { LEAD_STAGES, type Lead } from "@/types/database";
import { AlertTriangle } from "lucide-react";

interface StaleLeadsAlertProps {
  leads: Lead[];
  thresholds: StaleThresholds;
  compact?: boolean;
}

export function StaleLeadsAlert({
  leads,
  thresholds,
  compact = false,
}: StaleLeadsAlertProps) {
  const stale = getStaleLeads(leads, thresholds);

  if (stale.length === 0) return null;

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          <h2 className="text-sm font-semibold text-amber-800">
            需追蹤名單（{stale.length} 筆停留過久）
          </h2>
        </div>
        {!compact && (
          <Link
            href="/crm"
            className="text-xs text-brand-500 hover:underline"
          >
            前往 CRM →
          </Link>
        )}
      </div>

      {!compact && (
        <p className="mb-3 text-xs text-muted">
          提醒門檻：初步接觸 {thresholds.initial_contact} 天 · 痛點溝通{" "}
          {thresholds.pain_point} 天 · 開通試用 {thresholds.trial} 天
        </p>
      )}

      <div className="space-y-2">
        {(compact ? stale.slice(0, 5) : stale).map((lead) => {
          const stageLabel =
            LEAD_STAGES.find((s) => s.value === lead.stage)?.label ??
            lead.stage;
          return (
            <div
              key={lead.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-white px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{lead.name}</p>
                <p className="text-xs text-muted">
                  {stageLabel}
                  {lead.contact && ` · ${lead.contact}`}
                </p>
              </div>
              <Badge color="#FF9800">停留 {lead.daysInStage} 天</Badge>
            </div>
          );
        })}
        {compact && stale.length > 5 && (
          <Link
            href="/crm"
            className="block text-center text-xs text-brand-500 hover:underline"
          >
            查看全部 {stale.length} 筆 →
          </Link>
        )}
      </div>
    </div>
  );
}
