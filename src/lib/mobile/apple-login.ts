import { createPublicKey, sign, verify, type JsonWebKey } from "crypto";

const APPLE_ISSUER = "https://appleid.apple.com";
const JWKS_URL = `${APPLE_ISSUER}/auth/keys`;

export class AppleTokenError extends Error {}

type Jwk = JsonWebKey & { kid?: string };
type KeyLoader = () => Promise<Jwk[]>;

let cache: { keys: Jwk[]; at: number } | null = null;

const loadAppleKeys: KeyLoader = async () => {
  if (cache && Date.now() - cache.at < 60 * 60 * 1000) return cache.keys;
  const res = await fetch(JWKS_URL, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`apple jwks ${res.status}`);
  const keys = ((await res.json()) as { keys: Jwk[] }).keys;
  cache = { keys, at: Date.now() };
  return keys;
};

const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf-8"));

const expectedAudience = () => process.env.APPLE_BUNDLE_ID ?? "tw.crewplay.app";

/** In non-production, "mock-apple.<id>" stands in for a real identity token so the flow can be tested without a device. */
export const appleMockEnabled = () => process.env.NODE_ENV !== "production";

/**
 * Verifies an Apple identity token (RS256 JWT) and returns Apple's stable user id.
 * `loadKeys` is injectable so tests can supply their own key.
 */
export async function verifyAppleIdentityToken(
  token: string,
  loadKeys: KeyLoader = loadAppleKeys
): Promise<{ sub: string }> {
  if (appleMockEnabled() && token.startsWith("mock-apple.")) {
    const id = token.slice("mock-apple.".length);
    if (!/^[A-Za-z0-9._-]{4,64}$/.test(id)) throw new AppleTokenError("invalid mock token");
    return { sub: `mock.${id}` };
  }

  const parts = token.split(".");
  if (parts.length !== 3) throw new AppleTokenError("malformed token");
  let header: { alg?: string; kid?: string };
  let claims: { iss?: string; aud?: string; exp?: number; sub?: string };
  try {
    header = decode(parts[0]);
    claims = decode(parts[1]);
  } catch {
    throw new AppleTokenError("malformed token");
  }
  if (header.alg !== "RS256" || !header.kid) throw new AppleTokenError("unsupported algorithm");

  const jwk = (await loadKeys()).find((k) => k.kid === header.kid);
  if (!jwk) throw new AppleTokenError("unknown signing key");

  const valid = verify(
    "RSA-SHA256",
    Buffer.from(`${parts[0]}.${parts[1]}`),
    createPublicKey({ key: jwk, format: "jwk" }),
    Buffer.from(parts[2], "base64url")
  );
  if (!valid) throw new AppleTokenError("bad signature");
  if (claims.iss !== APPLE_ISSUER) throw new AppleTokenError("bad issuer");
  if (claims.aud !== expectedAudience()) throw new AppleTokenError("bad audience");
  if (typeof claims.exp !== "number" || claims.exp * 1000 < Date.now()) throw new AppleTokenError("token expired");
  if (!claims.sub) throw new AppleTokenError("missing subject");
  return { sub: claims.sub };
}

const TOKEN_URL = `${APPLE_ISSUER}/auth/token`;
const REVOKE_URL = `${APPLE_ISSUER}/auth/revoke`;

interface AppleKeyConfig {
  teamId: string;
  keyId: string;
  privateKey: string;
  clientId: string;
}

/** Apple only lets us revoke a user's grant when we hold a Sign in with Apple key; without one we skip revocation. */
export function appleKeyConfig(): AppleKeyConfig | null {
  const teamId = process.env.APPLE_TEAM_ID;
  const keyId = process.env.APPLE_KEY_ID;
  const privateKey = process.env.APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!teamId || !keyId || !privateKey) return null;
  return { teamId, keyId, privateKey, clientId: expectedAudience() };
}

export function buildAppleClientSecret(config: AppleKeyConfig, now = Date.now()): string {
  const iat = Math.floor(now / 1000);
  const head = Buffer.from(JSON.stringify({ alg: "ES256", kid: config.keyId })).toString("base64url");
  const body = Buffer.from(
    JSON.stringify({ iss: config.teamId, iat, exp: iat + 300, aud: APPLE_ISSUER, sub: config.clientId })
  ).toString("base64url");
  const signature = sign("sha256", Buffer.from(`${head}.${body}`), {
    key: config.privateKey,
    dsaEncoding: "ieee-p1363",
  });
  return `${head}.${body}.${signature.toString("base64url")}`;
}

async function postForm(url: string, params: Record<string, string>) {
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(8000),
  });
}

/** Trades the one-time authorization code from the app for a refresh token we can later revoke. */
export async function exchangeAppleAuthorizationCode(code: string): Promise<string | null> {
  const config = appleKeyConfig();
  if (!config) return null;
  const res = await postForm(TOKEN_URL, {
    client_id: config.clientId,
    client_secret: buildAppleClientSecret(config),
    code,
    grant_type: "authorization_code",
  });
  if (!res.ok) throw new Error(`apple token exchange ${res.status}`);
  const data = (await res.json()) as { refresh_token?: string };
  return data.refresh_token ?? null;
}

export async function revokeAppleRefreshToken(refreshToken: string): Promise<void> {
  const config = appleKeyConfig();
  if (!config) return;
  const res = await postForm(REVOKE_URL, {
    client_id: config.clientId,
    client_secret: buildAppleClientSecret(config),
    token: refreshToken,
    token_type_hint: "refresh_token",
  });
  if (!res.ok) throw new Error(`apple revoke ${res.status}`);
}
