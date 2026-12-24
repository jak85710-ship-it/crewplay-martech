import { NextRequest, NextResponse } from "next/server";
import { runBot } from "@/lib/fb-demo/bot";
import { getFacebookProvider } from "@/lib/fb-demo/provider";
import type { BotContext, ChatMessage } from "@/lib/fb-demo/types";
import { PERSONAS, SPORTS } from "@/lib/fb-demo/validate";
import type { Persona, Sport } from "@/lib/ai-acquisition/types";

const MAX_MESSAGES = 40;
const MAX_TEXT = 500;

function parseMessages(value: unknown): ChatMessage[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > MAX_MESSAGES) {
    return null;
  }
  const parsed: ChatMessage[] = [];
  for (const item of value) {
    const m = item as Partial<ChatMessage>;
    if ((m.role !== "lead" && m.role !== "bot") || typeof m.text !== "string" || m.text.length > MAX_TEXT) {
      return null;
    }
    parsed.push({
      role: m.role,
      text: m.text,
      stage: m.stage,
      asked: m.asked,
    });
  }
  return parsed[parsed.length - 1].role === "lead" ? parsed : null;
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const ctx = (body?.context ?? {}) as Record<string, unknown>;
  const messages = parseMessages(body?.messages);

  if (
    !messages ||
    !PERSONAS.includes(ctx.persona as Persona) ||
    !SPORTS.includes(ctx.sport as Sport) ||
    typeof ctx.city !== "string" ||
    typeof ctx.postId !== "string"
  ) {
    return NextResponse.json({ error: "請求格式錯誤" }, { status: 400 });
  }

  const context: BotContext = {
    postId: ctx.postId,
    persona: ctx.persona as Persona,
    sport: ctx.sport as Sport,
    city: ctx.city,
    leadName: typeof body?.leadName === "string" ? body.leadName.slice(0, 30) : "朋友",
  };

  try {
    const turn = runBot(messages, context);
    const delivery = await getFacebookProvider().sendMessage({
      recipientId: typeof body?.senderId === "string" ? body.senderId : "mock_user",
      text: turn.reply.text,
    });
    return NextResponse.json({ ...turn, delivery });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "回覆失敗" },
      { status: 500 }
    );
  }
}
