import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Button, Card, SectionTitle, Tag } from "@/components/ui";
import { api, getApiBaseUrl } from "@/lib/api";
import { levelLabel } from "@/lib/options";
import { colors, radius, space } from "@/lib/theme";
import type { Meta } from "@/lib/types";
import { useAppState } from "@/state/app-state";

export default function Profile() {
  const { account, profile, apiUrl, setApiUrl, signOut, reset, registrations } = useAppState();
  const [url, setUrl] = useState(apiUrl);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);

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

  if (!profile) return null;

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <Card style={{ gap: space.sm }}>
        <Text style={styles.name}>{profile.name}</Text>
        <Text style={styles.muted}>登入帳號：{account?.email}</Text>
        <Text style={styles.muted}>報名聯絡方式：{profile.contact || "尚未填寫"}</Text>
        <View style={styles.tags}>
          <Tag label={profile.sport} />
          <Tag label={profile.city} />
          <Tag label={levelLabel(profile.level)} color={colors.navy} />
          {profile.days.map((d) => (
            <Tag key={d} label={d} color={colors.navy2} />
          ))}
          <Tag label={profile.budgetMax ? `${profile.budgetMax} 元以內` : "預算不限"} color={colors.navy} />
        </View>
        <Text style={styles.muted}>已報名 {registrations.length} 場</Text>
        <Button label="編輯偏好" variant="secondary" onPress={() => router.push({ pathname: "/onboarding", params: { edit: "1" } })} />
      </Card>

      <View>
        <SectionTitle>網頁版</SectionTitle>
        <Card style={{ gap: space.sm }}>
          <Text style={styles.muted}>
            球局、報名與名單都與網頁版後台同步。團主與場館的完整管理功能請使用網頁版。
          </Text>
          <Button
            label="開啟 CrewPlay 網頁版"
            onPress={() => void Linking.openURL(meta?.webUrl ?? "https://www.crewplay.tw")}
          />
          {meta?.lineOaUrl ? (
            <Button label="加入 LINE 官方帳號" variant="secondary" onPress={() => void Linking.openURL(meta.lineOaUrl!)} />
          ) : null}
        </Card>
      </View>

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

      <Button
        label="登出"
        variant="secondary"
        onPress={() => {
          signOut();
          router.replace("/auth");
        }}
      />
      <Button
        label="登出並清除本機資料"
        variant="danger"
        onPress={() => {
          reset();
          router.replace("/auth");
        }}
      />
      <Text style={styles.version}>CrewPlay App 1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: space.lg, gap: space.lg, paddingBottom: 40 },
  name: { fontSize: 22, fontWeight: "800", color: colors.navy },
  muted: { fontSize: 13, color: colors.muted },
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
  version: { textAlign: "center", color: colors.muted, fontSize: 12 },
});
