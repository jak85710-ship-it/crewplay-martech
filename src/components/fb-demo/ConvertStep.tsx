import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { computeFbFunnel, PLAN_PRICE_TWD } from "@/lib/fb-demo/funnel";
import type { ConversionEventType, MessengerResponse, PublishResponse } from "@/lib/fb-demo/types";

const EVENT_BUTTONS: { type: ConversionEventType; label: string; requires?: ConversionEventType }[] = [
  { type: "click", label: "模擬：點擊報名連結" },
  { type: "trial", label: "模擬：開通試用", requires: "click" },
  { type: "paid", label: "模擬：付費成交", requires: "trial" },
];

const pct = (v: number | null) => (v === null ? "—" : `${(v * 100).toFixed(1)}%`);
const money = (v: number | null) => (v === null ? "—" : `NT$ ${v.toLocaleString()}`);

interface ConvertStepProps {
  published: PublishResponse | null;
  turn: MessengerResponse | null;
  leadName: string | null;
  ctaUrl: string | null;
  events: ConversionEventType[];
  onEvent: (type: ConversionEventType) => void;
}

export function ConvertStep({ published, turn, leadName, ctaUrl, events, onEvent }: ConvertStepProps) {
  if (!published) {
    return <p className="text-sm text-muted">請先發布貼文，才會有轉換數據。</p>;
  }

  const { rows, metrics } = computeFbFunnel({
    insights: published.insights,
    persona: published.campaign.persona,
    conversationStarted: Boolean(turn),
    qualified: turn?.qualification.verdict === "sales_ready",
    events,
  });
  const max = rows[0].count;
  const utm = ctaUrl ? Object.fromEntries(new URL(ctaUrl).searchParams) : null;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-dashed border-card-border p-3">
        <p className="text-sm">
          {ctaUrl
            ? `潛客「${leadName}」已收到追蹤連結，模擬他後續的行為：`
            : "潛客尚未收到追蹤連結（需在對話中同意保位或 Demo 後才會出現）。"}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {EVENT_BUTTONS.map((btn) => {
            const done = events.includes(btn.type);
            const unlocked = Boolean(ctaUrl) && (!btn.requires || events.includes(btn.requires));
            return (
              <Button key={btn.type} size="sm" variant="secondary" disabled={done || !unlocked} onClick={() => onEvent(btn.type)}>
                {done ? "已完成：" : ""}
                {btn.label}
              </Button>
            );
          })}
        </div>
        {utm && (
          <p className="mt-2 text-xs text-muted">
            歸因參數：utm_source={utm.utm_source}、utm_medium={utm.utm_medium}、utm_campaign={utm.utm_campaign}、utm_content={utm.utm_content}（貼文 ID）
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[
          ["廣告花費", money(metrics.spend)],
          ["單次點擊成本", money(metrics.cpc)],
          ["單筆對話成本", money(metrics.costPerLead)],
          ["獲客成本 (CAC)", money(metrics.cac)],
          ["模擬營收", money(metrics.revenue)],
          ["ROAS", metrics.roas === null ? "—" : `${metrics.roas}x`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-card-border p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="text-lg font-bold text-brand-900">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">
        營收以模擬月費計算：球友 NT${PLAN_PRICE_TWD.player}、團主 NT${PLAN_PRICE_TWD.organizer}、場館 NT${PLAN_PRICE_TWD.venue}。
        背景數字為依預算推估的模擬值，演示潛客會即時加進漏斗。
      </p>

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.id} className="flex items-center gap-3 text-sm">
            <span className="w-28 shrink-0 text-muted">{row.label}</span>
            <div className="h-6 flex-1 overflow-hidden rounded bg-brand-50">
              <div className="h-full rounded bg-brand-500" style={{ width: `${Math.max(1.5, (row.count / max) * 100)}%` }} />
            </div>
            <span className="w-20 text-right font-semibold">{row.count.toLocaleString()}</span>
            <span className="w-16 text-right text-xs text-muted">{pct(row.rateFromPrev)}</span>
          </div>
        ))}
      </div>

      {events.includes("paid") && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          <Badge color="#16a34a">成交</Badge>
          <span className="ml-2">
            這位潛客從貼文留言、Messenger 對話、資格篩選、點擊連結、開通試用到付費成交，整條歸因路徑已記錄。
          </span>
        </div>
      )}
    </div>
  );
}
