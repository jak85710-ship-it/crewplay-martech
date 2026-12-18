"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { StageOverview } from "@/components/acquisition/StageOverview";
import { OutreachPanel } from "@/components/acquisition/OutreachPanel";
import { CoreDemo } from "@/components/acquisition/CoreDemo";
import { FunnelPanel } from "@/components/acquisition/FunnelPanel";
import { RetentionPanel } from "@/components/acquisition/RetentionPanel";
import type { ChannelId, FunnelStep } from "@/lib/ai-acquisition/types";

export function AcquisitionPageClient() {
  const [channel, setChannel] = useState<ChannelId>("line_oa");
  const [demoSteps, setDemoSteps] = useState<FunnelStep[]>([]);

  return (
    <>
      <header className="brand-hero rounded-xl p-6 text-white">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">AI 獲客系統</h1>
          <Badge className="bg-white/20 text-white">實驗版 MVP</Badge>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-white/85">
          從觸達、興趣捕捉、個人化推薦、自動跟進、轉換追蹤到留存經營的完整流程。
          核心環節（②③④）可實際操作，其餘為輕量示範。
        </p>
        <p className="mt-3 flex items-center gap-2 text-xs text-white/80">
          <FlaskConical className="h-4 w-4" />
          所有外部平台（Facebook、Instagram、LINE）與數據皆為模擬，不會發送任何真實訊息。
        </p>
      </header>

      <StageOverview />
      <OutreachPanel />
      <CoreDemo
        channel={channel}
        onChannelChange={(next) => {
          setChannel(next);
          setDemoSteps([]);
        }}
        onFunnelStep={(step) =>
          setDemoSteps((prev) => (prev.includes(step) ? prev : [...prev, step]))
        }
        onReset={() => setDemoSteps([])}
        demoSteps={demoSteps}
      />
      <FunnelPanel channel={channel} demoSteps={demoSteps} />
      <RetentionPanel />
    </>
  );
}
