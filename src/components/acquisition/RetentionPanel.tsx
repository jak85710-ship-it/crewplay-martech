import { Badge } from "@/components/ui/Badge";
import { buildRetention, type RetentionSegment } from "@/lib/ai-acquisition/retention";

const SEGMENT: Record<RetentionSegment, { label: string; color: string }> = {
  active: { label: "活躍", color: "#16a34a" },
  at_risk: { label: "有風險", color: "#d97706" },
  churn_risk: { label: "高流失風險", color: "#dc2626" },
};

export function RetentionPanel() {
  const rows = buildRetention();

  return (
    <section className="space-y-3 rounded-xl border border-card-border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">
          ⑥ 留存經營：流失預警與喚醒訊息
          <Badge color="#64748b" className="ml-2 align-middle">模擬數據</Badge>
        </h2>
        <p className="text-sm text-muted">
          依活躍天數、近 30 天參與場次與試用啟用狀態計算流失風險，並自動產生對應訊息草稿。
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {rows.map((row) => (
          <article key={row.member.id} className="rounded-lg border border-card-border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{row.member.name}</h3>
              <span className="text-xs text-muted">
                {row.member.sport} · {row.member.district} · {row.member.plan === "paid" ? "付費" : row.member.plan === "trial" ? "試用中" : "免費"}
              </span>
              <Badge color={SEGMENT[row.segment].color} className="ml-auto">
                {SEGMENT[row.segment].label} · {row.risk}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted">訊號：{row.signals.join("、")}</p>
            <p className="mt-1 text-xs text-muted">觸發：{row.trigger}</p>
            <p className="mt-2 rounded-md bg-brand-50 p-2.5 text-sm">{row.message}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
