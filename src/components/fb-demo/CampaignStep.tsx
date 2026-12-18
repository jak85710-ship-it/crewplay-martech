"use client";

import { useState } from "react";
import { Loader2, MessageCircle, Sparkles, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Field, Input, Select } from "@/components/ui/Field";
import { PERSONA_LABEL } from "@/lib/ai-acquisition/labels";
import { PERSONAS, SPORTS } from "@/lib/fb-demo/validate";
import type {
  CampaignCopy,
  CampaignInput,
  PostComment,
  PublishResponse,
} from "@/lib/fb-demo/types";

const CITIES = ["台北市", "新北市", "桃園市", "台中市", "高雄市"];

interface CampaignStepProps {
  published: PublishResponse | null;
  activeCommentId: string | null;
  onPublished: (result: PublishResponse) => void;
  onOpenChat: (comment: PostComment) => void;
}

export function CampaignStep({
  published,
  activeCommentId,
  onPublished,
  onOpenChat,
}: CampaignStepProps) {
  const [form, setForm] = useState<CampaignInput>({
    persona: "player",
    sport: "羽球",
    city: "新北市",
    dailyBudget: 500,
    durationDays: 7,
  });
  const [copy, setCopy] = useState<CampaignCopy | null>(null);
  const [variant, setVariant] = useState<"A" | "B">("A");
  const [busy, setBusy] = useState<"copy" | "publish" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const call = async <T,>(path: string, body: unknown): Promise<T> => {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "請求失敗");
    return data as T;
  };

  const generate = async () => {
    setBusy("copy");
    setError(null);
    try {
      const data = await call<{ copy: CampaignCopy }>("/api/fb-demo/copy", form);
      setCopy(data.copy);
      setVariant("A");
    } catch (err) {
      setError(err instanceof Error ? err.message : "產生失敗");
    } finally {
      setBusy(null);
    }
  };

  const publish = async () => {
    if (!copy) return;
    setBusy("publish");
    setError(null);
    try {
      const message = copy.postVariants.find((v) => v.label === variant)!.text;
      onPublished(await call<PublishResponse>("/api/fb-demo/publish", { ...form, message }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "發布失敗");
    } finally {
      setBusy(null);
    }
  };

  const set = <K extends keyof CampaignInput>(key: K, value: CampaignInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Field label="目標對象">
          <Select value={form.persona} onChange={(e) => set("persona", e.target.value as CampaignInput["persona"])}>
            {PERSONAS.map((p) => (
              <option key={p} value={p}>{PERSONA_LABEL[p]}</option>
            ))}
          </Select>
        </Field>
        <Field label="運動">
          <Select value={form.sport} onChange={(e) => set("sport", e.target.value as CampaignInput["sport"])}>
            {SPORTS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </Select>
        </Field>
        <Field label="地區">
          <Select value={form.city} onChange={(e) => set("city", e.target.value)}>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="每日預算 (NT$)">
          <Input type="number" min={100} max={50000} step={100} value={form.dailyBudget} onChange={(e) => set("dailyBudget", Number(e.target.value))} />
        </Field>
        <Field label="天數">
          <Input type="number" min={1} max={30} value={form.durationDays} onChange={(e) => set("durationDays", Number(e.target.value))} />
        </Field>
      </div>

      <Button onClick={generate} disabled={busy !== null}>
        {busy === "copy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
        AI 產生貼文與廣告
      </Button>
      {error && <p className="text-sm text-red-600">{error}</p>}

      {copy && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="space-y-2">
            <h3 className="font-semibold">貼文文案（選一版發布）</h3>
            {copy.postVariants.map((v) => (
              <label
                key={v.label}
                className={`block cursor-pointer rounded-lg border p-3 text-sm ${variant === v.label ? "border-brand-500 bg-brand-50" : "border-card-border"}`}
              >
                <input
                  type="radio"
                  name="variant"
                  className="mr-2"
                  checked={variant === v.label}
                  onChange={() => setVariant(v.label)}
                  disabled={published !== null}
                />
                <span className="font-semibold">版本 {v.label}</span>
                <p className="mt-1">{v.text}</p>
              </label>
            ))}
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold">廣告素材與受眾（模擬）</h3>
            <div className="overflow-hidden rounded-lg border border-card-border">
              <div className="bg-brand-50 p-3 text-sm">{copy.ad.primaryText}</div>
              <div className="flex items-center justify-between gap-2 border-t border-card-border p-3">
                <p className="font-semibold">{copy.ad.headline}</p>
                <span className="shrink-0 rounded bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                  {copy.ad.callToAction}
                </span>
              </div>
            </div>
            <ul className="space-y-0.5 text-xs text-muted">
              <li>廣告目標：訊息對話（Click-to-Messenger）</li>
              <li>受眾：{copy.ad.audience.locations.join("、")}，{copy.ad.audience.ageMin}–{copy.ad.audience.ageMax} 歲</li>
              <li>興趣：{copy.ad.audience.interests.join("、")}</li>
              <li>版位：{copy.ad.placements.join("、")}</li>
            </ul>
            <Button onClick={publish} disabled={busy !== null || published !== null}>
              {busy === "publish" && <Loader2 className="h-4 w-4 animate-spin" />}
              {published ? "已模擬發布" : "模擬發布貼文與廣告"}
            </Button>
          </div>
        </div>
      )}

      {published && (
        <div className="space-y-4 border-t border-card-border pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">投放成效（模擬）</h3>
            <Badge color="#64748b">provider: {published.provider}</Badge>
            <span className="text-xs text-muted">貼文 ID：{published.post.postId}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            {[
              ["花費", `NT$ ${published.insights.spend.toLocaleString()}`],
              ["曝光", published.insights.impressions.toLocaleString()],
              ["觸及", published.insights.reach.toLocaleString()],
              ["點擊", published.insights.clicks.toLocaleString()],
              ["互動", published.insights.reactions.toLocaleString()],
              ["留言", published.insights.comments.toLocaleString()],
              ["Messenger 對話", published.insights.messagingConversations.toLocaleString()],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-card-border p-3">
                <p className="text-xs text-muted">{label}</p>
                <p className="text-lg font-bold text-brand-900">{value}</p>
              </div>
            ))}
          </div>

          <h3 className="font-semibold">貼文留言與 AI 公開回覆</h3>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {published.comments.map((comment) => (
              <article
                key={comment.commentId}
                className={`space-y-2 rounded-lg border p-3 ${activeCommentId === comment.commentId ? "border-brand-500 bg-brand-50" : "border-card-border"}`}
              >
                <div className="flex items-start gap-2 text-sm">
                  <ThumbsUp className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                  <div>
                    <p className="font-semibold">{comment.authorName}</p>
                    <p>{comment.text}</p>
                  </div>
                </div>
                <p className="ml-6 rounded-md bg-brand-50 p-2 text-xs">
                  <span className="font-semibold text-brand-800">CrewPlay AI 回覆：</span>
                  {comment.aiReply}
                </p>
                <Button size="sm" variant="secondary" className="ml-6" onClick={() => onOpenChat(comment)}>
                  <MessageCircle className="h-3.5 w-3.5" />
                  {activeCommentId === comment.commentId ? "重新開始對話" : "開啟 Messenger 對話"}
                </Button>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
