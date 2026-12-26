import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Chip } from "@/components/ui";
import { api, legalUrl } from "@/lib/api";
import * as AppleAuthentication from "expo-apple-authentication";
import { isAppleLoginAvailable, startAppleLogin } from "@/lib/apple-login";
import { startLineLogin } from "@/lib/line-login";
import { goHome } from "@/lib/navigation";
import { colors, radius, space } from "@/lib/theme";
import type { AuthResult, Meta } from "@/lib/types";
import { useAppState } from "@/state/app-state";

type Mode = "login" | "register";

function afterSignIn(result: AuthResult) {
  if (result.profile) goHome();
  else router.replace("/onboarding");
}

export default function Auth() {
  const { signIn } = useAppState();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [meta, setMeta] = useState<Meta | null>(null);
  const lineMode = meta?.lineLogin ?? null;
  const [lineLoading, setLineLoading] = useState(false);

  const [appleAvailable, setAppleAvailable] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);

  useEffect(() => {
    if (Platform.OS === "ios") void isAppleLoginAvailable().then(setAppleAvailable);
  }, []);

  const loginWithApple = async () => {
    setError(null);
    setAppleLoading(true);
    try {
      const result = await startAppleLogin();
      if (result) {
        signIn(result);
        afterSignIn(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Apple 登入失敗，請稍後再試");
    } finally {
      setAppleLoading(false);
    }
  };

  useEffect(() => {
    api.meta().then(setMeta).catch(() => setMeta(null));
  }, []);

  const loginWithLine = async () => {
    setError(null);
    setLineLoading(true);
    try {
      const result = await startLineLogin(meta?.lineChannelId);
      if (result) {
        signIn(result);
        afterSignIn(result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "LINE 登入失敗，請稍後再試");
    } finally {
      setLineLoading(false);
    }
  };

  const register = mode === "register";
  const canSubmit = email.trim().length > 3 && password.length >= (register ? 8 : 1) && (!register || name.trim().length > 0);

  const submit = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = register
        ? await api.register({ email: email.trim(), password, name: name.trim() })
        : await api.login({ email: email.trim(), password });
      signIn(result);
      afterSignIn(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "登入失敗，請稍後再試");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Image source={require("../../assets/logo.png")} style={styles.logo} resizeMode="contain" accessibilityLabel="CrewPlay" />
            <Text style={styles.brand}>CrewPlay</Text>
            <Text style={styles.tagline}>找到適合你的球局，一起組隊開打</Text>
          </View>

          {(lineMode || appleAvailable) && (
            <>
              {appleAvailable && (
                <AppleAuthentication.AppleAuthenticationButton
                  buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                  buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
                  cornerRadius={radius.md}
                  style={[styles.apple, appleLoading && { opacity: 0.6 }]}
                  onPress={() => {
                    if (!appleLoading) void loginWithApple();
                  }}
                />
              )}
              {lineMode && (
                <Button label="使用 LINE 登入" onPress={() => void loginWithLine()} loading={lineLoading} style={styles.line} />
              )}
              {lineMode === "mock" && <Text style={styles.hint}>測試模式：尚未設定 LINE 頻道，會使用模擬的授權畫面</Text>}
              <View style={styles.divider}>
                <View style={styles.rule} />
                <Text style={styles.dividerText}>或使用 Email</Text>
                <View style={styles.rule} />
              </View>
            </>
          )}

          <View style={styles.modes}>
            <Chip label="登入" selected={!register} onPress={() => { setMode("login"); setError(null); }} />
            <Chip label="註冊新帳號" selected={register} onPress={() => { setMode("register"); setError(null); }} />
          </View>

          {register && (
            <>
              <Text style={styles.label}>暱稱</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="報名時顯示給主揪"
                style={styles.input}
                maxLength={40}
                accessibilityLabel="暱稱"
              />
            </>
          )}

          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            style={styles.input}
            accessibilityLabel="Email"
          />

          <Text style={styles.label}>密碼{register ? "（至少 8 個字元）" : ""}</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={register ? "new-password" : "current-password"}
            style={styles.input}
            maxLength={72}
            onSubmitEditing={() => canSubmit && void submit()}
            accessibilityLabel="密碼"
          />

          {error && <Text style={styles.error}>{error}</Text>}
          <Button
            label={register ? "建立帳號" : "登入帳號"}
            onPress={() => void submit()}
            loading={loading}
            disabled={!canSubmit}
            style={{ marginTop: space.lg }}
          />
          <Text style={styles.hint}>
            {register ? "註冊即表示同意" : "繼續即表示同意"}
            <Text style={styles.link} onPress={() => void Linking.openURL(legalUrl("/terms"))}>
              《服務條款》
            </Text>
            與
            <Text style={styles.link} onPress={() => void Linking.openURL(legalUrl("/privacy"))}>
              《隱私權政策》
            </Text>
          </Text>
          <Button
            label="先不登入，直接看球局"
            variant="ghost"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.xl, gap: space.sm, flexGrow: 1, justifyContent: "center" },
  hero: { alignItems: "center", marginBottom: space.xl, gap: space.xs },
  logo: { width: 112, height: 112 },
  brand: { fontSize: 28, fontWeight: "900", color: colors.navy },
  tagline: { fontSize: 14, color: colors.muted },
  modes: { flexDirection: "row", gap: space.sm, marginBottom: space.md, justifyContent: "center" },
  label: { fontSize: 13, fontWeight: "700", color: colors.navy, marginTop: space.sm },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  line: { backgroundColor: "#06c755" },
  divider: { flexDirection: "row", alignItems: "center", gap: space.md, marginVertical: space.lg },
  rule: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { color: colors.muted, fontSize: 12 },
  error: { color: colors.danger, marginTop: space.md },
  apple: { height: 48, width: "100%" },
  link: { color: colors.navy2, textDecorationLine: "underline" },
  hint: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: space.md },
});
