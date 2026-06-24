import type { AarPost, Lead } from "@/types/database";

export interface AarConversionRow {
  postId: string;
  title: string;
  published_at: string;
  reported: number;
  actual: number;
  gap: number;
  accuracy: number | null;
}

export interface AarConversionSummary {
  rows: AarConversionRow[];
  totalReported: number;
  totalActual: number;
  totalGap: number;
  overallAccuracy: number | null;
  unlinkedLeads: number;
}

export function computeAarConversion(
  posts: AarPost[],
  leads: Lead[]
): AarConversionSummary {
  const leadsByPost = new Map<string, Lead[]>();

  for (const lead of leads) {
    if (!lead.source_post_id) continue;
    const list = leadsByPost.get(lead.source_post_id) ?? [];
    list.push(lead);
    leadsByPost.set(lead.source_post_id, list);
  }

  const rows: AarConversionRow[] = posts.map((post) => {
    const actual = leadsByPost.get(post.id)?.length ?? 0;
    const reported = post.leads_generated;
    const gap = reported - actual;
    const accuracy =
      reported > 0 ? Math.round((actual / reported) * 100) : null;

    return {
      postId: post.id,
      title: post.title,
      published_at: post.published_at,
      reported,
      actual,
      gap,
      accuracy,
    };
  });

  const totalReported = rows.reduce((s, r) => s + r.reported, 0);
  const totalActual = rows.reduce((s, r) => s + r.actual, 0);
  const unlinkedLeads = leads.filter((l) => !l.source_post_id).length;

  return {
    rows: rows.sort(
      (a, b) =>
        new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
    ),
    totalReported,
    totalActual,
    totalGap: totalReported - totalActual,
    overallAccuracy:
      totalReported > 0
        ? Math.round((totalActual / totalReported) * 100)
        : null,
    unlinkedLeads,
  };
}
