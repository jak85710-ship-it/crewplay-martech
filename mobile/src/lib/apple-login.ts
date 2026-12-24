import * as AppleAuthentication from "expo-apple-authentication";
import { api } from "@/lib/api";
import type { AuthResult } from "@/lib/types";

export const isAppleLoginAvailable = () => AppleAuthentication.isAvailableAsync().catch(() => false);

/** Returns null when the user cancels the Apple sheet. */
export async function startAppleLogin(): Promise<AuthResult | null> {
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME],
    });
    if (!credential.identityToken) throw new Error("Apple 沒有回傳登入資訊，請再試一次");
    const { givenName, familyName } = credential.fullName ?? {};
    const fullName = [familyName, givenName].filter(Boolean).join("");
    return await api.appleLogin({
      identityToken: credential.identityToken,
      authorizationCode: credential.authorizationCode ?? undefined,
      fullName,
    });
  } catch (err) {
    if ((err as { code?: string }).code === "ERR_REQUEST_CANCELED") return null;
    throw err;
  }
}
