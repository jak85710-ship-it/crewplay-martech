import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Button, Card, ErrorState, SectionTitle, SessionPhoto, Tag } from "@/components/ui";
import { api } from "@/lib/api";
import { levelLabel } from "@/lib/options";
import { colors, radius, space } from "@/lib/theme";
import type { Session } from "@/lib/types";
import { useAppState } from "@/state/app-state";

export default function SessionDetailGate() {
  const { account } = useAppState();
  if (!account) return <Redirect href="/auth" />;
  return <SessionDetail />;
}

function SessionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile, registrations, deviceId, addRegistration } = useAppState();
  const [session, setSession] = useState<Session | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState(profile?.name ?? "");
  const [contact, setContact] = useState(profile?.contact ?? "");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const registered = registrations.find((r) => r.session.id === id);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .session(id, profile)
      .then((result) => active && setSession(result.session))
      .catch((err) => active && setLoadError(err instanceof Error ? err.message : "載入失敗"));
    return () => {
      active = false;
    };
  }, [id, profile, reloadKey]);

  const retry = () => {
    setLoadError(null);
    setReloadKey((k) => k + 1);
  };

  const submit = async () => {
    if (!session) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await api.join(session.id, { name, contact, note, deviceId });
      addRegistration({
        id: result.registration.id,
        status: result.registration.status,
        createdAt: result.registration.createdAt,
        session: {
          id: session.id,
          venue: session.venue,
          host: session.host,
          sport: session.sport,
          city: session.city,
          district: session.district,
          day: session.day,
          timeLabel: session.timeLabel,
          price: session.price,
          level: session.level,
        },
      });
      setFormOpen(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "報名失敗");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) return <ErrorState message={loadError} onRetry={retry} />;
  if (!session) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.skyDark} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {session.photo && <SessionPhoto path={session.photo} label={session.venue} />}
        <Text style={styles.sport}>{session.sport}</Text>
        <Text style={styles.title}>{session.venue}</Text>

        <Card style={{ gap: space.sm }}>
          <Row label="時間" value={`${session.day} ${session.timeLabel}`} />
          <Row label="地點" value={`${session.city}${session.district}`} />
          <Row label="程度" value={levelLabel(session.level)} />
          <Row label="費用" value={`NT$ ${session.price} / 人`} />
          <Row label="主揪" value={session.host} />
          <Row label="名額" value={`剩 ${session.spotsLeft} 位`} />
        </Card>

        {session.match && session.match.reasons.length > 0 && (
          <View>
            <SectionTitle>為什麼推薦給你（匹配 {session.match.score}）</SectionTitle>
            <View style={styles.tags}>
              {session.match.reasons.map((reason) => (
                <Tag key={reason} label={reason} />
              ))}
            </View>
          </View>
        )}

        {registered ? (
          <Card style={styles.success}>
            <Text style={styles.successTitle}>已完成報名</Text>
            <Text style={styles.successText}>
              報名已送出，主揪會透過你留的聯絡方式與你確認。
            </Text>
            <Button label="查看我的球局" variant="secondary" onPress={() => router.push("/mine")} style={{ marginTop: space.md }} />
          </Card>
        ) : formOpen ? (
          <Card style={{ gap: space.sm }}>
            <SectionTitle>確認報名資料</SectionTitle>
            <TextInput value={name} onChangeText={setName} placeholder="姓名或暱稱" style={styles.input} maxLength={40} accessibilityLabel="姓名" />
            <TextInput
              value={contact}
              onChangeText={setContact}
              placeholder="聯絡方式（LINE ID、電話或 Email）"
              autoCapitalize="none"
              style={styles.input}
              maxLength={80}
              accessibilityLabel="聯絡方式"
            />
            <TextInput value={note} onChangeText={setNote} placeholder="備註（選填）" style={styles.input} maxLength={200} accessibilityLabel="備註" />
            {submitError && <Text style={styles.error}>{submitError}</Text>}
            <Button label="送出報名" onPress={() => void submit()} loading={submitting} disabled={!name.trim() || contact.trim().length < 3} />
            <Button label="取消" variant="ghost" onPress={() => setFormOpen(false)} />
          </Card>
        ) : (
          <Button label="我要報名" onPress={() => setFormOpen(true)} disabled={session.spotsLeft <= 0} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: space.lg, gap: space.lg, paddingBottom: 40 },
  sport: { fontSize: 13, fontWeight: "700", color: colors.skyDark },
  title: { fontSize: 24, fontWeight: "800", color: colors.navy, marginTop: -space.md },
  row: { flexDirection: "row", justifyContent: "space-between" },
  rowLabel: { fontSize: 14, color: colors.muted },
  rowValue: { fontSize: 14, fontWeight: "600", color: colors.text },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 13 },
  success: { backgroundColor: "#f0fdf4", borderColor: "#bbf7d0" },
  successTitle: { fontSize: 16, fontWeight: "700", color: colors.success },
  successText: { fontSize: 14, color: colors.text, marginTop: 4 },
});
