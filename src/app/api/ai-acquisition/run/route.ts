import { NextRequest, NextResponse } from "next/server";
import { runPipeline } from "@/lib/ai-acquisition/run-pipeline";

const MAX_TEXT_LENGTH = 1000;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "請傳送 JSON" }, { status: 400 });
  }

  const { text, contact } = (body ?? {}) as {
    text?: unknown;
    contact?: unknown;
  };

  if (typeof text !== "string" || !text.trim()) {
    return NextResponse.json({ error: "text 為必填" }, { status: 400 });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json(
      { error: `text 不可超過 ${MAX_TEXT_LENGTH} 字` },
      { status: 400 }
    );
  }

  const result = runPipeline({
    text,
    contact: typeof contact === "string" ? contact : undefined,
  });
  return NextResponse.json(result);
}
