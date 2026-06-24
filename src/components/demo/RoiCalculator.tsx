"use client";

import { useMemo, useState } from "react";
import { Calculator, TrendingUp, Clock } from "lucide-react";

interface RoiCalculatorProps {
  venueName?: string;
  defaultSlotPrice?: number;
}

export function RoiCalculator({
  venueName,
  defaultSlotPrice = 800,
}: RoiCalculatorProps) {
  const [idleSlots, setIdleSlots] = useState(6);
  const [slotPrice, setSlotPrice] = useState(defaultSlotPrice);
  const [reconcileHours, setReconcileHours] = useState(3);

  const result = useMemo(() => {
    const extraRevenue = idleSlots * slotPrice * 4;
    const savedHours = reconcileHours * 4;
    const hourlyValue = 500;
    const totalBenefit = extraRevenue + savedHours * hourlyValue;
    return { extraRevenue, savedHours, totalBenefit };
  }, [idleSlots, slotPrice, reconcileHours]);

  return (
    <div className="rounded-xl border border-card-border bg-card p-6">
      <div className="mb-4 flex items-center gap-2">
        <Calculator className="h-5 w-5 text-brand-500" />
        <h3 className="font-semibold">
          痛點對比計算機
          {venueName && (
            <span className="ml-2 text-sm font-normal text-muted">
              — {venueName}
            </span>
          )}
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="space-y-1">
          <span className="text-xs text-muted">每週閒置時段（場）</span>
          <input
            type="range"
            min={0}
            max={20}
            value={idleSlots}
            onChange={(e) => setIdleSlots(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <span className="text-sm font-medium">{idleSlots} 場/週</span>
        </label>

        <label className="space-y-1">
          <span className="text-xs text-muted">每場平均費用（NT$）</span>
          <input
            type="number"
            min={0}
            step={100}
            value={slotPrice}
            onChange={(e) => setSlotPrice(Number(e.target.value))}
            className="w-full rounded-lg border border-card-border bg-background px-3 py-2 text-sm"
          />
        </label>

        <label className="space-y-1">
          <span className="text-xs text-muted">每週人工對帳（小時）</span>
          <input
            type="range"
            min={0}
            max={10}
            step={0.5}
            value={reconcileHours}
            onChange={(e) => setReconcileHours(Number(e.target.value))}
            className="w-full accent-brand-500"
          />
          <span className="text-sm font-medium">{reconcileHours} 小時/週</span>
        </label>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-brand-500/10 p-4">
          <div className="flex items-center gap-2 text-brand-500">
            <TrendingUp className="h-4 w-4" />
            <span className="text-xs font-medium">每月增加營收</span>
          </div>
          <p className="mt-1 text-2xl font-bold">
            NT$ {result.extraRevenue.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg bg-brand-900/30 p-4">
          <div className="flex items-center gap-2 text-brand-600">
            <Clock className="h-4 w-4" />
            <span className="text-xs font-medium">每月省下工時</span>
          </div>
          <p className="mt-1 text-2xl font-bold">{result.savedHours} 小時</p>
        </div>
        <div className="rounded-lg border border-brand-500/30 p-4">
          <span className="text-xs font-medium text-muted">綜合效益估算</span>
          <p className="mt-1 text-2xl font-bold text-brand-500">
            NT$ {result.totalBenefit.toLocaleString()}
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs text-muted">
        * 估算公式：閒置時段 × 場費 × 4 週 + 對帳工時 × 4 週 × NT$500/時
      </p>
    </div>
  );
}
