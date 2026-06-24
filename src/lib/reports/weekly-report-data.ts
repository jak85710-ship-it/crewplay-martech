import {
  getDashboardStats,
  getLeads,
  getAarPosts,
  getQrScans,
} from "@/lib/data/queries";
import type { WeeklyReportInput } from "@/lib/reports/weekly-summary";

export async function getWeeklyReportInput(): Promise<WeeklyReportInput> {
  const [stats, leads, posts, scans] = await Promise.all([
    getDashboardStats(),
    getLeads(),
    getAarPosts(),
    getQrScans(),
  ]);

  return {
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
  };
}
