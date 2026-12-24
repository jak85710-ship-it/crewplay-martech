// Checks Apple identity-token verification against a locally generated RSA key.
// Run: node --experimental-strip-types scripts/apple-token-test.mjs
import { generateKeyPairSync, sign } from "crypto";
import { verifyAppleIdentityToken, AppleTokenError } from "../src/lib/mobile/apple-login.ts";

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

process.exit(failed ? 1 : 0);
