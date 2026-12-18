import { FUNNEL_STEPS, MOCK_CHANNELS } from "./mock-data";
import type { ChannelId, FunnelStep } from "./types";

export interface FunnelRow {
  id: FunnelStep;
  label: string;
  count: number;
  rateFromPrev: number | null;
}

export interface ChannelRow {
  id: ChannelId;
  label: string;
  reached: number;
  paid: number;
  captureRate: number;
  paidRate: number;
  cac: number | null;
  includesDemo: boolean;
}

const STEP_ORDER = FUNNEL_STEPS.map((s) => s.id);

export function computeFunnel(
  demoChannel: ChannelId,
  demoSteps: FunnelStep[]
): { funnel: FunnelRow[]; channels: ChannelRow[] } {
  const channels = MOCK_CHANNELS.map((ch) => {
    const steps = { ...ch.steps };
    if (ch.id === demoChannel) {
      for (const step of demoSteps) steps[step] += 1;
    }
    return { ...ch, steps };
  });

  const totals = Object.fromEntries(
    STEP_ORDER.map((step) => [
      step,
      channels.reduce((sum, ch) => sum + ch.steps[step], 0),
    ])
  ) as Record<FunnelStep, number>;

  const funnel: FunnelRow[] = FUNNEL_STEPS.map((step, i) => {
    const prev = i === 0 ? null : totals[STEP_ORDER[i - 1]];
    return {
      id: step.id,
      label: step.label,
      count: totals[step.id],
      rateFromPrev: prev ? totals[step.id] / prev : null,
    };
  });

  const channelRows: ChannelRow[] = channels.map((ch) => ({
    id: ch.id,
    label: ch.label,
    reached: ch.steps.reached,
    paid: ch.steps.paid,
    captureRate: ch.steps.captured / ch.steps.reached,
    paidRate: ch.steps.paid / ch.steps.captured,
    cac: ch.steps.paid > 0 ? Math.round(ch.costTwd / ch.steps.paid) : null,
    includesDemo: ch.id === demoChannel && demoSteps.length > 0,
  }));

  return { funnel, channels: channelRows };
}
