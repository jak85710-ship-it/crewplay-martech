import { NextRequest } from "next/server";
import { AppleAlreadyLinkedError, getAccountStore } from "@/lib/mobile/accounts";
import { AppleTokenError, appleKeyConfig, exchangeAppleAuthorizationCode, verifyAppleIdentityToken } from "@/lib/mobile/apple-login";
import { AuthNotConfiguredError, issueToken, publicAccount } from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

export const OPTIONS = mobileOptions;

const cleanName = (value: unknown) => {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, 40);
};

/**
 * Signs in (or creates) a player from a Sign in with Apple identity token.
 * Accounts are matched only on Apple's stable user id, never on email, because
 * Apple can hand out a private relay address.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const identityToken = typeof body?.identityToken === "string" ? body.identityToken : "";
  if (!identityToken || identityToken.length > 4096) return mobileError("Apple 登入失敗，請再試一次", 400);

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`apple:${ip}`, 20)) return mobileError("嘗試次數過多，請稍後再試", 429);

  let sub: string;
  try {
    ({ sub } = await verifyAppleIdentityToken(identityToken));
  } catch (err) {
    if (err instanceof AppleTokenError) return mobileError("Apple 登入驗證失敗，請再試一次", 401);
    console.error("apple token verification failed", err);
    return mobileError("無法連線到 Apple，請稍後再試", 503);
  }

  try {
    const store = getAccountStore();
    let user = await store.findByAppleId(sub);
    if (!user) {
      try {
        user = await store.create({ appleUserId: sub, name: cleanName(body?.fullName) || "CrewPlay 球友" });
      } catch (err) {
        if (!(err instanceof AppleAlreadyLinkedError)) throw err;
        user = await store.findByAppleId(sub);
      }
    }
    if (!user) return mobileError("帳號服務暫時無法使用，請稍後再試", 503);

    const code = typeof body?.authorizationCode === "string" ? body.authorizationCode : "";
    if (code && code.length <= 2048 && appleKeyConfig()) {
      try {
        const refreshToken = await exchangeAppleAuthorizationCode(code);
        if (refreshToken) await store.setAppleRefreshToken(user.id, refreshToken);
      } catch (err) {
        console.error("apple authorization code exchange failed", err);
      }
    }
    return mobileJson({ token: issueToken(user.id), account: publicAccount(user), profile: user.profile });
  } catch (err) {
    console.error("mobile apple login failed", err);
    if (err instanceof AuthNotConfiguredError) return mobileError("帳號服務尚未設定完成", 503);
    return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
  }
}
