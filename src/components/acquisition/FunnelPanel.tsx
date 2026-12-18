import { Badge } from "@/components/ui/Badge";
import { computeFunnel } from "@/lib/ai-acquisition/funnel";
import type { ChannelId, FunnelStep } from "@/lib/ai-acquisition/types";

const pct = (value: number | null) =>
  value === null ? "—" : `${(value * 100).toFixed(1)}%`;

interface FunnelPanelProps {
  channel: ChannelId;
  demoSteps: FunnelStep[];
}

export function FunnelPanel({ channel, demoSteps }: FunnelPanelProps) {
  const { funnel, channels } = computeFunnel(channel, demoSteps);
  const max = funnel[0].count;
  const ranked = [...channels].sort((a, b) => b.paidRate - a.paidRate);

  return (
    <section className="space-y-4 rounded-xl border border-card-border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">
          ⑤ 轉換追蹤：漏斗與管道歸因
          <Badge color="#64748b" className="ml-2 align-middle">模擬數據</Badge>
        </h2>
        <p className="text-sm text-muted">
          基礎數據為模擬；上方演示的名單會依來源管道即時加進漏斗（目前已加入 {demoSteps.length} 個步驟）。
        </p>
      </div>

      <div className="space-y-2">
        {funnel.map((row) => (
          <div key={row.id} className="flex items-center gap-3 text-sm">
            <span className="w-20 shrink-0 text-muted">{row.label}</span>
            <div className="h-6 flex-1 overflow-hidden rounded bg-brand-50">
              <div
                className="h-full rounded bg-brand-500"
                style={{ width: `${Math.max(2, (row.count / max) * 100)}%` }}
              />
            </div>
            <span className="w-16 text-right font-semibold">{row.count.toLocaleString()}</span>
            <span className="w-16 text-right text-xs text-muted">{pct(row.rateFromPrev)}</span>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-2 pr-3">管道（依付費轉換率排序）</th>
              <th className="py-2 pr-3 text-right">觸達</th>
              <th className="py-2 pr-3 text-right">捕捉率</th>
              <th className="py-2 pr-3 text-right">付費轉換率</th>
              <th className="py-2 pr-3 text-right">付費數</th>
              <th className="py-2 text-right">單客成本 (NT$)</th>
            </tr>
          </thead>
          <tbody>
            {ranked.map((row) => (
              <tr key={row.id} className="border-t border-card-border">
                <td className="py-2 pr-3">
                  {row.label}
                  {row.includesDemo && (
                    <Badge color="#0284c7" className="ml-2">含本次演示</Badge>
                  )}
                </td>
                <td className="py-2 pr-3 text-right">{row.reached.toLocaleString()}</td>
                <td className="py-2 pr-3 text-right">{pct(row.captureRate)}</td>
                <td className="py-2 pr-3 text-right font-semibold">{pct(row.paidRate)}</td>
                <td className="py-2 pr-3 text-right">{row.paid}</td>
                <td className="py-2 text-right">{row.cac === null ? "—" : row.cac.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
