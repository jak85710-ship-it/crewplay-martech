import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, SectionTitle } from "@/components/ui";
import { colors, radius, space } from "@/lib/theme";

export function FilterSheet({
  visible,
  title,
  doneLabel,
  onClear,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  doneLabel: string;
  onClear: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.fill}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="關閉篩選" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
          <View style={styles.header}>
            <SectionTitle>{title}</SectionTitle>
            <Text style={styles.clear} onPress={onClear} accessibilityRole="button">
              清除
            </Text>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={{ gap: space.md }}>
            {children}
          </ScrollView>
          <Button label={doneLabel} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(15, 39, 68, 0.4)" },
  sheet: {
    maxHeight: "80%",
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  scroll: { flexGrow: 0 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  clear: { fontSize: 14, fontWeight: "600", color: colors.skyDark, padding: space.xs },
});
