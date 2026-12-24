import { NextRequest } from "next/server";
import { getAccountStore } from "@/lib/mobile/accounts";
import { issueToken, publicAccount, readBlob } from "@/lib/mobile/auth";
import { sha256 } from "@/lib/mobile/line-flow";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

export const OPTIONS = mobileOptions;

/** Redeems the ticket from the LINE callback. Needs the verifier that only the starting app holds. */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const ticketText = typeof body?.ticket === "string" ? body.ticket : "";
  const verifier = typeof body?.verifier === "string" ? body.verifier : "";

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`line-exchange:${ip}`, 20)) return mobileError("操作太頻繁，請稍後再試", 429);

  try {
    const ticket = readBlob<{ uid: string; cv: string }>("line-ticket", ticketText);
    if (!ticket || !verifier || sha256(verifier) !== ticket.cv) {
      return mobileError("登入已逾時，請重新登入", 401);
    }
    const user = await getAccountStore().findById(ticket.uid);
    if (!user) return mobileError("登入已逾時，請重新登入", 401);
    return mobileJson({ token: issueToken(user.id), account: publicAccount(user), profile: user.profile });
  } catch (err) {
    console.error("line exchange failed", err);
    return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
  }
}
