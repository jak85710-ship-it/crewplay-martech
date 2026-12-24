import { NextRequest } from "next/server";
import { getAccountStore } from "@/lib/mobile/accounts";
import {
  AuthNotConfiguredError,
  issueToken,
  normalizeEmail,
  publicAccount,
  verifyPassword,
} from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

export const OPTIONS = mobileOptions;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password || password.length > 72) return mobileError("Email 或密碼錯誤", 401);

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`login:${ip}:${email}`, 8)) return mobileError("嘗試次數過多，請稍後再試", 429);

  try {
    const user = await getAccountStore().findByEmail(email);
    const ok = await verifyPassword(password, user?.passwordHash ?? null);
    if (!user || !ok) return mobileError("Email 或密碼錯誤", 401);
    return mobileJson({ token: issueToken(user.id), account: publicAccount(user), profile: user.profile });
  } catch (err) {
    console.error("mobile login failed", err);
    if (err instanceof AuthNotConfiguredError) return mobileError("帳號服務尚未設定完成", 503);
    return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
  }
}
