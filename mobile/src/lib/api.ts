import { Platform } from "react-native";
import type {
  Account,
  AssistantReply,
  AuthResult,
  Meta,
  Session,
  UserProfile,
} from "@/lib/types";

function resolveDefaultApiUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  // When the web build is hosted by the Next.js site (/app), call the same origin.
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location.origin.startsWith("http")) {
    return window.location.origin;
  }
  return "http://localhost:3000";
}

export const DEFAULT_API_URL = resolveDefaultApiUrl();

let baseUrl = DEFAULT_API_URL;

export function setApiBaseUrl(url: string) {
  baseUrl = url.trim().replace(/\/+$/, "") || DEFAULT_API_URL;
}

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

/** Called when the server rejects the saved token (expired or revoked). */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

export const photoUrl = (path: string) => `${baseUrl}${path}`;

export const legalUrl = (path: "/privacy" | "/terms" | "/account-deletion") => `${baseUrl}${path}`;

export function getApiBaseUrl() {
  return baseUrl;
}

export class ApiError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${baseUrl}/api/mobile/v1${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        ...init?.headers,
      },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      if (res.status === 401 && authToken) onUnauthorized?.();
      throw new ApiError(data?.error ?? `伺服器錯誤（${res.status}）`, res.status);
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError("無法連線到伺服器，請確認網路與伺服器位址");
  } finally {
    clearTimeout(timer);
  }
}

export function prefsQuery(profile: UserProfile | null): URLSearchParams {
  const params = new URLSearchParams();
  if (!profile) return params;
  params.set("pSport", profile.sport);
  params.set("pCity", profile.city);
  params.set("pLevel", profile.level);
  if (profile.days.length) params.set("pDays", profile.days.join(","));
  if (profile.slots.length) params.set("pSlots", profile.slots.join(","));
  if (profile.budgetMax !== null) params.set("pBudget", String(profile.budgetMax));
  return params;
}

export const api = {
  meta: () => request<Meta>("/meta"),

  sessions: (filters: { sport?: string; day?: string; q?: string }, profile: UserProfile | null) => {
    const params = prefsQuery(profile);
    if (filters.sport) params.set("sport", filters.sport);
    if (filters.day) params.set("day", filters.day);
    if (filters.q?.trim()) params.set("q", filters.q.trim());
    return request<{ sessions: Session[]; total: number }>(`/sessions?${params}`);
  },

  session: (id: string, profile: UserProfile | null) =>
    request<{ session: Session }>(`/sessions/${id}?${prefsQuery(profile)}`),

  register: (body: { email: string; password: string; name: string }) =>
    request<AuthResult>("/auth/register", { method: "POST", body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<AuthResult>("/auth/login", { method: "POST", body: JSON.stringify(body) }),

  lineStart: (body: { verifier: string; target: "web" | "native" }) =>
    request<{ url: string; provider: "line" | "mock" }>("/auth/line/start", { method: "POST", body: JSON.stringify(body) }),

  lineExchange: (body: { ticket: string; verifier: string }) =>
    request<AuthResult>("/auth/line/exchange", { method: "POST", body: JSON.stringify(body) }),

  appleLogin: (body: { identityToken: string; authorizationCode?: string; fullName?: string }) =>
    request<AuthResult>("/auth/apple", { method: "POST", body: JSON.stringify(body) }),

  addEmailLogin: (body: { email: string; password: string }) =>
    request<{ account: Account }>("/auth/credentials", { method: "POST", body: JSON.stringify(body) }),

  me: () => request<{ account: Account; profile: UserProfile | null }>("/auth/me"),

  saveProfile: (profile: UserProfile) =>
    request<{ profile: UserProfile }>("/auth/me", { method: "PUT", body: JSON.stringify({ profile }) }),

  deleteAccount: (password?: string) =>
    request<{ deleted: true }>("/auth/me", { method: "DELETE", body: JSON.stringify({ password }) }),

  join: (
    id: string,
    body: { name?: string; contact: string; note?: string; deviceId: string }
  ) =>
    request<{
      registration: { id: string; status: "confirmed"; createdAt: string };
      session: Session;
    }>(`/sessions/${id}/join`, { method: "POST", body: JSON.stringify(body) }),

  assistant: (body: { text: string; history: string[]; defaults: unknown }) =>
    request<AssistantReply>("/assistant", { method: "POST", body: JSON.stringify(body) }),
};
