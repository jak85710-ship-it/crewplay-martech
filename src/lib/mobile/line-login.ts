import { randomBytes } from "crypto";

export interface LineIdentity {
  lineUserId: string;
  displayName: string;
  email: string | null;
}

/**
 * Boundary between our login flow and LINE Login (OAuth 2.0 / OpenID Connect).
 * The real provider needs a LINE Login channel; the mock is only available
 * outside production so the whole flow can be exercised without credentials.
 */
export interface LineLoginProvider {
  readonly name: "line" | "mock";
  authorizeUrl(input: { state: string; nonce: string; redirectUri: string }): string;
  exchange(input: { code: string; redirectUri: string; nonce: string }): Promise<LineIdentity>;
}

const AUTHORIZE_URL = "https://access.line.me/oauth2/v2.1/authorize";
const TOKEN_URL = "https://api.line.me/oauth2/v2.1/token";
const VERIFY_URL = "https://api.line.me/oauth2/v2.1/verify";

function realProvider(channelId: string, channelSecret: string): LineLoginProvider {
  return {
    name: "line",
    authorizeUrl({ state, nonce, redirectUri }) {
      const params = new URLSearchParams({
        response_type: "code",
        client_id: channelId,
        redirect_uri: redirectUri,
        state,
        scope: "profile openid email",
        nonce,
      });
      return `${AUTHORIZE_URL}?${params}`;
    },
    async exchange({ code, redirectUri, nonce }) {
      const tokenRes = await fetch(TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: channelId,
          client_secret: channelSecret,
        }),
      });
      const token = (await tokenRes.json().catch(() => null)) as { id_token?: string; error_description?: string } | null;
      if (!tokenRes.ok || !token?.id_token) {
        throw new Error(`LINE token exchange failed: ${token?.error_description ?? tokenRes.status}`);
      }

      // LINE checks the signature, expiry and audience for us.
      const verifyRes = await fetch(VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ id_token: token.id_token, client_id: channelId }),
      });
      const claims = (await verifyRes.json().catch(() => null)) as
        | { sub?: string; name?: string; email?: string; nonce?: string; error_description?: string }
        | null;
      if (!verifyRes.ok || !claims?.sub) {
        throw new Error(`LINE id_token verify failed: ${claims?.error_description ?? verifyRes.status}`);
      }
      if (claims.nonce !== nonce) throw new Error("LINE nonce mismatch");

      return { lineUserId: claims.sub, displayName: claims.name?.trim() || "LINE 用戶", email: claims.email ?? null };
    },
  };
}

const MOCK_PATH = "/api/mobile/v1/auth/line/mock";

function mockProvider(): LineLoginProvider {
  return {
    name: "mock",
    authorizeUrl({ state, nonce, redirectUri }) {
      const origin = new URL(redirectUri).origin;
      const params = new URLSearchParams({ state, nonce, redirect_uri: redirectUri });
      return `${origin}${MOCK_PATH}?${params}`;
    },
    async exchange({ code }) {
      const match = /^mock\.([a-z0-9]+)\.(.+)$/.exec(code);
      if (!match) throw new Error("invalid mock code");
      return { lineUserId: `Umock${match[1]}`, displayName: decodeURIComponent(match[2]).slice(0, 40), email: null };
    },
  };
}

export function getLineLoginProvider(): LineLoginProvider | null {
  const id = process.env.LINE_LOGIN_CHANNEL_ID;
  const secret = process.env.LINE_LOGIN_CHANNEL_SECRET;
  if (id && secret) return realProvider(id, secret);
  if (process.env.NODE_ENV !== "production") return mockProvider();
  return null;
}

export const newNonce = () => randomBytes(12).toString("hex");
