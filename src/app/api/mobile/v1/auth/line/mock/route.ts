import { NextRequest, NextResponse } from "next/server";
import { getLineLoginProvider } from "@/lib/mobile/line-login";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const PEOPLE = [
  { id: "a1b2c3", name: "小宇" },
  { id: "d4e5f6", name: "Mia" },
];

/** Stand-in for LINE's consent page, only served when no LINE channel is configured and not in production. */
export async function GET(request: NextRequest) {
  if (getLineLoginProvider()?.name !== "mock") return new NextResponse("Not found", { status: 404 });

  const p = request.nextUrl.searchParams;
  const redirectUri = p.get("redirect_uri") ?? "";
  const state = p.get("state") ?? "";
  if (new URL(redirectUri, request.nextUrl.origin).origin !== request.nextUrl.origin) {
    return new NextResponse("Bad request", { status: 400 });
  }

  const link = (person: { id: string; name: string }) => {
    const target = new URL(redirectUri, request.nextUrl.origin);
    target.searchParams.set("code", `mock.${person.id}.${encodeURIComponent(person.name)}`);
    target.searchParams.set("state", state);
    return target.toString();
  };
  const cancel = new URL(redirectUri, request.nextUrl.origin);
  cancel.searchParams.set("error", "access_denied");
  cancel.searchParams.set("state", state);

  const html = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LINE 登入（測試模式）</title>
<style>body{font-family:system-ui,sans-serif;background:#f4f8fb;margin:0;display:flex;justify-content:center}main{max-width:380px;width:100%;padding:48px 24px;text-align:center}
h1{font-size:20px;color:#163356}p{color:#64748b;font-size:14px}a.btn{display:block;margin:12px 0;padding:14px;border-radius:12px;background:#06c755;color:#fff;font-weight:700;text-decoration:none}
a.cancel{color:#64748b;font-size:14px}.tag{display:inline-block;background:#fef3c7;color:#92400e;border-radius:999px;padding:2px 10px;font-size:12px}</style></head>
<body><main><span class="tag">測試模式，不是真的 LINE</span><h1>以 LINE 帳號登入 CrewPlay</h1>
<p>尚未設定 LINE Login 頻道時，本機開發會用這個頁面模擬 LINE 的授權畫面。</p>
${PEOPLE.map((x) => `<a class="btn" href="${esc(link(x))}">以「${esc(x.name)}」的 LINE 帳號登入</a>`).join("")}
<a class="cancel" href="${esc(cancel.toString())}">取消</a></main></body></html>`;
  return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
