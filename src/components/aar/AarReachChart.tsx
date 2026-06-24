"use client";

import { useMemo } from "react";
import { computeAarReachStats } from "@/lib/aar/reach-stats";
import type { AarPost } from "@/types/database";
import { TrendingUp } from "lucide-react";

interface AarReachChartProps {
  posts: AarPost[];
  compact?: boolean;
}

export function AarReachChart({ posts, compact = false }: AarReachChartProps) {
  const summary = useMemo(() => computeAarReachStats(posts), [posts]);

  if (posts.length === 0) return null;

  const displayPoints = compact
    ? summary.points.slice(-5)
    : summary.points;

  const maxReach = Math.max(
    ...displayPoints.map((p) =>
      Math.max(p.reach_target ?? 0, p.reach_actual ?? 0)
    ),
    1
  );

  const maxRate = Math.max(
    ...displayPoints.map((p) => p.reach_rate ?? 0),
    100
  );

  return (
    <div className="rounded-xl border border-card-border bg-card p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-brand-500" />
          <div>
            <h2 className="font-semibold">觸及率趨勢</h2>
            <p className="text-xs text-muted">
              依發布日期 · 黃=實際觸及 · 灰=目標觸及
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          {summary.avgReachRate !== null && (
            <span className="rounded-full bg-brand-500/15 px-2.5 py-1 text-brand-500">
              平均觸及率 {summary.avgReachRate}%
            </span>
          )}
          <span className="rounded-full bg-brand-900/40 px-2.5 py-1 text-brand-600">
            平均名單 {summary.avgLeadsPerPost} / 篇
          </span>
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-muted">
            {summary.postsWithReach}/{summary.totalPosts} 篇有觸及數據
          </span>
        </div>
      </div>

      {summary.postsWithReach === 0 ? (
        <div className="flex h-32 items-center justify-center text-sm text-muted">
          請在 AAR 紀錄中填寫「觸及目標」與「實際觸及」以顯示趨勢
        </div>
      ) : (
        <>
          <div className="mb-6 flex h-40 items-end gap-2 sm:gap-3">
            {displayPoints.map((point) => {
              const actualH =
                point.reach_actual && point.reach_actual > 0
                  ? Math.max(8, (point.reach_actual / maxReach) * 140)
                  : 0;
              const targetH =
                point.reach_target && point.reach_target > 0
                  ? Math.max(8, (point.reach_target / maxReach) * 140)
                  : 0;

              return (
                <div
                  key={point.postId}
                  className="group flex flex-1 flex-col items-center"
                >
                  <span className="mb-1 h-4 text-[10px] text-brand-500">
                    {point.reach_rate !== null ? `${point.reach_rate}%` : ""}
                  </span>
                  <div className="relative flex w-full items-end justify-center gap-0.5">
                    {targetH > 0 && (
                      <div
                        className="w-[40%] rounded-t bg-white/15"
                        style={{ height: `${targetH}px` }}
                        title={`目標: ${point.reach_target?.toLocaleString()}`}
                      />
                    )}
                    {actualH > 0 && (
                      <div
                        className="w-[40%] rounded-t bg-brand-500"
                        style={{ height: `${actualH}px` }}
                        title={`實際: ${point.reach_actual?.toLocaleString()}`}
                      />
                    )}
                  </div>
                  <span
                    className="mt-1 max-w-full truncate text-[9px] text-muted sm:text-[10px]"
                    title={point.title}
                  >
                    {point.label}
                  </span>
                </div>
              );
            })}
          </div>

          {!compact && (
            <div className="space-y-2 border-t border-card-border pt-4">
              <p className="text-xs font-medium text-muted">各篇觸及率</p>
              {displayPoints
                .filter((p) => p.reach_rate !== null)
                .map((point) => (
                  <div key={point.postId}>
                    <div className="mb-0.5 flex justify-between gap-2 text-xs">
                      <span className="line-clamp-1">{point.title}</span>
                      <span className="shrink-0 tabular-nums">
                        <span
                          className={
                            (point.reach_rate ?? 0) >= 100
                              ? "text-green-400"
                              : (point.reach_rate ?? 0) >= 80
                                ? "text-brand-500"
                                : "text-red-400"
                          }
                        >
                          {point.reach_rate}%
                        </span>
                        <span className="ml-2 text-muted">
                          · {point.leads_generated} 名單
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-background">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{
                          width: `${Math.min(100, ((point.reach_rate ?? 0) / maxRate) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
