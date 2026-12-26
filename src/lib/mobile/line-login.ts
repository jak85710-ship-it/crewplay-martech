import { randomBytes } from "crypto";

export interface LineIdentity {
  lineUserId: string;
  displayName: string;
  email: string | null;
}

/** LINE looked at the ID token and refused it, as opposed to LINE being unreachable. */
export class LineTokenError extends Error {}

/**
 * Boundary between our login flow and LINE Login (OAuth 2.0 / OpenID Connect).
 * The real provider needs a LINE Login channel; the mock is only available
 * outside production so the whole flow can be exercised without credentials.
 */
export interface LineLoginProvider {
  readonly name: "line" | "mock";
  /** Channel ID for LINE's native SDK (not a secret), or null when there is no real channel. */
  readonly channelId: string | null;
  authorizeUrl(input: { state: string; nonce: string; redirectUri: string }): string;
  exchange(input: { code: string; redirectUri: string; nonce: string }): Promise<LineIdentity>;
  /** Checks an ID token the app got from LINE's native SDK. Throws `LineTokenError` when LINE refuses it. */
  verifyIdToken(input: { idToken: string; nonce: string }): Promise<LineIdentity>;
}

const AUTHORIZE_URL = "https://access.line.me/oauth2/v2.1/authorize";
const TOKEN_URL = "https://api.line.me/oauth2/v2.1/token";
const VERIFY_URL = "https://api.line.me/oauth2/v2.1/verify";

/** Asks LINE to check the signature, expiry, audience and nonce, and returns who the token is about. */
async function verifyIdToken(channelId: string, idToken: string, nonce: string): Promise<LineIdentity> {
  const res = await fetch(VERIFY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ id_token: idToken, client_id: channelId, nonce }),
    signal: AbortSignal.timeout(8000),
  });
  const claims = (await res.json().catch(() => null)) as
    | { sub?: string; name?: string; email?: string; nonce?: string; error_description?: string }
    | null;
  if (!res.ok || !claims?.sub) {
    const message = `LINE id_token verify failed: ${claims?.error_description ?? res.status}`;
    throw res.status === 400 ? new LineTokenError(message) : new Error(message);
  }
  if (claims.nonce !== nonce) throw new LineTokenError("LINE nonce mismatch");

  return { lineUserId: claims.sub, displayName: claims.name?.trim() || "LINE 用戶", email: claims.email ?? null };
}

function realProvider(channelId: string, channelSecret: string): LineLoginProvider {
  return {
    name: "line",
    channelId,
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

      return verifyIdToken(channelId, token.id_token, nonce);
    },
    verifyIdToken: ({ idToken, nonce }) => verifyIdToken(channelId, idToken, nonce),
  };
}

const MOCK_PATH = "/api/mobile/v1/auth/line/mock";

function readMockIdentity(value: string): LineIdentity | null {
  const match = /^mock\.([a-z0-9]+)\.(.+)$/.exec(value);
  if (!match) return null;
  return { lineUserId: `Umock${match[1]}`, displayName: decodeURIComponent(match[2]).slice(0, 40), email: null };
}

function mockProvider(): LineLoginProvider {
  return {
    name: "mock",
    channelId: null,
    authorizeUrl({ state, nonce, redirectUri }) {
      const origin = new URL(redirectUri).origin;
      const params = new URLSearchParams({ state, nonce, redirect_uri: redirectUri });
      return `${origin}${MOCK_PATH}?${params}`;
    },
    async exchange({ code }) {
      const identity = readMockIdentity(code);
      if (!identity) throw new Error("invalid mock code");
      return identity;
    },
    async verifyIdToken({ idToken }) {
      const identity = readMockIdentity(idToken);
      if (!identity) throw new LineTokenError("invalid mock token");
      return identity;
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
