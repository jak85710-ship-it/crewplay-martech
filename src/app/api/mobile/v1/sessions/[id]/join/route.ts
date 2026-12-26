import { NextRequest } from "next/server";
import { getCatalog } from "@/lib/crewplay/catalog";
import { bookingUrl } from "@/lib/crewplay/source";
import { mobileError, mobileJson, mobileOptions } from "@/lib/mobile/http";

export const dynamic = "force-dynamic";
export const OPTIONS = mobileOptions;

/**
 * Bookings are made on the official site, which this server cannot write to. Build 1.0.0 still posts its in-app form
 * here; it shows `error` as is, so answer with where to book instead of confirming something nobody would receive.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const catalog = await getCatalog().catch(() => null);
  if (!catalog) return mobileError("暫時無法取得 CrewPlay 官網的揪團資料，請稍後再試", 503);
  const team = catalog.byId.get(id);
  if (!team) return mobileError("找不到這個揪團，可能已從官網下架", 404);
  const url = bookingUrl(team.id);
  return mobileJson(
    { error: `報名尚未送出。這一團要到 CrewPlay 官網報名：${url}（更新 App 後可以直接開啟）`, bookingUrl: url },
    409
  );
}
