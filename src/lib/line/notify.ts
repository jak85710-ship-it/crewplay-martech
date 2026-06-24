export function isLineNotifyConfigured(): boolean {
  return Boolean(process.env.LINE_NOTIFY_TOKEN?.trim());
}

export async function sendLineNotifyMessage(
  message: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const token = process.env.LINE_NOTIFY_TOKEN?.trim();
  if (!token) {
    return { ok: false, error: "未設定 LINE_NOTIFY_TOKEN 環境變數" };
  }

  const body = new URLSearchParams({ message });

  const res = await fetch("https://notify-api.line.me/api/notify", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    let detail = "";
    try {
      detail = await res.text();
    } catch {
      detail = "";
    }
    return {
      ok: false,
      error: `LINE Notify 推送失敗（${res.status}）${detail ? `：${detail}` : ""}`,
    };
  }

  return { ok: true };
}
