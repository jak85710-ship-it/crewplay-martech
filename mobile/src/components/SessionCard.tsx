import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SessionPhoto, Tag } from "@/components/ui";
import { colors, radius, space } from "@/lib/theme";
import { levelLabel } from "@/lib/options";
import type { Session } from "@/lib/types";

export function SessionCard({
  session,
  registered,
  onPress,
}: {
  session: Session;
  registered?: boolean;
  onPress: () => void;
}) {
  const score = session.match?.score ?? 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${session.venue}，${session.day} ${session.timeLabel}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
    >
      {session.photo && <SessionPhoto path={session.photo} label={session.venue} style={{ marginBottom: space.xs }} />}
      <View style={styles.header}>
        <Text style={styles.sport}>{session.sport}</Text>
        {score >= 60 && <Tag label={`匹配 ${score}`} />}
        {registered && <Tag label="已報名" color={colors.success} />}
        <Text style={styles.price}>NT$ {session.price}</Text>
      </View>
      <Text style={styles.title}>{session.venue}</Text>
      <View style={styles.row}>
        <Ionicons name="time-outline" size={15} color={colors.muted} />
        <Text style={styles.meta}>
          {session.day} {session.timeLabel}
        </Text>
        <Ionicons name="location-outline" size={15} color={colors.muted} style={{ marginLeft: space.md }} />
        <Text style={styles.meta}>{session.district}</Text>
      </View>
      <View style={styles.footer}>
        <Tag label={levelLabel(session.level)} color={colors.navy} />
        <Text style={[styles.meta, session.spotsLeft <= 3 && { color: colors.warning, fontWeight: "600" }]}>
          剩 {session.spotsLeft} 位 · 主揪 {session.host}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
    gap: 6,
  },
  header: { flexDirection: "row", alignItems: "center", gap: space.sm },
  sport: { fontSize: 13, fontWeight: "700", color: colors.skyDark },
  price: { marginLeft: "auto", fontSize: 15, fontWeight: "700", color: colors.navy },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  row: { flexDirection: "row", alignItems: "center", gap: 4 },
  meta: { fontSize: 13, color: colors.muted },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
});
