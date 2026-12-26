import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Card, SectionTitle, Tag } from "@/components/ui";
import { api, getApiBaseUrl, legalUrl } from "@/lib/api";
import { startLineLogin } from "@/lib/line-login";
import { levelLabel } from "@/lib/options";
import { colors, radius, space } from "@/lib/theme";
import type { Meta } from "@/lib/types";
import { useAppState } from "@/state/app-state";

export default function Profile() {
  const { account, profile, apiUrl, setApiUrl, signOut, reset, signIn, updateAccount } = useAppState();
  const [url, setUrl] = useState(apiUrl);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loginMsg, setLoginMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deleteAccount = async () => {
    setDeleteError(null);
    setDeleteBusy(true);
    try {
      await api.deleteAccount(account?.hasPassword ? deletePassword : undefined);
      reset();
      router.replace("/");
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "刪除失敗，請稍後再試");
      setDeleteBusy(false);
    }
  };

  const linkLine = async () => {
    setLoginMsg(null);
    setLoginBusy(true);
    try {
      const result = await startLineLogin(meta?.lineChannelId, true);
      if (result) {
        signIn(result);
        setLoginMsg({ ok: true, text: "已綁定 LINE，之後可以用 LINE 或 Email 登入" });
      }
    } catch (err) {
      setLoginMsg({ ok: false, text: err instanceof Error ? err.message : "綁定失敗" });
    } finally {
      setLoginBusy(false);
    }
  };

  const addEmail = async () => {
    setLoginMsg(null);
    setLoginBusy(true);
    try {
      const { account: updated } = await api.addEmailLogin({ email: newEmail.trim(), password: newPassword });
      updateAccount(updated);
      setNewPassword("");
      setLoginMsg({ ok: true, text: "已設定 Email 登入" });
    } catch (err) {
      setLoginMsg({ ok: false, text: err instanceof Error ? err.message : "設定失敗" });
    } finally {
      setLoginBusy(false);
    }
  };

  useEffect(() => {
    api.meta().then(setMeta).catch(() => setMeta(null));
  }, [apiUrl]);

  const test = async () => {
    setApiUrl(url);
    setTesting(true);
    try {
      const m = await api.meta();
      setMeta(m);
      setStatus({ ok: true, text: `已連線（API v${m.apiVersion}）` });
    } catch (err) {
      setStatus({ ok: false, text: err instanceof Error ? err.message : "連線失敗" });
    } finally {
      setTesting(false);
    }
  };

  if (!account) {
    return (
      <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
        <Card style={{ gap: space.sm }}>
          <Text style={styles.name}>尚未登入</Text>
          <Text style={styles.muted}>不登入也能找球局、問 AI 助理。登入後可以儲存偏好，球局會依你的條件排序。</Text>
          <Button label="登入或註冊" onPress={() => router.push("/auth")} style={{ marginTop: space.xs }} />
        </Card>
        <SupportCard lineOaUrl={meta?.lineOaUrl} />
        <Card>
          <LegalLinks />
        </Card>
        <Text style={styles.version}>CrewPlay App 1.0.0</Text>
      </ScrollView>
    );
  }
  if (!profile) return null;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <Card style={{ gap: space.sm }}>
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.muted}>登入帳號：{account?.email ?? (account?.appleLinked ? "Apple 登入" : "LINE 登入")}</Text>
        <View style={styles.tags}>
          <Tag label={profile.sport} />
          <Tag label={profile.city} />
          <Tag label={levelLabel(profile.level)} color={colors.navy} />
          {profile.days.map((d) => (
            <Tag key={d} label={d} color={colors.navy2} />
          ))}
          <Tag label={profile.budgetMax ? `${profile.budgetMax} 元以內` : "預算不限"} color={colors.navy} />
        </View>
        <Button label="編輯偏好" variant="secondary" onPress={() => router.push({ pathname: "/onboarding", params: { edit: "1" } })} />
      </Card>

      <View>
        <SectionTitle>登入方式</SectionTitle>
        <Card style={{ gap: space.sm }}>
          {account?.hasPassword ? (
            <View style={styles.methodRow}>
              <Text style={styles.methodName}>Email 與密碼</Text>
              <Tag label="已設定" color={colors.success} />
            </View>
          ) : (
            <Text style={styles.methodName}>新增 Email 登入</Text>
          )}
          {account && !account.hasPassword && (
            <>
              <TextInput
                value={newEmail}
                onChangeText={setNewEmail}
                placeholder="Email"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
                accessibilityLabel="新增 Email"
              />
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="密碼（至少 8 個字元）"
                secureTextEntry
                autoCapitalize="none"
                style={styles.input}
                maxLength={72}
                accessibilityLabel="新增密碼"
              />
              <Button
                label="設定 Email 登入"
                variant="secondary"
                onPress={() => void addEmail()}
                loading={loginBusy}
                disabled={newEmail.trim().length < 4 || newPassword.length < 8}
              />
            </>
          )}
          {account?.appleLinked && (
            <View style={styles.methodRow}>
              <Text style={styles.methodName}>Apple</Text>
              <Tag label="已綁定" color={colors.success} />
            </View>
          )}
          {account?.lineLinked && (
            <View style={styles.methodRow}>
              <Text style={styles.methodName}>LINE</Text>
              <Tag label="已綁定" color={colors.success} />
            </View>
          )}
          {account && !account.lineLinked && meta?.lineLogin && (
            <Button label="綁定 LINE" variant="secondary" onPress={() => void linkLine()} loading={loginBusy} />
          )}
          {loginMsg && <Text style={{ color: loginMsg.ok ? colors.success : colors.danger, fontSize: 13 }}>{loginMsg.text}</Text>}
        </Card>
      </View>

      <SupportCard lineOaUrl={meta?.lineOaUrl} />

      {__DEV__ && (
        <View>
          <SectionTitle>伺服器連線</SectionTitle>
          <Card style={{ gap: space.sm }}>
            <Text style={styles.muted}>
              目前：{getApiBaseUrl()}
              {Platform.OS === "android" ? "（Android 模擬器請用 http://10.0.2.2:3000）" : ""}
            </Text>
            <TextInput
              value={url}
              onChangeText={setUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.input}
              placeholder="http://192.168.1.20:3000"
              accessibilityLabel="伺服器位址"
            />
            <Button label="儲存並測試連線" variant="secondary" onPress={() => void test()} loading={testing} />
            {status && <Text style={{ color: status.ok ? colors.success : colors.danger, fontSize: 13 }}>{status.text}</Text>}
          </Card>
        </View>
      )}

      <Button
        label="登出"
        variant="secondary"
        onPress={() => {
          signOut();
          router.replace("/");
        }}
      />
      <Button
        label="登出並清除本機資料"
        variant="danger"
        onPress={() => {
          reset();
          router.replace("/");
        }}
      />

      <View>
        <SectionTitle>帳號與隱私</SectionTitle>
        <Card style={{ gap: space.sm }}>
          <LegalLinks />
          {confirmingDelete ? (
            <>
              <Text style={styles.warn}>刪除後，你的帳號、登入方式與偏好會立即移除，且無法復原。</Text>
              {account?.hasPassword && (
                <TextInput
                  value={deletePassword}
                  onChangeText={setDeletePassword}
                  placeholder="輸入密碼確認"
                  secureTextEntry
                  autoCapitalize="none"
                  style={styles.input}
                  maxLength={72}
                  accessibilityLabel="確認密碼"
                />
              )}
              {deleteError && <Text style={{ color: colors.danger, fontSize: 13 }}>{deleteError}</Text>}
              <Button
                label="確認刪除"
                variant="danger"
                onPress={() => void deleteAccount()}
                loading={deleteBusy}
                disabled={account?.hasPassword ? deletePassword.length === 0 : false}
              />
              <Button
                label="取消"
                variant="secondary"
                onPress={() => {
                  setConfirmingDelete(false);
                  setDeletePassword("");
                  setDeleteError(null);
                }}
              />
            </>
          ) : (
            <Button label="刪除帳號" variant="secondary" onPress={() => setConfirmingDelete(true)} />
          )}
        </Card>
      </View>

      <Text style={styles.version}>CrewPlay App 1.0.0</Text>
    </ScrollView>
  );
}

