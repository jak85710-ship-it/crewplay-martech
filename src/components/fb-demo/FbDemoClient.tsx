"use client";

import { useState } from "react";
import { FlaskConical, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { CampaignStep } from "@/components/fb-demo/CampaignStep";
import { ChatStep } from "@/components/fb-demo/ChatStep";
import { QualifyStep } from "@/components/fb-demo/QualifyStep";
import { ConvertStep } from "@/components/fb-demo/ConvertStep";
import type {
  ChatMessage,
  ConversionEventType,
  MessengerResponse,
  PostComment,
  PublishResponse,
} from "@/lib/fb-demo/types";

const STEPS = [
  { id: 1, title: "觸達", desc: "FB 貼文／廣告" },
  { id: 2, title: "AI 對話", desc: "自動回覆與引導" },
  { id: 3, title: "資格篩選", desc: "合格／培養／排除" },
  { id: 4, title: "轉換追蹤", desc: "漏斗到成交" },
] as const;

export function FbDemoClient() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [published, setPublished] = useState<PublishResponse | null>(null);
  const [lead, setLead] = useState<PostComment | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [turn, setTurn] = useState<MessengerResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<ConversionEventType[]>([]);
  const [scriptIndex, setScriptIndex] = useState(0);

  const ctaUrl = messages.find((m) => m.cta)?.cta?.url ?? null;

  const send = async (
    text: string,
    base: ChatMessage[],
    target: PostComment,
    campaign: PublishResponse,
    nextIndex: number
  ) => {
    const withLead: ChatMessage[] = [...base, { role: "lead", text }];
    setMessages(withLead);
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/fb-demo/messenger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadName: target.authorName,
          senderId: target.authorId,
          context: {
            postId: campaign.post.postId,
            persona: campaign.campaign.persona,
            sport: campaign.campaign.sport,
            city: campaign.campaign.city,
          },
          messages: withLead,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "回覆失敗");
      setMessages([...withLead, (data as MessengerResponse).reply]);
      setTurn(data as MessengerResponse);
      setScriptIndex(nextIndex);
    } catch (err) {
      setError(err instanceof Error ? err.message : "回覆失敗");
    } finally {
      setLoading(false);
    }
  };

  const openChat = (comment: PostComment) => {
    if (!published) return;
    setLead(comment);
    setMessages([]);
    setTurn(null);
    setEvents([]);
    setStep(2);
    void send(comment.script[0], [], comment, published, 1);
  };

  const reset = () => {
    setStep(1);
    setPublished(null);
    setLead(null);
    setMessages([]);
    setTurn(null);
    setEvents([]);
    setScriptIndex(0);
    setError(null);
  };

  const unlocked = (id: number) =>
    id === 1 || (id === 2 && published !== null) || (id > 2 && turn !== null);

  return (
    <>
      <header className="brand-hero rounded-xl p-6 text-white">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Facebook 獲客演示</h1>
          <Badge className="bg-white/20 text-white">MVP · 全程模擬</Badge>
          <Button size="sm" variant="secondary" className="ml-auto" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" />
            重新開始
          </Button>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-white/85">
          走完一輪：貼文／廣告觸達 → 留言與 Messenger 自動對話 → 資格篩選 → 點擊、試用、付費成交的轉換追蹤。
        </p>
        <p className="mt-3 flex items-center gap-2 text-xs text-white/80">
          <FlaskConical className="h-4 w-4" />
          不會連線 Facebook、Instagram 或 Google。所有貼文、廣告成效、留言與訊息都由 mock provider 產生。
        </p>
      </header>

      <nav className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {STEPS.map((s) => {
          const enabled = unlocked(s.id);
          return (
            <button
              key={s.id}
              type="button"
              disabled={!enabled}
              onClick={() => setStep(s.id)}
              className={cn(
                "rounded-xl border p-3 text-left transition-colors",
                step === s.id ? "border-brand-500 bg-brand-50" : "border-card-border bg-card",
                !enabled && "opacity-50"
              )}
            >
              <p className="text-xs text-muted">步驟 {s.id}</p>
              <p className="font-semibold">{s.title}</p>
              <p className="text-xs text-muted">{s.desc}</p>
            </button>
          );
        })}
      </nav>

      <section className="rounded-xl border border-card-border bg-card p-5">
        {step === 1 && (
          <CampaignStep
            published={published}
            activeCommentId={lead?.commentId ?? null}
            onPublished={setPublished}
            onOpenChat={openChat}
          />
        )}
        {step === 2 && (
          <ChatStep
            leadName={lead?.authorName ?? null}
            messages={messages}
            turn={turn}
            loading={loading}
            error={error}
            nextScriptLine={lead?.script[scriptIndex] ?? null}
            clickedCta={events.includes("click")}
            onSend={(text) =>
              lead &&
              published &&
              void send(text, messages, lead, published, scriptIndex + (text === lead.script[scriptIndex] ? 1 : 0))
            }
            onClickCta={() => setEvents((prev) => (prev.includes("click") ? prev : [...prev, "click"]))}
          />
        )}
        {step === 3 && <QualifyStep turn={turn} />}
        {step === 4 && (
          <ConvertStep
            published={published}
            turn={turn}
            leadName={lead?.authorName ?? null}
            ctaUrl={ctaUrl}
            events={events}
            onEvent={(type) => setEvents((prev) => (prev.includes(type) ? prev : [...prev, type]))}
          />
        )}

        <div className="mt-5 flex justify-between border-t border-card-border pt-3">
          <Button variant="ghost" size="sm" disabled={step === 1} onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}>
            上一步
          </Button>
          <Button size="sm" disabled={step === 4 || !unlocked(step + 1)} onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}>
            下一步
          </Button>
        </div>
      </section>
    </>
  );
}
