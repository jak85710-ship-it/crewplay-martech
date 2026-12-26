import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import { api } from "@/lib/api";
import type { AuthResult } from "@/lib/types";

const PENDING_KEY = "crewplay.line.pending";
const NATIVE_RETURN = "crewplay://auth-callback";

interface Pending {
  verifier: string;
  link: boolean;
}

const randomVerifier = () =>
  Array.from(Crypto.getRandomBytes(24), (b) => b.toString(16).padStart(2, "0")).join("");

/**
 * On the web the browser leaves for LINE and comes back to /app/auth-callback, so this
 * never resolves there; that screen calls `finishReturnedLineLogin`. On phones the system
 * browser sheet usually returns the callback URL and this resolves with the result. When the
 * LINE app takes over instead, it returns through the default browser and a deep link to
 * /auth-callback; that screen finishes the login and this resolves with null.
 * `link` attaches LINE to the signed-in account instead of signing in.
 */
export async function startLineLogin(link = false): Promise<AuthResult | null> {
  latest = null;
  const verifier = randomVerifier();
  const native = Platform.OS !== "web";
  const { url } = await api.lineStart({ verifier, target: native ? "native" : "web" });
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, link } satisfies Pending));

  if (!native) {
    window.location.assign(url);
    return new Promise<null>(() => undefined);
  }

  const result = await WebBrowser.openAuthSessionAsync(url, NATIVE_RETURN);
  if (result.type !== "success") {
    await AsyncStorage.removeItem(PENDING_KEY);
    return null;
  }
  return (await finishLineLogin(result.url)).result;
}

async function readPending(): Promise<Pending | null> {
  const raw = await AsyncStorage.getItem(PENDING_KEY);
  return raw ? (JSON.parse(raw) as Pending) : null;
}

interface Finished {
  result: AuthResult;
  link: boolean;
}

// On Android both the browser sheet and the deep link deliver the same callback, but a login
// can only be redeemed once, so both callers share one attempt.
let latest: { fragment: string; attempt: Promise<Finished> } | null = null;

/** Completes the flow from the URL LINE sent the user back to (`...#ticket=...` or `...#error=...`). */
function finishLineLogin(callbackUrl: string): Promise<Finished> {
  const fragment = callbackUrl.split("#")[1] ?? "";
  if (latest && fragment && latest.fragment === fragment) return latest.attempt;
  const attempt = redeem(new URLSearchParams(fragment));
  latest = { fragment, attempt };
  return attempt;
}

async function redeem(params: URLSearchParams): Promise<Finished> {
  const pending = await readPending();
  await AsyncStorage.removeItem(PENDING_KEY);
  // The sheet stays open over the app when the callback came in as a deep link. Close it only
  // after the pending login is claimed, because closing it makes `startLineLogin` clear that.
  if (Platform.OS === "ios") WebBrowser.dismissAuthSession();

  const error = params.get("error");
  if (error) throw new Error(error);
  const ticket = params.get("ticket");
  if (!ticket || !pending) throw new Error("登入已逾時，請重新登入");
  return { result: await api.lineExchange({ ticket, verifier: pending.verifier }), link: pending.link };
}

/** Finishes the login on the /auth-callback screen, from the page address or the deep link that opened it. */
export function finishReturnedLineLogin(): Promise<Finished> {
  return finishLineLogin(Platform.OS === "web" ? window.location.href : (Linking.getLinkingURL() ?? ""));
}
