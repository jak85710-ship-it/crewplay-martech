import { buildCsv, downloadCsv } from "@/lib/export/csv";
import {
  LEAD_SOURCES,
  LEAD_STAGES,
  type AarPost,
  type Lead,
} from "@/types/database";

function labelForStage(stage: Lead["stage"]): string {
  return LEAD_STAGES.find((s) => s.value === stage)?.label ?? stage;
}

function labelForSource(source: Lead["source"]): string {
  return LEAD_SOURCES.find((s) => s.value === source)?.label ?? source;
}

export function exportLeadsCsv(
  leads: Lead[],
  aarPosts: AarPost[] = []
): void {
  const postMap = new Map(aarPosts.map((p) => [p.id, p.title]));

  const headers = [
    "姓名",
    "聯絡方式",
    "來源",
    "階段",
    "標籤",
    "備註",
    "來源 AAR 貼文",
    "建立日期",
    "階段更新日期",
  ];

  const rows = leads.map((lead) => [
    lead.name,
    lead.contact ?? "",
    labelForSource(lead.source),
    labelForStage(lead.stage),
    (lead.tags ?? []).map((t) => t.name).join("、"),
    lead.notes ?? "",
    lead.source_post_id
      ? postMap.get(lead.source_post_id) ?? lead.source_post_id
      : "",
    new Date(lead.created_at).toLocaleString("zh-TW"),
    new Date(lead.stage_changed_at).toLocaleString("zh-TW"),
  ]);

  const csv = buildCsv(headers, rows);
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(`crewplay-leads-${date}.csv`, csv);
}

export function exportAarPostsCsv(posts: AarPost[]): void {
  const headers = [
    "貼文主題",
    "平台",
    "發布日期",
    "觸及目標",
    "實際觸及",
    "獲取名單數",
    "AAR 筆記",
    "貼文連結",
  ];

  const platformLabels: Record<string, string> = {
    facebook: "Facebook",
    instagram: "Instagram",
    both: "FB + IG",
  };

  const rows = posts.map((post) => [
    post.title,
    platformLabels[post.platform] ?? post.platform,
    post.published_at,
    post.reach_target ?? "",
    post.reach_actual ?? "",
    post.leads_generated,
    post.aar_notes ?? "",
    post.post_url ?? "",
  ]);

  const csv = buildCsv(headers, rows);
  const date = new Date().toISOString().slice(0, 10);
  downloadCsv(`crewplay-aar-${date}.csv`, csv);
}
