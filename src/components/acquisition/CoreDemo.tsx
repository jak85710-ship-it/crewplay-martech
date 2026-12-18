"use client";

import { useState } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL, PERSONA_LABEL, SLOT_LABEL } from "@/lib/ai-acquisition/labels";
import { MOCK_CHANNELS } from "@/lib/ai-acquisition/mock-data";
import type {
  ChannelId,
  FunnelStep,
  IntentLabel,
  PipelineResult,
  ProfileField,
} from "@/lib/ai-acquisition/types";

const SAMPLES = [
  {
    label: "球友：板橋羽球",
    text: "我住板橋，這週三晚上想找中階羽球局，預算 200 元以內",
  },
  {
    label: "團主：缺人與放鴿子",
    text: "我是羽球團主，每週臨時缺人又常有人放鴿子，收費對帳也很花時間，在台北",
  },
  {
    label: "場館：空檔難填",
    text: "我經營新莊的桌球館，平日白天空檔很多，訂不滿，每個月對帳也很麻煩",
  },
  {
    label: "資訊不足",
    text: "想找人一起打球",
  },
];

const INTENT_STYLE: Record<IntentLabel, { label: string; color: string }> = {
  hot: { label: "高意圖", color: "#dc2626" },
  warm: { label: "中意圖", color: "#d97706" },
  cold: { label: "低意圖", color: "#64748b" },
};

const FIELD_LABEL: Record<ProfileField, string> = {
  persona: "身分",
  sport: "運動",
  level: "程度",
  location: "地區",
  time: "時段",
  budget: "預算",
  painPoints: "痛點",
  urgent: "急迫性",
};

interface CoreDemoProps {
  channel: ChannelId;
  demoSteps: FunnelStep[];
  onChannelChange: (channel: ChannelId) => void;
  onFunnelStep: (step: FunnelStep) => void;
  onReset: () => void;
}

const SIMULATED_EVENTS: { step: FunnelStep; label: string; requires: FunnelStep }[] = [
  { step: "replied", label: "模擬：用戶回覆", requires: "recommended" },
  { step: "trial", label: "模擬：開通試用", requires: "replied" },
  { step: "paid", label: "模擬：付費轉換", requires: "trial" },
];

