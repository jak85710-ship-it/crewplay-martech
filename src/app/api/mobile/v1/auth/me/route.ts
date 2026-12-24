import { NextRequest } from "next/server";
import { getAccountStore } from "@/lib/mobile/accounts";
import { AuthNotConfiguredError, getAuthUser, publicAccount, sanitizeProfile } from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions } from "@/lib/mobile/http";

export const OPTIONS = mobileOptions;

async function authenticate(request: NextRequest) {
  try {
    return { user: await getAuthUser(request) };
  } catch (err) {
    console.error("mobile auth failed", err);
    return { error: err instanceof AuthNotConfiguredError ? "帳號服務尚未設定完成" : "帳號服務暫時無法使用" };
  }
}

export async function GET(request: NextRequest) {
  const { user, error } = await authenticate(request);
  if (error) return mobileError(error, 503);
  if (!user) return mobileError("請先登入", 401);
  return mobileJson({ account: publicAccount(user), profile: user.profile });
}

export async function PUT(request: NextRequest) {
  const { user, error } = await authenticate(request);
  if (error) return mobileError(error, 503);
  if (!user) return mobileError("請先登入", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const profile = sanitizeProfile(body?.profile);
  if (!profile) return mobileError("偏好資料格式不正確");

  try {
    await getAccountStore().setProfile(user.id, profile);
    return mobileJson({ profile });
  } catch (err) {
    console.error("mobile profile save failed", err);
    return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
  }
}
