import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Card, Empty, ErrorState, SectionTitle, SessionPhoto, Tag } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { openOfficial } from "@/lib/official";
import { colors, space } from "@/lib/theme";
import type { SessionDetail } from "@/lib/types";
import { useAppState } from "@/state/app-state";

export default function SessionDetailGate() {
  const { account } = useAppState();
  if (!account) return <Redirect href="/auth" />;
  return <SessionDetailScreen />;
}

function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAppState();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [error, setError] = useState<{ message: string; gone: boolean } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .session(id, profile)
      .then((result) => active && setSession(result.session))
      .catch(
        (err) =>
          active &&
          setError({ message: err instanceof Error ? err.message : "載入失敗", gone: err instanceof ApiError && err.status === 404 })
      );
    return () => {
      active = false;
    };
  }, [id, profile, reloadKey]);

  if (error?.gone) {
    return (
      <Empty
        title="找不到這個球局"
        message="它可能已經從 CrewPlay 官網下架。"
        action={<Button label="看其他球局" variant="secondary" onPress={() => router.replace("/")} style={{ marginTop: space.md }} />}
      />
    );
  }
  if (error) {
    const retry = () => {
      setError(null);
      setReloadKey((k) => k + 1);
    };
    return <ErrorState message={error.message} onRetry={retry} />;
  }
  if (!session) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.skyDark} />
      </View>
    );
  }

  const { booking, match } = session;
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <SessionPhoto uri={session.photoUrl} sport={session.sport} label={session.venue} />
      <View style={{ gap: space.xs }}>
        <Text style={styles.sport}>{session.sport}</Text>
        <Text style={styles.title}>{session.venue}</Text>
      </View>

      {session.warnings.length > 0 && (
        <Card style={styles.warning}>
          {session.warnings.map((warning) => (
            <View key={warning} style={styles.warningRow}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.warning} />
              <Text style={styles.warningText}>{warning}</Text>
            </View>
          ))}
        </Card>
      )}

      <Card style={{ gap: space.md }}>
        <Row label="時間" value={[session.daysLabel ?? "星期未標示", session.hoursLabel ?? "時間未標示"].join(" ")} />
        <Row label="程度" value={session.levelText ?? "未標示"} />
        <Row label="費用" value={session.feeLabel ?? "未標示"} />
        <Row label="地區" value={`${session.city}${session.district}`} />
        <Row label="地址" value={session.address || "未標示"} />
        <Button label="在 Google 地圖查看" variant="secondary" onPress={() => void Linking.openURL(session.mapsUrl).catch(() => undefined)} />
      </Card>

      <Card style={{ gap: space.sm }}>
        <SectionTitle>官網預約</SectionTitle>
        <Row label="下一場次" value={booking.next?.label ?? (booking.available ? "官網沒有列出" : "現在讀不到，請看官網")} />
        {booking.registered !== null && booking.capacity !== null && (
          <Row label="官網報名人數" value={`${booking.registered} / ${booking.capacity} 人`} />
        )}
        <Button label="前往官網預約" onPress={() => openOfficial(session.bookingUrl)} style={{ marginTop: space.xs }} />
        <Text style={styles.small}>
          會開啟 crewplay.tw 的預約頁。官網要用 LINE 或 Email 另外登入，是否報名成功以官網顯示為準，費用現場付給團主。
        </Text>
      </Card>

      {match && match.reasons.length > 0 && (
        <View>
          <SectionTitle>符合你的偏好</SectionTitle>
          <View style={styles.tags}>
            {match.reasons.map((reason) => (
              <Tag key={reason} label={reason} />
            ))}
          </View>
        </View>
      )}

      <Card>
        <SectionTitle>團主的介紹（原文）</SectionTitle>
        <Text style={styles.original} selectable>
          {session.introduce || "團主沒有填寫介紹。"}
        </Text>
      </Card>
    </ScrollView>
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
  title: { fontSize: 24, fontWeight: "800", color: colors.navy },
  row: { flexDirection: "row", justifyContent: "space-between", gap: space.lg },
  rowLabel: { fontSize: 14, color: colors.muted },
  rowValue: { fontSize: 14, fontWeight: "600", color: colors.text, flexShrink: 1, textAlign: "right" },
  small: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  warning: { gap: space.sm, backgroundColor: "#fffbeb", borderColor: "#fde68a" },
  warningRow: { flexDirection: "row", gap: space.sm },
  warningText: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  original: { fontSize: 14, color: colors.text, lineHeight: 22 },
});
