import type { AarPost } from "@/types/database";

export interface AarReachPoint {
  postId: string;
  title: string;
  published_at: string;
  label: string;
  reach_target: number | null;
  reach_actual: number | null;
  reach_rate: number | null;
  leads_generated: number;
}

export interface AarReachSummary {
  points: AarReachPoint[];
  avgReachRate: number | null;
  avgLeadsPerPost: number;
  postsWithReach: number;
  totalPosts: number;
}

function formatLabel(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("zh-TW", { month: "numeric", day: "numeric" });
}

export function computeAarReachStats(posts: AarPost[]): AarReachSummary {
  const sorted = [...posts].sort(
    (a, b) =>
      new Date(a.published_at).getTime() - new Date(b.published_at).getTime()
  );

  const points: AarReachPoint[] = sorted.map((post) => {
    const reach_rate =
      post.reach_target && post.reach_actual
        ? Math.round((post.reach_actual / post.reach_target) * 100)
        : null;

    return {
      postId: post.id,
      title: post.title,
      published_at: post.published_at,
      label: formatLabel(post.published_at),
      reach_target: post.reach_target,
      reach_actual: post.reach_actual,
      reach_rate,
      leads_generated: post.leads_generated,
    };
  });

  const withRate = points.filter((p) => p.reach_rate !== null);
  const avgReachRate =
    withRate.length > 0
      ? Math.round(
          withRate.reduce((s, p) => s + (p.reach_rate ?? 0), 0) / withRate.length
        )
      : null;

  const avgLeadsPerPost =
    posts.length > 0
      ? Math.round(
          (posts.reduce((s, p) => s + p.leads_generated, 0) / posts.length) * 10
        ) / 10
      : 0;

  return {
    points,
    avgReachRate,
    avgLeadsPerPost,
    postsWithReach: withRate.length,
    totalPosts: posts.length,
  };
}
