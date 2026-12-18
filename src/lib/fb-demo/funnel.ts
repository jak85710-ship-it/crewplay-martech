import type { PostInsights } from "./types";
import type { ConversionEventType } from "./types";

export const PLAN_PRICE_TWD = { player: 149, organizer: 990, venue: 1990 } as const;

export interface FbFunnelInput {
  insights: PostInsights;
  persona: keyof typeof PLAN_PRICE_TWD;
  conversationStarted: boolean;
  qualified: boolean;
  events: ConversionEventType[];
}

export interface FbFunnelRow {
  id: string;
  label: string;
  count: number;
  rateFromPrev: number | null;
}

export interface FbMetrics {
  spend: number;
  revenue: number;
  cpc: number | null;
  costPerLead: number | null;
  cac: number | null;
  roas: number | null;
}

export function computeFbFunnel(input: FbFunnelInput): {
  rows: FbFunnelRow[];
  metrics: FbMetrics;
} {
  const { insights, events } = input;
  const has = (e: ConversionEventType) => events.includes(e);

  const backgroundMessages = insights.messagingConversations;
  const backgroundQualified = Math.round(backgroundMessages * 0.35);
  const backgroundTrial = Math.round(backgroundQualified * 0.5);
  const backgroundPaid = Math.round(backgroundTrial * 0.3);

  const counts = {
    impressions: insights.impressions,
    clicks: insights.clicks + (has("click") ? 1 : 0),
    messages: backgroundMessages + (input.conversationStarted ? 1 : 0),
    qualified: backgroundQualified + (input.qualified ? 1 : 0),
    trial: backgroundTrial + (has("trial") ? 1 : 0),
    paid: backgroundPaid + (has("paid") ? 1 : 0),
  };

  const defs: [keyof typeof counts, string][] = [
    ["impressions", "曝光"],
    ["clicks", "點擊"],
    ["messages", "Messenger 對話"],
    ["qualified", "合格潛客"],
    ["trial", "開通試用"],
    ["paid", "付費成交"],
  ];

  const rows = defs.map(([id, label], i) => ({
    id,
    label,
    count: counts[id],
    rateFromPrev: i === 0 ? null : counts[id] / counts[defs[i - 1][0]],
  }));

  const revenue = counts.paid * PLAN_PRICE_TWD[input.persona];
  const per = (n: number) => (n > 0 ? Math.round(insights.spend / n) : null);

  return {
    rows,
    metrics: {
      spend: insights.spend,
      revenue,
      cpc: counts.clicks > 0 ? Math.round((insights.spend / counts.clicks) * 10) / 10 : null,
      costPerLead: per(counts.messages),
      cac: per(counts.paid),
      roas: insights.spend > 0 ? Math.round((revenue / insights.spend) * 100) / 100 : null,
    },
  };
}
