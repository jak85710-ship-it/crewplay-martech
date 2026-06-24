"use client";

import { useMemo } from "react";
import {
  computeAarConversion,
  type AarConversionSummary,
} from "@/lib/aar/conversion-stats";
import type { AarPost, Lead } from "@/types/database";
import { GitCompareArrows } from "lucide-react";

interface AarConversionChartProps {
  posts: AarPost[];
  leads: Lead[];
  compact?: boolean;
}

export function AarConversionChart({
  posts,
  leads,
  compact = false,
}: AarConversionChartProps) {
  const summary = useMemo(
    () => computeAarConversion(posts, leads),
    [posts, leads]
  );

  if (posts.length === 0) return null;

  return (
    <div className="rounded-xl border border-card-border bg-card p-5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="h-5 w-5 text-brand-500" />
          <div>
            <h2 className="font-semibold">AAR  vs  CRM 轉換對比</h2>
            <p className="text-xs text-muted">
              天藍 = AAR 紀錄名單數 · 深藍 = CRM 實際關聯名單
            </p>
          </div>
        </div>
        {!compact && <SummaryBadges summary={summary} />}
      </div>

      {compact && (
        <div className="mb-4">
          <SummaryBadges summary={summary} />
        </div>
      )}

      <div className="space-y-4">
        {(compact ? summary.rows.slice(0, 3) : summary.rows).map((row) => (
          <ConversionRow key={row.postId} row={row} />
        ))}
      </div>

      {summary.unlinkedLeads > 0 && !compact && (
        <p className="mt-4 text-xs text-muted">
          另有 {summary.unlinkedLeads} 筆 CRM 名單未關聯 AAR 貼文
        </p>
      )}
    </div>
  );
}

function SummaryBadges({ summary }: { summary: AarConversionSummary }) {
  return (
    <div className="flex flex-wrap gap-2 text-xs">
      <span className="rounded-full bg-brand-500/15 px-2.5 py-1 text-brand-500">
        AAR 紀錄 {summary.totalReported}
      </span>
      <span className="rounded-full bg-brand-900/40 px-2.5 py-1 text-brand-600">
        CRM 關聯 {summary.totalActual}
      </span>
      {summary.overallAccuracy !== null && (
        <span
          className={`rounded-full px-2.5 py-1 ${
            summary.overallAccuracy >= 80
              ? "bg-green-500/15 text-green-400"
              : summary.overallAccuracy >= 50
                ? "bg-brand-500/10 text-brand-500"
                : "bg-red-500/15 text-red-400"
          }`}
        >
          吻合度 {summary.overallAccuracy}%
        </span>
      )}
    </div>
  );
}

function ConversionRow({
  row,
}: {
  row: AarConversionSummary["rows"][number];
}) {
  const max = Math.max(row.reported, row.actual, 1);

  return (
    <div>
      <div className="mb-1.5 flex items-start justify-between gap-2">
        <p className="line-clamp-1 text-sm font-medium">{row.title}</p>
        <span className="shrink-0 text-xs text-muted">
          {row.actual}/{row.reported}
          {row.gap !== 0 && (
            <span
              className={
                row.gap > 0 ? " text-brand-500" : " text-green-400"
              }
            >
              {" "}
              ({row.gap > 0 ? "-" : "+"}
              {Math.abs(row.gap)})
            </span>
          )}
        </span>
      </div>
      <div className="space-y-1">
        <Bar
          label="AAR"
          value={row.reported}
          max={max}
          color="var(--brand-500)"
        />
        <Bar
          label="CRM"
          value={row.actual}
          max={max}
          color="var(--brand-600)"
        />
      </div>
    </div>
  );
}

function Bar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const width = value > 0 ? Math.max(4, (value / max) * 100) : 0;

  return (
    <div className="flex items-center gap-2">
      <span className="w-8 shrink-0 text-[10px] text-muted">{label}</span>
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-background">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-all"
          style={{ width: `${width}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-4 shrink-0 text-right text-[10px] tabular-nums text-muted">
        {value}
      </span>
    </div>
  );
}
