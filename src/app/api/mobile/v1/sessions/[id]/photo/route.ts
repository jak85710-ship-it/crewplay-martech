import { NextRequest, NextResponse } from "next/server";
import { getCatalog } from "@/lib/crewplay/catalog";
import { mobileError } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";

/** Build 1.0.0 prefixes photo paths with the API address, so it reaches the team's photo through this redirect. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photo = await getCatalog()
    .then(({ byId }) => byId.get(id)?.photo ?? null)
    .catch(() => null);
  if (!photo) return mobileError("沒有照片", 404);
  return NextResponse.redirect(photo, { status: 302, headers: { "Cache-Control": "public, max-age=3600" } });
}
