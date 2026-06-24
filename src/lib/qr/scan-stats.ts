import type { QrScan } from "@/lib/data/local-store";

export interface QrScanRecord extends QrScan {
  venue_name?: string;
  venue_id?: string;
  qr_code?: string;
}

export type ScanPeriod = 7 | 14 | 30;

export interface DailyScanCount {
  date: string;
  label: string;
  count: number;
}

export interface VenueScanSummary {
  venue_id: string;
  venue_name: string;
  count: number;
}

function formatDayLabel(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" });
}

function toDateKey(iso: string): string {
  return iso.slice(0, 10);
}

/** Build consecutive day buckets for the last N days (inclusive of today) */
export function getDayRange(days: ScanPeriod): string[] {
  const result: string[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    result.push(d.toISOString().slice(0, 10));
  }
  return result;
}

export function aggregateScansByDay(
  scans: QrScanRecord[],
  days: ScanPeriod,
  venueId?: string
): DailyScanCount[] {
  const filtered = venueId
    ? scans.filter((s) => s.venue_id === venueId)
    : scans;

  const range = getDayRange(days);
  const counts = new Map(range.map((d) => [d, 0]));

  for (const scan of filtered) {
    const key = toDateKey(scan.scanned_at);
    if (counts.has(key)) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  return range.map((date) => ({
    date,
    label: formatDayLabel(date),
    count: counts.get(date) ?? 0,
  }));
}

export function aggregateScansByVenue(
  scans: QrScanRecord[],
  days: ScanPeriod
): VenueScanSummary[] {
  const rangeStart = getDayRange(days)[0];
  const filtered = scans.filter((s) => toDateKey(s.scanned_at) >= rangeStart);

  const map = new Map<string, VenueScanSummary>();

  for (const scan of filtered) {
    const vid = scan.venue_id ?? "unknown";
    const name = scan.venue_name ?? "未知場館";
    const existing = map.get(vid);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(vid, { venue_id: vid, venue_name: name, count: 1 });
    }
  }

  return [...map.values()].sort((a, b) => b.count - a.count);
}

export function getTotalScansInPeriod(
  scans: QrScanRecord[],
  days: ScanPeriod,
  venueId?: string
): number {
  return aggregateScansByDay(scans, days, venueId).reduce(
    (sum, d) => sum + d.count,
    0
  );
}
