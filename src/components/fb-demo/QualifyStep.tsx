import { Check, Minus, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { CriterionStatus, MessengerResponse, Verdict } from "@/lib/fb-demo/types";

const VERDICT_COLOR: Record<Verdict, string> = {
  in_progress: "#64748b",
  sales_ready: "#16a34a",
  nurture: "#d97706",
  disqualified: "#dc2626",
};

const STATUS_ICON: Record<CriterionStatus, React.ReactNode> = {
  pass: <Check className="h-4 w-4 text-green-600" />,
  fail: <X className="h-4 w-4 text-red-600" />,
  unknown: <Minus className="h-4 w-4 text-slate-400" />,
};

export function QualifyStep({ turn }: { turn: MessengerResponse | null }) {
  if (!turn) {
    return <p className="text-sm text-muted">請先在「② AI 對話」與潛客互動，系統才會產生資格判定。</p>;
  }
  const { qualification } = turn;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-lg border border-card-border p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">資格判定</h3>
          <Badge color={VERDICT_COLOR[qualification.verdict]}>{qualification.verdictLabel}</Badge>
        </div>
        <ul className="space-y-2">
          {qualification.criteria.map((criterion) => (
            <li key={criterion.id} className="flex items-start gap-2 text-sm">
              <span className="mt-0.5">{STATUS_ICON[criterion.status]}</span>
              <div>
                <p className="font-medium">{criterion.label}</p>
                <p className="text-xs text-muted">{criterion.detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="rounded-md bg-brand-50 p-2.5 text-sm">
          <span className="font-semibold">下一步：</span>
          {qualification.nextAction}
        </p>
      </div>

      <div className="space-y-3 rounded-lg border border-card-border p-4">
        <h3 className="font-semibold">意圖評分</h3>
        <div>
          <div className="flex items-end gap-1">
            <span className="text-3xl font-bold text-brand-900">{qualification.intent.score}</span>
            <span className="mb-1 text-xs text-muted">/ 100</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-50">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${qualification.intent.score}%` }} />
          </div>
        </div>
        <ul className="space-y-0.5 text-xs text-muted">
          {qualification.intent.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
        <p className="text-xs text-muted">
          判定規則：同意保位或 Demo 且至少 3 項通過為「合格」；表示再考慮、地區或預算不符為「培養」；要求停止聯絡為「不合格」。
        </p>
      </div>
    </div>
  );
}
