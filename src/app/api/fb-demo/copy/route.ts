import { NextRequest, NextResponse } from "next/server";
import { generateCampaignCopy } from "@/lib/fb-demo/copy";
import { parseCampaignInput } from "@/lib/fb-demo/validate";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const input = parseCampaignInput(body);
  if (typeof input === "string") {
    return NextResponse.json({ error: input }, { status: 400 });
  }
  return NextResponse.json({ input, copy: generateCampaignCopy(input) });
}
