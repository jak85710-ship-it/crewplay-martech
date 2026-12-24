import { NextRequest } from "next/server";
import { DuplicateEmailError, getAccountStore } from "@/lib/mobile/accounts";
import {
  AuthNotConfiguredError,
  hashPassword,
  issueToken,
  normalizeEmail,
  publicAccount,
} from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

export const OPTIONS = mobileOptions;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = normalizeEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!email) return mobileError("請輸入有效的 Email");
  if (password.length < 8 || password.length > 72) return mobileError("密碼需為 8 到 72 個字元");
  if (!name || name.length > 40) return mobileError("請輸入 1 到 40 字的暱稱");

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`register:${ip}`, 5)) return mobileError("操作太頻繁，請稍後再試", 429);

  try {
    const user = await getAccountStore().create({
      email,
      name,
      passwordHash: await hashPassword(password),
    });
    return mobileJson({ token: issueToken(user.id), account: publicAccount(user), profile: null }, 201);
  } catch (err) {
    if (err instanceof DuplicateEmailError) return mobileError("這個 Email 已經註冊過，請直接登入", 409);
    console.error("mobile register failed", err);
    if (err instanceof AuthNotConfiguredError) return mobileError("帳號服務尚未設定完成", 503);
    return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
  }
}
