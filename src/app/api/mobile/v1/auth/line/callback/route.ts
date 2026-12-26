import { NextRequest, NextResponse } from "next/server";
import { LineAlreadyLinkedError } from "@/lib/mobile/accounts";
import { readBlob, signBlob } from "@/lib/mobile/auth";
import { LINE_LINKED_ELSEWHERE, resolveLineAccount } from "@/lib/mobile/line-account";
import { CALLBACK_PATH, publicOrigin, returnUrl, type ReturnTarget } from "@/lib/mobile/line-flow";
import { getLineLoginProvider } from "@/lib/mobile/line-login";

interface State extends Record<string, unknown> {
  nonce: string;
  cv: string;
  target: ReturnTarget;
  link: string | null;
}

export async function GET(request: NextRequest) {
  const origin = publicOrigin(request);
  const params = request.nextUrl.searchParams;
  const state = readBlob<State>("line-state", params.get("state") ?? "");

  // Without a valid state we do not know where the user came from, so show a plain page.
  if (!state) {
    return new NextResponse("登入連結已失效，請回到 CrewPlay 重新操作。", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const back = (fragment: Record<string, string>) =>
    NextResponse.redirect(`${returnUrl(state.target, origin)}#${new URLSearchParams(fragment)}`, 302);

  const code = params.get("code");
  if (params.get("error") || !code) return back({ error: "已取消 LINE 登入" });

  const provider = getLineLoginProvider();
  if (!provider) return back({ error: "LINE 登入尚未開通" });

  try {
    const identity = await provider.exchange({
      code,
      redirectUri: `${origin}${CALLBACK_PATH}`,
      nonce: state.nonce,
    });
    const userId = await resolveLineAccount(identity, state.link);
    const ticket = signBlob("line-ticket", { uid: userId, cv: state.cv }, 2 * 60_000);
    return back({ ticket });
  } catch (err) {
    if (err instanceof LineAlreadyLinkedError) return back({ error: LINE_LINKED_ELSEWHERE });
    console.error("line callback failed", err);
    return back({ error: "LINE 登入失敗，請稍後再試" });
  }
}
