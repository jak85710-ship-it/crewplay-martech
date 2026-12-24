import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui";
import { finishLineLogin, readPending } from "@/lib/line-login";
import { colors, space } from "@/lib/theme";
import { useAppState } from "@/state/app-state";

/** Landing page for the web build after LINE sends the user back. Phones finish inside `startLineLogin`. */
export default function AuthCallback() {
  const { signIn } = useAppState();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (Platform.OS !== "web") {
      router.replace("/auth");
      return;
    }
    let active = true;
    (async () => {
      try {
        const pending = await readPending();
        const result = await finishLineLogin(window.location.href);
        if (!active) return;
        signIn(result);
        router.replace(pending?.link ? "/profile" : result.profile ? "/" : "/onboarding");
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "LINE 登入失敗，請稍後再試");
      }
    })();
    return () => {
      active = false;
    };
  }, [signIn]);

  return (
    <View style={styles.box}>
      {error ? (
        <>
          <Text style={styles.error}>{error}</Text>
          <Button label="回到登入頁" onPress={() => router.replace("/auth")} />
        </>
      ) : (
        <>
          <ActivityIndicator color={colors.skyDark} />
          <Text style={styles.muted}>正在完成 LINE 登入…</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: "center", justifyContent: "center", gap: space.md, padding: space.xl, backgroundColor: colors.bg },
  muted: { color: colors.muted },
  error: { color: colors.danger, textAlign: "center" },
});