function SupportCard({ lineOaUrl }: { lineOaUrl?: string | null }) {
  return (
    <View>
      <SectionTitle>需要協助？</SectionTitle>
      <Card style={{ gap: space.sm }}>
        <Text style={styles.muted}>App 或球局問題，都可以告訴我們。</Text>
        {lineOaUrl ? (
          <Button label="加入 LINE 官方帳號" variant="secondary" onPress={() => void Linking.openURL(lineOaUrl)} />
        ) : null}
        <Button label="其他聯絡方式" variant="secondary" onPress={() => void Linking.openURL(legalUrl("/support"))} />
      </Card>
    </View>
  );
}

function LegalLinks() {
  return (
    <View style={styles.legalRow}>
      <Text style={styles.link} onPress={() => void Linking.openURL(legalUrl("/privacy"))}>
        隱私權政策
      </Text>
      <Text style={styles.link} onPress={() => void Linking.openURL(legalUrl("/terms"))}>
        服務條款
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.lg, paddingBottom: 40 },
  name: { fontSize: 22, fontWeight: "800", color: colors.navy },
  muted: { fontSize: 13, color: colors.muted },
  methodRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  methodName: { fontSize: 15, fontWeight: "700", color: colors.navy },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.text,
  },
  link: { color: colors.navy2, textDecorationLine: "underline", fontSize: 14, fontWeight: "600" },
  legalRow: { flexDirection: "row", gap: space.lg },
  warn: { fontSize: 13, color: colors.text, lineHeight: 19 },
  version: { textAlign: "center", color: colors.muted, fontSize: 12 },
});
