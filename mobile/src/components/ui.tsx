import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors, radius, space } from "@/lib/theme";

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        buttonStyles[variant],
        inactive && { opacity: 0.5 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? "#fff" : colors.navy} />
      ) : (
        <Text style={[styles.buttonText, textStyles[variant]]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  icon,
  onPress,
}: {
  label: string;
  selected?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
      {icon && <Ionicons name={icon} size={14} color={selected ? "#fff" : colors.navy} />}
    </Pressable>
  );
}

const SPORT_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  羽球: "tennisball-outline",
  匹克球: "tennisball-outline",
  桌球: "tennisball-outline",
  排球: "football-outline",
  籃球: "basketball-outline",
  棒球: "baseball-outline",
  場館: "business-outline",
};

/** The team's own photo, or a plain sport tile when it has none or the photo fails to load. */
export function SessionPhoto({
  uri,
  sport,
  label,
  size = "large",
  style,
}: {
  uri: string | null;
  sport: string;
  label: string;
  size?: "large" | "small";
  style?: StyleProp<ViewStyle>;
}) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const small = size === "small";
  return (
    <View style={[small ? styles.photoSmall : styles.photo, style]}>
      {uri && uri !== failedUri ? (
        <Image
          source={{ uri }}
          style={styles.photoImage}
          resizeMode="cover"
          onError={() => setFailedUri(uri)}
          accessibilityLabel={`${label} 的照片`}
        />
      ) : (
        <View style={styles.photoEmpty}>
          <Ionicons name={SPORT_ICONS[sport] ?? "people-outline"} size={small ? 26 : 40} color={colors.skyDark} />
          <Text style={styles.photoEmptyText}>{sport}</Text>
        </View>
      )}
    </View>
  );
}

export function Tag({ label, color = colors.skyDark }: { label: string; color?: string }) {
  return (
    <View style={[styles.tag, { backgroundColor: `${color}1a`, borderColor: `${color}55` }]}>
      <Text style={[styles.tagText, { color }]}>{label}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function Empty({
  title,
  message,
  action,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {message ? <Text style={styles.emptyMessage}>{message}</Text> : null}
      {action}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Empty
      title="載入失敗"
      message={message}
      action={<Button label="重試" onPress={onRetry} variant="secondary" style={{ marginTop: space.md }} />}
    />
  );
}

const buttonStyles = StyleSheet.create({
  primary: { backgroundColor: colors.skyDark },
  secondary: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  ghost: { backgroundColor: "transparent" },
  danger: { backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca" },
});

const textStyles = StyleSheet.create({
  primary: { color: "#fff" },
  secondary: { color: colors.navy },
  ghost: { color: colors.skyDark },
  danger: { color: colors.danger },
});

const styles = StyleSheet.create({
  photo: {
    width: "100%",
    aspectRatio: 1.75,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.border,
  },
  photoSmall: { width: 84, height: 84, borderRadius: radius.md, overflow: "hidden", backgroundColor: colors.sky50 },
  photoImage: { width: "100%", height: "100%" },
  photoEmpty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: colors.sky50 },
  photoEmptyText: { fontSize: 12, fontWeight: "700", color: colors.skyDark },
  button: {
    minHeight: 46,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: space.lg,
  },
  buttonText: { fontSize: 15, fontWeight: "700" },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipSelected: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 14, color: colors.navy },
  chipTextSelected: { color: "#fff", fontWeight: "600" },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
  },
  tagText: { fontSize: 12, fontWeight: "600" },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.lg,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.text, marginBottom: space.sm },
  empty: { alignItems: "center", padding: space.xl },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: colors.text },
  emptyMessage: { fontSize: 14, color: colors.muted, textAlign: "center", marginTop: space.sm },
});
