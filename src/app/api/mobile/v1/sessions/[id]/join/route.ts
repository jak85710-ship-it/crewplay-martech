import { NextRequest } from "next/server";
import { createLead } from "@/app/actions/leads";
import { AuthNotConfiguredError, getAuthUser } from "@/lib/mobile/auth";
import { mobileError, mobileJson, mobileOptions, rateLimited } from "@/lib/mobile/http";
import { getSession } from "@/lib/mobile/sessions";

export const OPTIONS = mobileOptions;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = getSession(id);
  if (!session) return mobileError("找不到這個球局", 404);

  let user;
  try {
    user = await getAuthUser(request);
  } catch (err) {
    console.error("mobile auth failed", err);
    return mobileError(err instanceof AuthNotConfiguredError ? "帳號服務尚未設定完成" : "帳號服務暫時無法使用", 503);
  }
  if (!user) return mobileError("請先登入再報名", 401);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const name = (typeof body?.name === "string" ? body.name.trim() : "") || user.name;
  const contact = typeof body?.contact === "string" ? body.contact.trim() : "";
  const deviceId = typeof body?.deviceId === "string" ? body.deviceId.slice(0, 64) : "unknown";
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 200) : "";

  if (!name || name.length > 40) return mobileError("請輸入 1 到 40 字的姓名");
  if (contact.length < 3 || contact.length > 80) return mobileError("請輸入聯絡方式（LINE ID、電話或 Email）");

  const ip = request.headers.get("x-forwarded-for") ?? "local";
  if (rateLimited(`join:${ip}:${user.id}`)) {
    return mobileError("操作太頻繁，請稍後再試", 429);
  }

  if (session.spotsLeft <= 0) {
    return mobileError("這個球局已額滿", 409);
  }

  try {
    const lead = await createLead({
      name,
      contact,
      source: "other",
      stage: "initial_contact",
      notes: [
        `[App 報名] ${session.venue}｜${session.day} ${session.timeLabel}｜${session.price} 元`,
        note && `備註：${note}`,
        `帳號：${user.email ?? (user.appleUserId ? "Apple 登入" : "LINE 登入")}`,
        `裝置：${deviceId}`,
      ]
        .filter(Boolean)
        .join("\n"),
    });

    return mobileJson({
      registration: {
        id: lead.id as string,
        status: "confirmed",
        sessionId: session.id,
        createdAt: new Date().toISOString(),
      },
      session,
    });
  } catch (err) {
    console.error("mobile join failed", err);
    return mobileError("後台暫時無法儲存報名，請稍後再試", 502);
  }
}
