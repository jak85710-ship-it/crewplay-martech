import Link from "next/link";
import { StatCard } from "@/components/ui/StatCard";
import { AarConversionChart } from "@/components/aar/AarConversionChart";
import { AarReachChart } from "@/components/aar/AarReachChart";
import { WeeklyReportPanel } from "@/components/reports/WeeklyReportPanel";
import { StaleLeadsAlert } from "@/components/crm/StaleLeadsAlert";
import {
  getDashboardStats,
  getLeads,
  getAarPosts,
  getQrScans,
} from "@/lib/data/queries";
import { getStaleThresholds, getWeeklyReportPushStatus } from "@/lib/data/settings";
import { isLineNotifyConfigured } from "@/lib/line/notify";
import { LEAD_STAGES } from "@/types/database";
import {
  Users,
  TrendingUp,
  FileText,
  ArrowRight,
  AlertCircle,
  QrCode,
} from "lucide-react";

export default async function DashboardPage() {
  const [stats, leads, posts, scans, staleThresholds, pushStatus] =
    await Promise.all([
    getDashboardStats(),
    getLeads(),
    getAarPosts(),
    getQrScans(),
    getStaleThresholds(),
    getWeeklyReportPushStatus(),
  ]);

  const stageCounts = LEAD_STAGES.map((stage) => ({
    ...stage,
    count: leads.filter((l) => l.stage === stage.value).length,
  }));

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-brand-900">
          行銷營運總覽
        </h1>
        <p className="mt-1 text-sm text-muted">
          CrewPlay MarTech MVP — 三模組完整版
        </p>
      </header>

      {stats.usingMockData && (
        <div className="flex items-center gap-3 rounded-lg border border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900">
          <AlertCircle className="h-4 w-4 shrink-0 text-brand-600" />
          <p>
            目前使用本地資料庫（`.data/store.json`）。設定{" "}
            <code className="rounded bg-brand-100 px-1.5 py-0.5 text-xs text-brand-800">
              .env.local
            </code>{" "}
            可切換至 Supabase。
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Pipeline 名單"
          value={stats.inPipeline}
          sub={`共 ${stats.totalLeads} 筆`}
          icon={Users}
          accent="sky"
        />
        <StatCard
          label="成功轉換"
          value={stats.converted}
          sub={`轉換率 ${stats.conversionRate}%`}
          icon={TrendingUp}
          accent="navy"
        />
        <StatCard
          label="AAR 貼文數"
          value={stats.totalPosts}
          sub={`累計獲得 ${stats.totalLeadsFromPosts} 名單`}
          icon={FileText}
          accent="deep"
        />
        <StatCard
          label="QR 掃描（7天）"
          value={stats.qrScans7d}
          sub="線下立牌成效"
          icon={QrCode}
          accent="sky"
        />
        <StatCard
          label="本週新增名單"
          value={
            leads.filter((l) => new Date(l.created_at) >= weekAgo).length
          }
          sub="近 7 天"
          icon={Users}
          accent="sky"
        />
      </div>

      <StaleLeadsAlert leads={leads} thresholds={staleThresholds} compact />

      <WeeklyReportPanel
        staleThresholds={staleThresholds}
        pushStatus={pushStatus}
        lineNotifyEnabled={isLineNotifyConfigured()}
        data={{
          leads,
          posts,
          scans,
          stats: {
            inPipeline: stats.inPipeline,
            converted: stats.converted,
            conversionRate: stats.conversionRate,
            totalLeads: stats.totalLeads,
            totalPosts: stats.totalPosts,
            totalLeadsFromPosts: stats.totalLeadsFromPosts,
            qrScans7d: stats.qrScans7d,
          },
        }}
      />

      <section>
        <h2 className="mb-4 text-lg font-semibold">漏斗分佈</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stageCounts.map((stage) => (
            <div
              key={stage.value}
              className="rounded-xl border border-card-border bg-card p-4"
            >
              <p className="text-2xl font-bold">{stage.count}</p>
              <p className="text-sm font-medium">{stage.label}</p>
              <p className="text-xs text-muted">{stage.description}</p>
            </div>
          ))}
        </div>
      </section>

      {posts.length > 0 && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AarReachChart posts={posts} compact />
          <AarConversionChart posts={posts} leads={leads} compact />
        </section>
      )}

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Link
          href="/crm"
          className="group flex items-center justify-between rounded-xl border border-card-border bg-card p-5 transition-colors hover:border-brand-500/40"
        >
          <div>
            <p className="font-semibold">名單漏斗 Kanban</p>
            <p className="mt-1 text-sm text-muted">
              標籤篩選、停留提醒、拖曳改階段
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-brand-500" />
        </Link>
        <Link
          href="/aar"
          className="group flex items-center justify-between rounded-xl border border-card-border bg-card p-5 transition-colors hover:border-brand-500/40"
        >
          <div>
            <p className="font-semibold">AAR 貼文成效</p>
            <p className="mt-1 text-sm text-muted">
              觸及率趨勢 + CRM 轉換對比
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-brand-500" />
        </Link>
        <Link
          href="/demo"
          className="group flex items-center justify-between rounded-xl border border-card-border bg-card p-5 transition-colors hover:border-brand-500/40"
        >
          <div>
            <p className="font-semibold">Demo 沙盒</p>
            <p className="mt-1 text-sm text-muted">
              一鍵生成 B2B 專屬展示頁 + ROI 計算機
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-brand-500" />
        </Link>
        <Link
          href="/qr"
          className="group flex items-center justify-between rounded-xl border border-card-border bg-card p-5 transition-colors hover:border-brand-500/40"
        >
          <div>
            <p className="font-semibold">QR 追蹤</p>
            <p className="mt-1 text-sm text-muted">
              掃描趨勢圖 + 場館排行榜
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-muted transition-transform group-hover:translate-x-1 group-hover:text-brand-500" />
        </Link>
      </section>

      {posts.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">最近 AAR 貼文</h2>
          <div className="space-y-2">
            {posts.slice(0, 3).map((post) => (
              <div
                key={post.id}
                className="flex items-center justify-between rounded-lg border border-card-border bg-card px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium">{post.title}</p>
                  <p className="text-xs text-muted">
                    AAR 紀錄 {post.leads_generated} 名單 · CRM 關聯{" "}
                    {
                      leads.filter((l) => l.source_post_id === post.id)
                        .length
                    }{" "}
                    筆
                  </p>
                </div>
                <span className="text-xs text-muted">
                  {new Date(post.published_at).toLocaleDateString("zh-TW")}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
