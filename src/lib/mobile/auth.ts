import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "crypto";
import { promisify } from "util";
import type { NextRequest } from "next/server";
import { getAccountStore, type AppUser } from "@/lib/mobile/accounts";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const DEV_SECRET = "crewplay-dev-only-secret";

export class AuthNotConfiguredError extends Error {}

function secret(): string {
  const configured = process.env.MOBILE_AUTH_SECRET;
  if (configured && configured.length >= 16) return configured;
  if (process.env.NODE_ENV !== "production") return DEV_SECRET;
  throw new AuthNotConfiguredError("MOBILE_AUTH_SECRET is not set");
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

const DUMMY_HASH =
  "scrypt$00000000000000000000000000000000$" + "00".repeat(64);

/** Runs the same work for unknown emails so response time does not reveal them. */
export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const [scheme, saltHex, keyHex] = (stored ?? DUMMY_HASH).split("$");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected) && stored !== null;
}

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function issueToken(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Date.now() + TOKEN_TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readToken(token: string): string | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { sub, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { sub?: string; exp?: number };
    return typeof sub === "string" && typeof exp === "number" && exp > Date.now() ? sub : null;
  } catch {
    return null;
  }
}

/** Returns the signed-in user for a `Authorization: Bearer <token>` request, or null. */
export async function getAuthUser(request: NextRequest): Promise<AppUser | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  const userId = readToken(token);
  if (!userId) return null;
  return getAccountStore().findById(userId);
}

export const publicAccount = (user: AppUser) => ({
  id: user.id,
  email: user.email,
  name: user.name,
  lineLinked: Boolean(user.lineUserId),
  appleLinked: Boolean(user.appleUserId),
  hasPassword: Boolean(user.passwordHash),
});

export const normalizeEmail = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const list = (v: unknown, max: number) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, max).map((x) => x.slice(0, 10)) : [];

/** Keeps only the known profile fields so clients cannot store arbitrary data. */
export function sanitizeProfile(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object") return null;
  const p = value as Record<string, unknown>;
  const name = str(p.name, 40).trim();
  if (!name) return null;
  return {
    name,
    contact: str(p.contact, 80),
    sport: str(p.sport, 10),
    city: str(p.city, 10),
    level: str(p.level, 20),
    days: list(p.days, 7),
    slots: list(p.slots, 3),
    budgetMax: typeof p.budgetMax === "number" && Number.isFinite(p.budgetMax) ? p.budgetMax : null,
  };
}

/** Short-lived signed blobs (OAuth state, login tickets). `purpose` stops one kind being replayed as another. */
export function signBlob(purpose: string, data: Record<string, unknown>, ttlMs: number): string {
  const payload = Buffer.from(JSON.stringify({ ...data, p: purpose, exp: Date.now() + ttlMs })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readBlob<T extends Record<string, unknown>>(purpose: string, blob: string): T | null {
  const [payload, sig] = blob.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as T & { p?: string; exp?: number };
    if (data.p !== purpose || typeof data.exp !== "number" || data.exp <= Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}
