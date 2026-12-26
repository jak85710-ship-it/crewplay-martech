import { Ionicons } from "@expo/vector-icons";
import { memo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SessionPhoto, Tag } from "@/components/ui";
import { colors, radius, space } from "@/lib/theme";
import type { Session } from "@/lib/types";

export const SessionCard = memo(function SessionCard({ session, onPress }: { session: Session; onPress: (id: string) => void }) {
  const score = session.match?.score ?? 0;
  const when = [session.daysLabel ?? "星期未標示", session.hoursLabel ?? "時間未標示"].join(" ");
  const fee = session.feeLabel ?? "費用未標示";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${session.venue}，${session.sport}，${session.city}${session.district}，${when}，${fee}`}
      onPress={() => onPress(session.id)}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      <SessionPhoto uri={session.photoUrl} sport={session.sport} label={session.venue} size="small" />
      <View style={styles.body}>
        <View style={styles.header}>
          <Text style={styles.sport}>{session.sport}</Text>
          {score >= 60 && <Tag label={`匹配 ${score}`} />}
          {session.datedText && <Tag label="日期較早或單次" color={colors.warning} />}
        </View>
        <Text style={styles.title} numberOfLines={2}>
          {session.venue}
        </Text>
        <View style={styles.row}>
          <Ionicons name="time-outline" size={14} color={colors.muted} />
          <Text style={styles.meta} numberOfLines={2}>
            {when}
          </Text>
        </View>
        <View style={styles.row}>
          <Ionicons name="location-outline" size={14} color={colors.muted} />
          <Text style={styles.meta} numberOfLines={1}>
            {session.city}
            {session.district}
          </Text>
        </View>
        <Text style={styles.fee} numberOfLines={1}>
          {fee}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          程度：{session.levelText ?? "未標示"}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
  },
  body: { flex: 1, gap: 3 },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  sport: { fontSize: 13, fontWeight: "700", color: colors.skyDark },
  title: { fontSize: 16, fontWeight: "700", color: colors.text },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  meta: { fontSize: 13, color: colors.muted, flexShrink: 1 },
  fee: { fontSize: 14, fontWeight: "700", color: colors.navy },
});
