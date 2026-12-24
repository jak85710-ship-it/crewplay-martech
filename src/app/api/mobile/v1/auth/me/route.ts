import { NextRequest } from "next/server";
import { getAccountStore } from "@/lib/mobile/accounts";
import { revokeAppleRefreshToken } from "@/lib/mobile/apple-login";
import {
  AuthNotConfiguredError,
  getAuthUser,
  publicAccount,
  sanitizeProfile,
  verifyPassword,
} from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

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

/** Permanently deletes the signed-in account. Accounts with a password must confirm it. */
export async function DELETE(request: NextRequest) {
  const { user, error } = await authenticate(request);
  if (error) return mobileError(error, 503);
  if (!user) return mobileError("請先登入", 401);

  if (rateLimited(`delete:${user.id}`, 5)) return mobileError("操作太頻繁，請稍後再試", 429);

  if (user.passwordHash) {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const password = typeof body?.password === "string" ? body.password : "";
    if (!password || !(await verifyPassword(password, user.passwordHash))) {
      return mobileError("密碼不正確", 403);
    }
  }

  if (user.appleRefreshToken) {
    try {
      await revokeAppleRefreshToken(user.appleRefreshToken);
    } catch (err) {
      console.error("apple token revoke failed", err);
    }
  }

  try {
    await getAccountStore().deleteById(user.id);
    return mobileJson({ deleted: true });
  } catch (err) {
    console.error("mobile account delete failed", err);
    return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
  }
}
