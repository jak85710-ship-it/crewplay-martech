import { NextRequest } from "next/server";
import { mobileError, mobileJson, mobileOptions } from "@/lib/mobile/http";
import { getSession, parsePrefs } from "@/lib/mobile/sessions";

export const OPTIONS = mobileOptions;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = getSession(id, parsePrefs(request.nextUrl.searchParams));
  if (!session) return mobileError("找不到這個球局", 404);
  return mobileJson({ session });
}
