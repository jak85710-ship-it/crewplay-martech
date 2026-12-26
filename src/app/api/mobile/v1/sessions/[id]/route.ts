import { NextRequest } from "next/server";
import { CatalogUnavailableError, getBookingInfo, getCatalog } from "@/lib/crewplay/catalog";
import { mobileError, mobileJson, mobileOptions } from "@/lib/mobile/http";
import { parsePrefs, toDetailDto } from "@/lib/mobile/sessions";

export const dynamic = "force-dynamic";
export const OPTIONS = mobileOptions;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const { byId, updatedAt, stale } = await getCatalog();
    const team = byId.get(id);
    if (!team) return mobileError("找不到這個揪團，可能已從官網下架", 404);
    const info = await getBookingInfo(team.id);
    return mobileJson({
      session: toDetailDto(team, info, parsePrefs(request.nextUrl.searchParams)),
      updatedAt,
      stale,
    });
  } catch (err) {
    if (!(err instanceof CatalogUnavailableError)) console.error("mobile session failed", err);
    return mobileError("暫時無法取得 CrewPlay 官網的揪團資料，請稍後再試", 503);
  }
}
