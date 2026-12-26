import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/ui";
import { finishReturnedLineLogin } from "@/lib/line-login";
import { goHome } from "@/lib/navigation";
import { colors, space } from "@/lib/theme";
import { useAppState } from "@/state/app-state";

/** Where LINE sends the user back: always on the web, and on phones when the LINE app handled the login. */
export default function AuthCallback() {
  const { account, signIn } = useAppState();
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let active = true;
    (async () => {
      try {
        const { result, link } = await finishReturnedLineLogin();
        if (!active) return;
        signIn(result);
        if (link || result.profile) goHome(link ? "/profile" : "/");
        else router.replace("/onboarding");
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
          <Button
            label={account ? "回到我的" : "回到登入頁"}
            onPress={() => router.replace(account ? "/profile" : "/auth")}
          />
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
