"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Field";
import { LEAD_STAGES, type Lead, type LeadStage, type Tag } from "@/types/database";
import { Search, X } from "lucide-react";

interface LeadFiltersProps {
  tags: Tag[];
  activeTagId: string | null;
  activeStage: LeadStage | null;
  search: string;
  totalCount: number;
  filteredCount: number;
  onTagChange: (tagId: string | null) => void;
  onStageChange: (stage: LeadStage | null) => void;
  onSearchChange: (value: string) => void;
  onClear: () => void;
}

export function LeadFilters({
  tags,
  activeTagId,
  activeStage,
  search,
  totalCount,
  filteredCount,
  onTagChange,
  onStageChange,
  onSearchChange,
  onClear,
}: LeadFiltersProps) {
  const hasFilter = Boolean(activeTagId || activeStage || search.trim());

  return (
    <section className="space-y-3 rounded-xl border border-card-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold">篩選名單</h2>
          <p className="text-xs text-muted">
            顯示 {filteredCount} / {totalCount} 筆
            {hasFilter && " · 已套用篩選"}
          </p>
        </div>
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="搜尋姓名、聯絡方式..."
            className="pl-9"
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">
          標籤分眾
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => onTagChange(null)}>
            <Badge
              color="#888888"
              className={cn(
                "cursor-pointer transition-all",
                !activeTagId && "ring-2 ring-brand-500"
              )}
            >
              全部
            </Badge>
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() =>
                onTagChange(activeTagId === tag.id ? null : tag.id)
              }
            >
              <Badge
                color={tag.color}
                className={cn(
                  "cursor-pointer transition-all",
                  activeTagId === tag.id
                    ? "ring-2 ring-brand-500"
                    : "opacity-70 hover:opacity-100"
                )}
              >
                #{tag.name}
              </Badge>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted">階段</span>
        <button type="button" onClick={() => onStageChange(null)}>
          <Badge
            color="#888888"
            className={cn(
              "cursor-pointer",
              !activeStage && "ring-2 ring-brand-500"
            )}
          >
            全部
          </Badge>
        </button>
        {LEAD_STAGES.map((stage) => (
          <button
            key={stage.value}
            type="button"
            onClick={() =>
              onStageChange(
                activeStage === stage.value ? null : stage.value
              )
            }
          >
            <Badge
              color="#1E3A5F"
              className={cn(
                "cursor-pointer",
                activeStage === stage.value
                  ? "ring-2 ring-brand-500"
                  : "opacity-70 hover:opacity-100"
              )}
            >
              {stage.label}
            </Badge>
          </button>
        ))}
        {hasFilter && (
          <button
            type="button"
            onClick={onClear}
            className="ml-auto inline-flex items-center gap-1 text-xs text-muted hover:text-brand-500"
          >
            <X className="h-3 w-3" />
            清除篩選
          </button>
        )}
      </div>
    </section>
  );
}

export function filterLeads(
  leads: Lead[],
  options: {
    tagId: string | null;
    stage: LeadStage | null;
    search: string;
  }
): Lead[] {
  const q = options.search.trim().toLowerCase();

  return leads.filter((lead) => {
    if (options.tagId) {
      const hasTag = lead.tags?.some((t) => t.id === options.tagId);
      if (!hasTag) return false;
    }
    if (options.stage && lead.stage !== options.stage) return false;
    if (q) {
      const haystack = [lead.name, lead.contact ?? "", lead.notes ?? ""]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}
