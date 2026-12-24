import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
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
 * never resolves there; call `finishLineLogin` on that screen. On phones the system
 * browser sheet returns the callback URL directly and this resolves with the result.
 * `link` attaches LINE to the signed-in account instead of signing in.
 */
export async function startLineLogin(link = false): Promise<AuthResult | null> {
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
  return finishLineLogin(result.url);
}

export async function readPending(): Promise<Pending | null> {
  const raw = await AsyncStorage.getItem(PENDING_KEY);
  return raw ? (JSON.parse(raw) as Pending) : null;
}

/** Completes the flow from the URL LINE sent the user back to (`...#ticket=...` or `...#error=...`). */
export async function finishLineLogin(callbackUrl: string): Promise<AuthResult> {
  const params = new URLSearchParams(callbackUrl.split("#")[1] ?? "");
  const pending = await readPending();
  await AsyncStorage.removeItem(PENDING_KEY);

  const error = params.get("error");
  if (error) throw new Error(error);
  const ticket = params.get("ticket");
  if (!ticket || !pending) throw new Error("登入已逾時，請重新登入");
  return api.lineExchange({ ticket, verifier: pending.verifier });
}
