import { NextRequest } from "next/server";
import { getAccountStore, LineAlreadyLinkedError } from "@/lib/mobile/accounts";
import { AuthNotConfiguredError, getAuthUser, issueToken, publicAccount } from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";
import { LINE_LINKED_ELSEWHERE, resolveLineAccount } from "@/lib/mobile/line-account";
import { getLineLoginProvider, LineTokenError, type LineIdentity } from "@/lib/mobile/line-login";

export const OPTIONS = mobileOptions;

/**
 * Signs in with the ID token that LINE's native SDK gave the app. Only what LINE confirms about
 * the token is used, never a user id or profile sent by the app. With a bearer token the result
 * links LINE to that account instead of signing in.
 */
export async function POST(request: NextRequest) {
  const provider = getLineLoginProvider();
  if (!provider) return mobileError("LINE 登入尚未開通", 503);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const idToken = typeof body?.idToken === "string" ? body.idToken : "";
  const nonce = typeof body?.nonce === "string" ? body.nonce : "";
  if (!idToken || idToken.length > 4096 || !nonce || nonce.length > 256) return mobileError("缺少驗證資料");

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`line-native:${ip}`, 20)) return mobileError("操作太頻繁，請稍後再試", 429);

  let linkUserId: string | null = null;
  if (request.headers.get("authorization")) {
    try {
      const user = await getAuthUser(request);
      if (!user) return mobileError("請先登入", 401);
      linkUserId = user.id;
    } catch (err) {
      console.error("line native auth failed", err);
      return mobileError(err instanceof AuthNotConfiguredError ? "帳號服務尚未設定完成" : "帳號服務暫時無法使用", 503);
    }
  }

  let identity: LineIdentity;
  try {
    identity = await provider.verifyIdToken({ idToken, nonce });
  } catch (err) {
    // Not a 401: the app signs the user out on a 401, and a bad LINE token says nothing about their session.
    if (err instanceof LineTokenError) return mobileError("LINE 登入驗證失敗，請再試一次", 400);
    console.error("line id token verification failed", err);
    return mobileError("無法連線到 LINE，請稍後再試", 503);
  }

  try {
    const user = await getAccountStore().findById(await resolveLineAccount(identity, linkUserId));
    if (!user) return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
    return mobileJson({ token: issueToken(user.id), account: publicAccount(user), profile: user.profile });
  } catch (err) {
    if (err instanceof LineAlreadyLinkedError) return mobileError(LINE_LINKED_ELSEWHERE, 409);
    console.error("line native login failed", err);
    return mobileError(err instanceof AuthNotConfiguredError ? "帳號服務尚未設定完成" : "帳號服務暫時無法使用，請稍後再試", 503);
  }
}
