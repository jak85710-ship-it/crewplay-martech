import { NextRequest } from "next/server";
import { AuthNotConfiguredError, getAuthUser, signBlob } from "@/lib/mobile/auth";
import { CALLBACK_PATH, publicOrigin, sha256, type ReturnTarget } from "@/lib/mobile/line-flow";
import { getLineLoginProvider, newNonce } from "@/lib/mobile/line-login";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

export const OPTIONS = mobileOptions;

/**
 * Starts LINE Login. The app sends a random `verifier` and keeps it; only its hash goes
 * into the flow, and the login ticket can only be redeemed with the original verifier.
 * With a bearer token the result links LINE to that account instead of signing in.
 */
export async function POST(request: NextRequest) {
  const provider = getLineLoginProvider();
  if (!provider) return mobileError("LINE 登入尚未開通", 503);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const verifier = typeof body?.verifier === "string" ? body.verifier : "";
  const target: ReturnTarget = body?.target === "native" ? "native" : "web";
  if (verifier.length < 32 || verifier.length > 128) return mobileError("缺少驗證資料");

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`line-start:${ip}`, 20)) return mobileError("操作太頻繁，請稍後再試", 429);

  let linkUserId: string | null = null;
  if (request.headers.get("authorization")) {
    try {
      const user = await getAuthUser(request);
      if (!user) return mobileError("請先登入", 401);
      linkUserId = user.id;
    } catch (err) {
      console.error("line start auth failed", err);
      return mobileError(err instanceof AuthNotConfiguredError ? "帳號服務尚未設定完成" : "帳號服務暫時無法使用", 503);
    }
  }

  try {
    const nonce = newNonce();
    const state = signBlob("line-state", { nonce, cv: sha256(verifier), target, link: linkUserId }, 10 * 60_000);
    const redirectUri = `${publicOrigin(request)}${CALLBACK_PATH}`;
    return mobileJson({ url: provider.authorizeUrl({ state, nonce, redirectUri }), provider: provider.name });
  } catch (err) {
    console.error("line start failed", err);
    return mobileError("帳號服務尚未設定完成", 503);
  }
}
