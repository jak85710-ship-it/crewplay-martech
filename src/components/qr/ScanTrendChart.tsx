"use client";

import { useMemo, useState } from "react";
import {
  aggregateScansByDay,
  aggregateScansByVenue,
  getTotalScansInPeriod,
  type QrScanRecord,
  type ScanPeriod,
} from "@/lib/qr/scan-stats";
import type { Venue } from "@/lib/data/local-store";
import { BarChart3 } from "lucide-react";

interface ScanTrendChartProps {
  scans: QrScanRecord[];
  venues: Venue[];
}

const PERIODS: { value: ScanPeriod; label: string }[] = [
  { value: 7, label: "7 天" },
  { value: 14, label: "14 天" },
  { value: 30, label: "30 天" },
];

export function ScanTrendChart({ scans, venues }: ScanTrendChartProps) {
  const [period, setPeriod] = useState<ScanPeriod>(7);
  const [venueId, setVenueId] = useState<string>("all");

  const daily = useMemo(
    () =>
      aggregateScansByDay(
        scans,
        period,
        venueId === "all" ? undefined : venueId
      ),
    [scans, period, venueId]
  );

  const byVenue = useMemo(
    () => aggregateScansByVenue(scans, period),
    [scans, period]
  );

  const total = useMemo(
    () =>
      getTotalScansInPeriod(
        scans,
        period,
        venueId === "all" ? undefined : venueId
      ),
    [scans, period, venueId]
  );

  const maxCount = Math.max(...daily.map((d) => d.count), 1);

  return (
    <div className="rounded-xl border border-card-border bg-card p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-brand-500" />
          <div>
            <h2 className="font-semibold">掃描趨勢</h2>
            <p className="text-xs text-muted">
              近 {period} 天共 {total} 次掃描
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={venueId}
            onChange={(e) => setVenueId(e.target.value)}
            className="rounded-lg border border-card-border bg-background px-3 py-1.5 text-xs"
          >
            <option value="all">全部場館</option>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <div className="flex rounded-lg border border-card-border p-0.5">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => setPeriod(p.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  period === p.value
                    ? "bg-brand-500 text-white"
                    : "text-muted hover:text-foreground"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {total === 0 ? (
        <div className="flex h-40 items-center justify-center text-sm text-muted">
          此期間尚無掃描紀錄 · 點擊 QR 卡片的「測試掃描」產生資料
        </div>
      ) : (
        <>
          <div className="flex h-44 items-end gap-1 sm:gap-1.5">
            {daily.map((day) => {
              const barHeight =
                day.count > 0
                  ? Math.max(12, Math.round((day.count / maxCount) * 160))
                  : 2;
              return (
                <div
                  key={day.date}
                  className="group flex flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="h-4 text-[10px] font-medium leading-4 text-brand-500">
                    {day.count > 0 ? day.count : ""}
                  </span>
                  <div
                    className="w-full rounded-t transition-all"
                    style={{
                      height: `${barHeight}px`,
                      backgroundColor:
                        day.count > 0
                          ? "var(--brand-500)"
                          : "var(--card-border)",
                      opacity: day.count > 0 ? 1 : 0.35,
                    }}
                    title={`${day.label}: ${day.count} 次`}
                  />
                  <span className="text-[9px] text-muted sm:text-[10px]">
                    {period <= 14
                      ? day.label
                      : day.date.slice(5).replace("-", "/")}
                  </span>
                </div>
              );
            })}
          </div>

          {byVenue.length > 0 && venueId === "all" && (
            <div className="mt-5 border-t border-card-border pt-4">
              <p className="mb-2 text-xs font-medium text-muted">
                場館分佈（近 {period} 天）
              </p>
              <div className="space-y-2">
                {byVenue.slice(0, 5).map((v) => {
                  const pct = total > 0 ? (v.count / total) * 100 : 0;
                  return (
                    <div key={v.venue_id}>
                      <div className="mb-0.5 flex justify-between text-xs">
                        <span>{v.venue_name}</span>
                        <span className="text-muted">
                          {v.count} 次 ({Math.round(pct)}%)
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-background">
                        <div
                          className="h-full rounded-full bg-brand-600"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
