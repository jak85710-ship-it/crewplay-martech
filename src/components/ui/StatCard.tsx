import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  accent?: "sky" | "navy" | "deep";
}

const accentStyles = {
  sky: "text-brand-500 bg-brand-50",
  navy: "text-brand-700 bg-brand-100",
  deep: "text-brand-800 bg-brand-50",
};

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  accent = "sky",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-card-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted">{label}</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-brand-900">
            {value}
          </p>
          {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
        </div>
        <div className={cn("rounded-lg p-2.5", accentStyles[accent])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
