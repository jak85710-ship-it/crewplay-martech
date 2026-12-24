import { createHash } from "crypto";
import type { NextRequest } from "next/server";

export const CALLBACK_PATH = "/api/mobile/v1/auth/line/callback";

/** Public origin of this site, also when running behind a proxy such as Netlify. */
export function publicOrigin(request: NextRequest): string {
  const configured = process.env.LINE_LOGIN_REDIRECT_BASE;
  if (configured) return configured.replace(/\/+$/, "");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  return host ? `${proto}://${host}` : request.nextUrl.origin;
}

export type ReturnTarget = "web" | "native";

/** Return URLs are built here from a fixed list, never taken from the request, so they cannot be abused as an open redirect. */
export function returnUrl(target: ReturnTarget, origin: string): string {
  return target === "native" ? "crewplay://auth-callback" : `${origin}/app/auth-callback`;
}

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