export function CoreDemo({
  channel,
  demoSteps,
  onChannelChange,
  onFunnelStep,
  onReset,
}: CoreDemoProps) {
  const [text, setText] = useState(SAMPLES[0].text);
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [sent, setSent] = useState<Set<string>>(new Set());

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai-acquisition/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, contact }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "分析失敗");
      const next = data as PipelineResult;
      setResult(next);
      setSent(new Set());
      onReset();
      onFunnelStep("reached");
      onFunnelStep("captured");
      if (next.recommendations.length > 0) onFunnelStep("recommended");
    } catch (err) {
      setError(err instanceof Error ? err.message : "分析失敗");
    } finally {
      setLoading(false);
    }
  };

  const profile = result?.extraction.profile;

  return (
    <section className="space-y-4 rounded-xl border border-card-border bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">
          ②③④ 核心演示：偏好捕捉、個人化推薦、自動跟進
          <Badge color="#0284c7" className="ml-2 align-middle">可實際操作</Badge>
        </h2>
        <p className="text-sm text-muted">
          輸入一段自然語言，系統會抽取偏好、評分意圖、推薦並產生跟進訊息序列（規則式模擬 AI，離線可跑）。
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {SAMPLES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => setText(sample.text)}
            className="rounded-full border border-card-border bg-brand-50 px-3 py-1 text-xs text-brand-800 hover:bg-brand-100"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <Field label="用戶輸入" className="md:col-span-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1000}
            placeholder="例如：我住板橋，週三晚上想找中階羽球局，預算 200 元以內"
          />
        </Field>
        <Field label="來源管道（模擬）">
          <Select
            value={channel}
            onChange={(e) => onChannelChange(e.target.value as ChannelId)}
          >
            {MOCK_CHANNELS.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="聯絡方式（選填，會提高意圖分數）">
          <Input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            placeholder="LINE ID 或電話"
          />
        </Field>
        <div className="flex items-end">
          <Button onClick={run} disabled={loading || !text.trim()} className="w-full">
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            執行 AI 獲客流程
          </Button>
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && profile && (
        <div className="space-y-4 border-t border-card-border pt-4">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="space-y-3 rounded-lg border border-card-border p-4">
              <h3 className="font-semibold">② 偏好抽取</h3>
              <div className="flex flex-wrap gap-1.5">
                <Badge color="#163356">{PERSONA_LABEL[profile.persona]}</Badge>
                {profile.sport && <Badge color="#0284c7">{profile.sport}</Badge>}
                {profile.level && <Badge color="#0284c7">{LEVEL_LABEL[profile.level]}</Badge>}
                {(profile.district || profile.city) && (
                  <Badge color="#0284c7">{profile.district ?? profile.city}</Badge>
                )}
                {profile.days.map((d) => (
                  <Badge key={d} color="#0284c7">{d}</Badge>
                ))}
                {profile.slots.map((s) => (
                  <Badge key={s} color="#0284c7">{SLOT_LABEL[s]}</Badge>
                ))}
                {profile.budgetMax !== null && (
                  <Badge color="#0284c7">{profile.budgetMax} 元以內</Badge>
                )}
                {profile.painPoints.map((p) => (
                  <Badge key={p} color="#d97706">{p}</Badge>
                ))}
                {profile.urgent && <Badge color="#dc2626">急迫</Badge>}
              </div>
              <ul className="space-y-0.5 text-xs text-muted">
                {Object.entries(result.extraction.evidence).map(([field, hits]) => (
                  <li key={field}>
                    {FIELD_LABEL[field as ProfileField]}：
                    {(hits ?? []).map((h) => `「${h}」`).join(" ")}
                  </li>
                ))}
              </ul>
              {result.extraction.nextQuestion && (
                <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                  AI 補問：{result.extraction.nextQuestion}
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-card-border p-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">② 意圖評分</h3>
                <Badge color={INTENT_STYLE[result.intent.label].color}>
                  {INTENT_STYLE[result.intent.label].label}
                </Badge>
              </div>
              <div>
                <div className="flex items-end gap-1">
                  <span className="text-3xl font-bold text-brand-900">{result.intent.score}</span>
                  <span className="mb-1 text-xs text-muted">/ 100</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-50">
                  <div
                    className="h-full rounded-full bg-brand-500"
                    style={{ width: `${result.intent.score}%` }}
                  />
                </div>
              </div>
              <ul className="space-y-0.5 text-xs text-muted">
                {result.intent.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <p className="text-xs font-medium">建議動作：{result.intent.suggestedAction}</p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">
              ③ {profile.persona === "player" ? "球局推薦" : "功能方案推薦"}
            </h3>
            {result.recommendations.length === 0 ? (
              <p className="text-sm text-muted">目前沒有符合條件的球局，已改為候補登記。</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                {result.recommendations.map((rec, index) => (
                  <article key={rec.id} className="rounded-lg border border-card-border p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted">Top {index + 1}</span>
                      <Badge color="#0284c7">匹配 {rec.score}</Badge>
                    </div>
                    <h4 className="mt-1 font-semibold">{rec.title}</h4>
                    <p className="text-xs text-muted">{rec.subtitle}</p>
                    <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs">
                      {rec.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">④ 自動跟進序列（草稿）</h3>
            <div className="space-y-2">
              {result.followUps.map((msg) => {
                const isSent = sent.has(msg.id);
                return (
                  <article key={msg.id} className="rounded-lg border border-card-border p-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge color="#163356">{msg.sendAtLabel}</Badge>
                      <span className="text-muted">{msg.trigger}</span>
                      <span className="text-muted">· {msg.channel}</span>
                      {msg.needsHumanReview && <Badge color="#d97706">需真人審核</Badge>}
                      <Button
                        size="sm"
                        variant={isSent ? "ghost" : "secondary"}
                        disabled={isSent}
                        className="ml-auto"
                        onClick={() => setSent((prev) => new Set(prev).add(msg.id))}
                      >
                        <Send className="h-3.5 w-3.5" />
                        {isSent ? "已模擬發送" : "模擬發送"}
                      </Button>
                    </div>
                    <p
                      className={cn(
                        "mt-2 whitespace-pre-line rounded-md bg-brand-50 p-2.5 text-sm",
                        isSent && "opacity-70"
                      )}
                    >
                      {msg.body}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-dashed border-card-border p-3">
            <p className="text-xs text-muted">
              ⑤ 模擬用戶後續行為，下方轉換漏斗會即時更新：
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SIMULATED_EVENTS.map((event) => {
                const done = demoSteps.includes(event.step);
                const unlocked = demoSteps.includes(event.requires);
                return (
                  <Button
                    key={event.step}
                    size="sm"
                    variant="secondary"
                    disabled={done || !unlocked}
                    onClick={() => onFunnelStep(event.step)}
                  >
                    {done ? "已完成：" : ""}
                    {event.label}
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
