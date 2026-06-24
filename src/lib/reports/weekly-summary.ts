import type { Lead, AarPost } from "@/types/database";
import { LEAD_STAGES } from "@/types/database";
import { computeAarReachStats } from "@/lib/aar/reach-stats";
import {
  DEFAULT_STALE_THRESHOLDS,
  getStaleLeads,
  type StaleThresholds,
} from "@/lib/crm/stale-config";

export {
  DEFAULT_STALE_THRESHOLDS,
  getDaysInStage,
  getStaleThreshold,
  getStaleLeads,
  isStaleLead,
  type StaleThresholds,
} from "@/lib/crm/stale-config";

export interface WeeklyReportInput {
  leads: Lead[];
  posts: AarPost[];
  scans: import("@/lib/qr/scan-stats").QrScanRecord[];
  stats: {
    inPipeline: number;
    converted: number;
    conversionRate: number;
    totalLeads: number;
    totalPosts: number;
    totalLeadsFromPosts: number;
    qrScans7d: number;
  };
}

function formatDate(d: Date): string {
  return d.toLocaleDateString("zh-TW", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}

function stageLabel(stage: Lead["stage"]): string {
  return LEAD_STAGES.find((s) => s.value === stage)?.label ?? stage;
}

export function generateWeeklyReport(
  input: WeeklyReportInput,
  thresholds: StaleThresholds = DEFAULT_STALE_THRESHOLDS
): string {
  const { leads, posts, scans, stats } = input;
  const now = new Date();
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  const newLeadsWeek = leads.filter(
    (l) => new Date(l.created_at) >= weekAgo
  ).length;
  const convertedWeek = leads.filter(
    (l) =>
      l.stage === "converted" && new Date(l.stage_changed_at) >= weekAgo
  ).length;

  const stale = getStaleLeads(leads, thresholds);
  const reach = computeAarReachStats(posts);
  const postsWeek = posts.filter(
    (p) => new Date(p.published_at) >= weekAgo
  ).length;
  const leadsFromPostsWeek = posts
    .filter((p) => new Date(p.published_at) >= weekAgo)
    .reduce((s, p) => s + p.leads_generated, 0);

  const lines: string[] = [
    "📊 CrewPlay MarTech 週報",
    `期間：${formatDate(weekAgo)} — ${formatDate(now)}`,
    "",
    "【CRM 名單】",
    `· Pipeline 進行中：${stats.inPipeline} 筆（共 ${stats.totalLeads} 筆）`,
    `· 本週新增：${newLeadsWeek} 筆 · 本週轉換：${convertedWeek} 筆`,
    `· 整體轉換率：${stats.conversionRate}%`,
    `· ⚠️ 需追蹤（停留過久）：${stale.length} 筆`,
    "",
    "【AAR 社群行銷】",
    `· 累計貼文：${stats.totalPosts} 篇 · 本週發布：${postsWeek} 篇`,
    `· 本週 AAR 紀錄名單：${leadsFromPostsWeek} 筆（累計 ${stats.totalLeadsFromPosts}）`,
    reach.avgReachRate !== null
      ? `· 平均觸及率：${reach.avgReachRate}%`
      : "· 平均觸及率：—",
    "",
    "【QR 線下導流】",
    `· 近 7 天掃描：${stats.qrScans7d} 次（累計 ${scans.length} 筆紀錄）`,
    "",
  ];

  if (stale.length > 0) {
    lines.push("【待追蹤名單】");
    for (const lead of stale.slice(0, 10)) {
      lines.push(
        `· ${lead.name}（${stageLabel(lead.stage)} · 停留 ${lead.daysInStage} 天）${lead.contact ? ` — ${lead.contact}` : ""}`
      );
    }
    if (stale.length > 10) {
      lines.push(`· …另有 ${stale.length - 10} 筆`);
    }
    lines.push("");
  }

  if (posts.length > 0) {
    const recent = [...posts]
      .sort(
        (a, b) =>
          new Date(b.published_at).getTime() -
          new Date(a.published_at).getTime()
      )
      .slice(0, 3);
    lines.push("【近期 AAR 重點】");
    for (const p of recent) {
      const rate =
        p.reach_target && p.reach_actual
          ? `${Math.round((p.reach_actual / p.reach_target) * 100)}%`
          : "—";
      lines.push(
        `· ${p.title} → ${p.leads_generated} 名單 · 觸及率 ${rate}`
      );
    }
    lines.push("");
  }

  lines.push("—");
  lines.push("由 CrewPlay MarTech Ops 自動產生");

  return lines.join("\n");
}
