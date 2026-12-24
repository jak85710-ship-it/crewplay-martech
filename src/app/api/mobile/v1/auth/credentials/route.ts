import { NextRequest } from "next/server";
import { DuplicateEmailError, getAccountStore } from "@/lib/mobile/accounts";
import { getAuthUser, hashPassword, normalizeEmail, publicAccount } from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";

export const OPTIONS = mobileOptions;

/** Lets an account that signed up with LINE add Email and password as a second way to sign in. */
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) return mobileError("請先登入", 401);
    if (user.supabaseUserId) return mobileError("後台帳號請使用網頁版的 Email 與密碼登入");
    if (user.passwordHash) return mobileError("這個帳號已經設定過 Email 登入");

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const email = normalizeEmail(body?.email);
    const password = typeof body?.password === "string" ? body.password : "";
    if (!email) return mobileError("請輸入有效的 Email");
    if (password.length < 8 || password.length > 72) return mobileError("密碼需為 8 到 72 個字元");

    if (rateLimited(`credentials:${user.id}`, 5)) return mobileError("操作太頻繁，請稍後再試", 429);

    await getAccountStore().attachEmail(user.id, email, await hashPassword(password));
    const updated = await getAccountStore().findById(user.id);
    return mobileJson({ account: publicAccount(updated ?? user) });
  } catch (err) {
    if (err instanceof DuplicateEmailError) return mobileError("這個 Email 已經註冊過", 409);
    console.error("mobile credentials failed", err);
    return mobileError("帳號服務暫時無法使用，請稍後再試", 503);
  }
}
