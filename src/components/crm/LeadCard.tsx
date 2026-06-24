import { Badge } from "@/components/ui/Badge";
import { formatRelativeDate } from "@/lib/utils";
import {
  getDaysInStage,
  isStaleLead,
  getStaleThreshold,
  type StaleThresholds,
} from "@/lib/crm/stale-config";
import { LEAD_SOURCES } from "@/types/database";
import type { Lead } from "@/types/database";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface LeadCardProps {
  lead: Lead;
  thresholds: StaleThresholds;
  onClick?: () => void;
}

export function LeadCard({ lead, thresholds, onClick }: LeadCardProps) {
  const sourceLabel =
    LEAD_SOURCES.find((s) => s.value === lead.source)?.label ?? lead.source;

  const stale = isStaleLead(lead, thresholds);
  const daysInStage = getDaysInStage(lead);
  const threshold = getStaleThreshold(lead, thresholds);

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-lg border bg-background p-3 text-left shadow-sm transition-shadow hover:shadow-md",
        stale
          ? "border-amber-300 hover:border-amber-400"
          : "border-card-border hover:border-brand-500/30"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          {stale && (
            <AlertTriangle
              className="h-3.5 w-3.5 shrink-0 text-amber-600"
              aria-label="停留過久"
            />
          )}
          <p className="truncate text-sm font-medium leading-tight">
            {lead.name}
          </p>
        </div>
        <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted">
          {sourceLabel}
        </span>
      </div>

      {lead.contact && (
        <p className="mt-1 truncate text-xs text-muted">{lead.contact}</p>
      )}

      {lead.notes && (
        <p className="mt-2 line-clamp-2 text-xs text-foreground/70">
          {lead.notes}
        </p>
      )}

      {lead.tags && lead.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {lead.tags.map((tag) => (
            <Badge key={tag.id} color={tag.color}>
              #{tag.name}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between gap-2">
        <p className="text-[10px] text-muted">
          {formatRelativeDate(lead.stage_changed_at)}
        </p>
        {stale && threshold !== null && (
          <span className="text-[10px] font-medium text-amber-700">
            停留 {daysInStage} 天（超過 {threshold} 天）
          </span>
        )}
      </div>
    </button>
  );
}
