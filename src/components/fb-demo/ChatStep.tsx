"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Field";
import { cn } from "@/lib/utils";
import { LEVEL_LABEL, PERSONA_LABEL, SLOT_LABEL } from "@/lib/ai-acquisition/labels";
import type { BotStage, ChatMessage, MessengerResponse } from "@/lib/fb-demo/types";

const STAGE_LABEL: Record<BotStage, string> = {
  qualifying: "資格補問",
  recommending: "推薦與引導",
  closing: "引導成交",
  waitlist: "候補培養",
  closed: "停止觸達",
};

interface ChatStepProps {
  leadName: string | null;
  messages: ChatMessage[];
  turn: MessengerResponse | null;
  loading: boolean;
  error: string | null;
  nextScriptLine: string | null;
  clickedCta: boolean;
  onSend: (text: string) => void;
  onClickCta: () => void;
}

export function ChatStep({
  leadName,
  messages,
  turn,
  loading,
  error,
  nextScriptLine,
  clickedCta,
  onSend,
  onClickCta,
}: ChatStepProps) {
  const [draft, setDraft] = useState("");

  if (!leadName) {
    return <p className="text-sm text-muted">請先到「① 觸達」發布貼文，並在留言上按「開啟 Messenger 對話」。</p>;
  }

  const last = messages[messages.length - 1];
  const quickReplies = last?.role === "bot" ? last.quickReplies : undefined;
  const profile = turn?.profile;

  const submit = (text: string) => {
    if (!text.trim() || loading) return;
    onSend(text.trim());
    setDraft("");
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <div className="rounded-xl border border-card-border">
          <div className="flex items-center justify-between border-b border-card-border px-4 py-2.5">
            <p className="text-sm font-semibold">Messenger · {leadName}</p>
            <Badge color="#64748b">模擬對話</Badge>
          </div>

          <div className="max-h-[460px] space-y-3 overflow-y-auto p-4">
            {messages.map((m, i) => (
              <div key={i} className={cn("flex", m.role === "bot" ? "justify-end" : "justify-start")}>
                <div className="max-w-[80%] space-y-2">
                  <p
                    className={cn(
                      "whitespace-pre-line rounded-2xl px-3.5 py-2 text-sm",
                      m.role === "bot" ? "bg-brand-600 text-white" : "bg-slate-100 text-foreground"
                    )}
                  >
                    {m.text}
                  </p>
                  {m.cta && (
                    <Button
                      size="sm"
                      variant={clickedCta ? "ghost" : "secondary"}
                      disabled={clickedCta}
                      onClick={onClickCta}
                      className="w-full"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {clickedCta ? "已模擬點擊連結" : `模擬點擊：${m.cta.label}`}
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-end">
                <Loader2 className="h-4 w-4 animate-spin text-brand-500" />
              </div>
            )}
          </div>

          <div className="space-y-2 border-t border-card-border p-3">
            {quickReplies && (
              <div className="flex flex-wrap gap-2">
                {quickReplies.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={loading}
                    onClick={() => submit(q)}
                    className="rounded-full border border-brand-300 px-3 py-1 text-xs text-brand-800 hover:bg-brand-50 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                submit(draft);
              }}
            >
              <Input
                value={draft}
                maxLength={500}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`以「${leadName}」的身分輸入訊息`}
              />
              <Button type="submit" disabled={loading || !draft.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
            {nextScriptLine && (
              <Button size="sm" variant="ghost" disabled={loading} onClick={() => submit(nextScriptLine)}>
                送出腳本下一句：「{nextScriptLine}」
              </Button>
            )}
            {error && <p className="text-xs text-red-600">{error}</p>}
          </div>
        </div>
      </div>

      <aside className="space-y-3 rounded-xl border border-card-border p-4">
        <h3 className="font-semibold">AI 即時理解</h3>
        {profile && turn ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              <Badge color="#163356">{PERSONA_LABEL[profile.persona]}</Badge>
              {profile.sport && <Badge color="#0284c7">{profile.sport}</Badge>}
              {(profile.district || profile.city) && <Badge color="#0284c7">{profile.district ?? profile.city}</Badge>}
              {profile.level && <Badge color="#0284c7">{LEVEL_LABEL[profile.level]}</Badge>}
              {profile.days.map((d) => <Badge key={d} color="#0284c7">{d}</Badge>)}
              {profile.slots.map((s) => <Badge key={s} color="#0284c7">{SLOT_LABEL[s]}</Badge>)}
              {profile.budgetMax !== null && <Badge color="#0284c7">{profile.budgetMax} 元以內</Badge>}
              {profile.painPoints.map((p) => <Badge key={p} color="#d97706">{p}</Badge>)}
            </div>
            <p className="text-sm">
              對話階段：<span className="font-semibold">{turn.reply.stage ? STAGE_LABEL[turn.reply.stage] : "—"}</span>
            </p>
            <p className="text-sm">
              意圖分數：<span className="font-semibold">{turn.qualification.intent.score}</span> / 100
            </p>
            <p className="text-sm">
              資格判定：<span className="font-semibold">{turn.qualification.verdictLabel}</span>
            </p>
            <p className="text-xs text-muted">
              回覆經由 provider 模擬送出（訊息 ID：{turn.delivery.messageId}），未傳送到任何真實平台。
            </p>
          </>
        ) : (
          <p className="text-sm text-muted">等待第一則訊息…</p>
        )}
      </aside>
    </div>
  );
}
