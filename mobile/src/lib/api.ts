import { Platform } from "react-native";
import { wait, whenForeground } from "@/lib/foreground";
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
  constructor(message: string, readonly status?: number, options?: { cause?: unknown }) {
    super(message, options);
  }
}

const TIMEOUT_MS = 10_000;
const RETRY_DELAYS_MS = [500, 1500];
/** No new attempt starts after this long, so a server that never answers is tried twice, not three times. */
const RETRY_WINDOW_MS = 15_000;

/** Matched against the phone's own error sentence, which iOS translates, so both English and Chinese are listed. */
const NETWORK_ERROR_CODES: [string, RegExp][] = [
  ["connection-lost", /connection was lost|connection abort|connection reset|unexpected end of stream|連線中斷|连接已中断/i],
  ["timeout", /timed? ?out|逾時|超时/i],
  ["offline", /offline|network is unreachable|連線已斷開|互聯網已斷線|已断开/i],
  ["dns", /hostname|resolve host|dns|主機名稱|主机名/i],
  ["unreachable", /could not connect|failed to connect|refused|無法連接伺服器|无法连接服务器/i],
  ["tls", /ssl|tls|secure connection|certificate|憑證|證書|证书/i],
];

/** The platform only gives us a sentence, so turn it into a short code the user can report. */
function networkErrorCode(err: unknown): string {
  const text = err instanceof Error ? err.message : String(err);
  return NETWORK_ERROR_CODES.find(([, pattern]) => pattern.test(text))?.[0] ?? "network";
}

function networkError(cause: unknown, timedOut: boolean): ApiError {
  const hint = __DEV__ ? "請確認網路與伺服器位址" : "請確認網路後再試一次";
  return new ApiError(`無法連線到伺服器，${hint}（${timedOut ? "timeout" : networkErrorCode(cause)}）`, undefined, { cause });
}

interface RequestOptions extends RequestInit {
  /** Repeat the request after a network failure. Only for calls that are safe to send twice. Defaults to true for GET. */
  retry?: boolean;
  /** Send the saved login token. Defaults to true. */
  authenticated?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { retry = (options.method ?? "GET") === "GET", ...init } = options;
  const startedAt = Date.now();
  for (let attempt = 0; ; attempt++) {
    await whenForeground();
    try {
      return await send<T>(path, init);
    } catch (err) {
      const networkFailure = err instanceof ApiError && err.status === undefined;
      const canRetry = attempt < RETRY_DELAYS_MS.length && Date.now() - startedAt < RETRY_WINDOW_MS;
      if (!retry || !networkFailure || !canRetry) throw err;
      await wait(RETRY_DELAYS_MS[attempt]);
    }
  }
}

async function send<T>(path: string, { authenticated = true, ...init }: Omit<RequestOptions, "retry">): Promise<T> {
  const token = authenticated ? authToken : null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  let text: string;
  try {
    res = await fetch(`${baseUrl}/api/mobile/v1${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    });
    text = await res.text();
  } catch (err) {
    throw networkError(err, controller.signal.aborted);
  } finally {
    clearTimeout(timer);
  }

  const data = parseJson(text);
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError((data as { error?: string } | null)?.error ?? `伺服器錯誤（${res.status}）`, res.status);
  }
  return data as T;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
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

  /** The ticket can be redeemed again for 2 minutes, so repeating this is safe. */
  lineExchange: (body: { ticket: string; verifier: string }) =>
    request<AuthResult>("/auth/line/exchange", { method: "POST", body: JSON.stringify(body), retry: true }),

  /** With `link`, attaches LINE to the signed-in account instead of signing in. Repeating it gives the same result. */
  lineNative: (body: { idToken: string; nonce: string }, link: boolean) =>
    request<AuthResult>("/auth/line/native", {
      method: "POST",
      body: JSON.stringify(body),
      retry: true,
      authenticated: link,
    }),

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
