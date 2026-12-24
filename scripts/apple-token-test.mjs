// Checks Apple identity-token verification against a locally generated RSA key.
// Run: node --experimental-strip-types scripts/apple-token-test.mjs
import { generateKeyPairSync, sign, verify } from "crypto";
import {
  AppleTokenError,
  appleKeyConfig,
  buildAppleClientSecret,
  exchangeAppleAuthorizationCode,
  revokeAppleRefreshToken,
  verifyAppleIdentityToken,
} from "../src/lib/mobile/apple-login.ts";

process.env.NODE_ENV = "production";
let failed = 0;
const check = (name, ok) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed++;
};

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const other = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test-key", alg: "RS256", use: "sig" };
const loadKeys = async () => [jwk];
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");

const makeToken = ({ claims = {}, key = privateKey, header = {} } = {}) => {
  const head = b64({ alg: "RS256", kid: "test-key", ...header });
  const body = b64({
    iss: "https://appleid.apple.com",
    aud: "tw.crewplay.app",
    exp: Math.floor(Date.now() / 1000) + 600,
    sub: "001234.abcdef",
    ...claims,
  });
  return `${head}.${body}.${sign("RSA-SHA256", Buffer.from(`${head}.${body}`), key).toString("base64url")}`;
};

const rejects = async (token) => {
  try {
    await verifyAppleIdentityToken(token, loadKeys);
    return false;
  } catch (err) {
    return err instanceof AppleTokenError;
  }
};

check("valid token returns the Apple user id", (await verifyAppleIdentityToken(makeToken(), loadKeys)).sub === "001234.abcdef");
check("signature from another key is rejected", await rejects(makeToken({ key: other.privateKey })));
check("wrong audience is rejected", await rejects(makeToken({ claims: { aud: "com.someone.else" } })));
check("wrong issuer is rejected", await rejects(makeToken({ claims: { iss: "https://evil.example.com" } })));
check("expired token is rejected", await rejects(makeToken({ claims: { exp: Math.floor(Date.now() / 1000) - 10 } })));
check("missing subject is rejected", await rejects(makeToken({ claims: { sub: "" } })));
check("unknown key id is rejected", await rejects(makeToken({ header: { kid: "nope" } })));
check("alg none is rejected", await rejects(makeToken({ header: { alg: "none" } })));
check("garbage is rejected", await rejects("not-a-token"));
check("mock token is rejected in production", await rejects("mock-apple.someone123"));

// ── 撤銷授權：用本機 EC 金鑰與假的 fetch ──
const ec = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
process.env.APPLE_TEAM_ID = "TEAM123456";
process.env.APPLE_KEY_ID = "KEY1234567";
process.env.APPLE_PRIVATE_KEY = ec.privateKey.export({ type: "pkcs8", format: "pem" }).replace(/\n/g, "\\n");
const config = appleKeyConfig();
check("設定了金鑰就會啟用撤銷", config?.teamId === "TEAM123456" && config.clientId === "tw.crewplay.app");

const secret = buildAppleClientSecret(config);
const [h, c, sig] = secret.split(".");
const sh = JSON.parse(Buffer.from(h, "base64url"));
const sc = JSON.parse(Buffer.from(c, "base64url"));
check("client secret 標頭與內容正確", sh.alg === "ES256" && sh.kid === "KEY1234567" && sc.iss === "TEAM123456" && sc.sub === "tw.crewplay.app" && sc.aud === "https://appleid.apple.com" && sc.exp - sc.iat <= 300);
check(
  "client secret 簽章可用公鑰驗證",
  verify("sha256", Buffer.from(`${h}.${c}`), { key: ec.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url"))
);

const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url: String(url), body: Object.fromEntries(init.body) });
  return new Response(JSON.stringify({ refresh_token: "r-token" }), { status: 200 });
};
check("授權碼換到 refresh token", (await exchangeAppleAuthorizationCode("auth-code")) === "r-token");
check(
  "換取請求送到 Apple 並帶 code",
  calls[0].url === "https://appleid.apple.com/auth/token" && calls[0].body.code === "auth-code" && calls[0].body.grant_type === "authorization_code"
);
await revokeAppleRefreshToken("r-token");
check(
  "撤銷請求送到 Apple 並帶 refresh token",
  calls[1].url === "https://appleid.apple.com/auth/revoke" && calls[1].body.token === "r-token" && calls[1].body.token_type_hint === "refresh_token"
);
globalThis.fetch = async () => new Response("{}", { status: 400 });
let threw = false;
try { await revokeAppleRefreshToken("x"); } catch { threw = true; }
check("Apple 回錯誤時會丟出錯誤（由呼叫端記錄）", threw);

delete process.env.APPLE_PRIVATE_KEY;
check("沒有金鑰時不啟用，也不會發出請求", appleKeyConfig() === null && (await exchangeAppleAuthorizationCode("c")) === null);

process.exit(failed ? 1 : 0);
