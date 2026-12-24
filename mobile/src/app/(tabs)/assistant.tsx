import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Button, Chip } from "@/components/ui";
import { api } from "@/lib/api";
import { colors, radius, space } from "@/lib/theme";
import type { Recommendation } from "@/lib/types";
import { useAppState } from "@/state/app-state";

interface ChatItem {
  id: string;
  role: "user" | "bot";
  text: string;
  recommendations?: Recommendation[];
  webUrl?: string | null;
}

const WELCOME: ChatItem = {
  id: "welcome",
  role: "bot",
  text: "嗨，我是 CrewPlay AI 助理。用一句話告訴我你想打什麼、在哪裡、什麼時候，我來幫你找球局。",
};

export default function Assistant() {
  const { profile } = useAppState();
  const [items, setItems] = useState<ChatItem[]>([WELCOME]);
  const [quickReplies, setQuickReplies] = useState<string[]>([
    "週三晚上想打羽球",
    "週末找桌球",
    "新手想找籃球",
  ]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const history = useRef<string[]>([]);
  const listRef = useRef<FlatList<ChatItem>>(null);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    setItems((prev) => [...prev, { id: `u${Date.now()}`, role: "user", text: trimmed }]);
    setDraft("");
    setQuickReplies([]);
    setLoading(true);
    try {
      const reply = await api.assistant({
        text: trimmed,
        history: history.current,
        defaults: profile
          ? { sport: profile.sport, city: profile.city, level: profile.level, budgetMax: profile.budgetMax }
          : {},
      });
      history.current = [...history.current, trimmed].slice(-10);
      setItems((prev) => [
        ...prev,
        { id: `b${Date.now()}`, role: "bot", text: reply.reply, recommendations: reply.recommendations, webUrl: reply.webUrl },
      ]);
      setQuickReplies(reply.quickReplies);
    } catch (err) {
      setItems((prev) => [
        ...prev,
        { id: `e${Date.now()}`, role: "bot", text: err instanceof Error ? err.message : "發生錯誤，請稍後再試" },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
      style={styles.container}
    >
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => (
          <View style={[styles.bubbleWrap, item.role === "user" && { alignItems: "flex-end" }]}>
            <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.botBubble]}>
              <Text style={item.role === "user" ? styles.userText : styles.botText}>{item.text}</Text>
            </View>
            {item.recommendations?.map((rec) =>
              rec.kind === "session" ? (
                <Pressable
                  key={rec.id}
                  accessibilityRole="button"
                  accessibilityLabel={`查看 ${rec.title}`}
                  onPress={() => router.push({ pathname: "/session/[id]", params: { id: rec.id } })}
                  style={styles.rec}
                >
                  <View style={styles.recHeader}>
                    <Text style={styles.recTitle}>{rec.title}</Text>
                    <Text style={styles.recScore}>匹配 {rec.score}</Text>
                  </View>
                  <Text style={styles.recSub}>{rec.subtitle}</Text>
                  {rec.reasons[0] ? <Text style={styles.recReason}>{rec.reasons.slice(0, 2).join("、")}</Text> : null}
                </Pressable>
              ) : (
                <View key={rec.id} style={styles.rec}>
                  <Text style={styles.recTitle}>{rec.title}</Text>
                  <Text style={styles.recSub}>{rec.subtitle}</Text>
                </View>
              )
            )}
            {item.webUrl ? (
              <Button label="前往網頁版" variant="secondary" onPress={() => void Linking.openURL(item.webUrl!)} style={{ marginTop: space.sm }} />
            ) : null}
          </View>
        )}
        ListFooterComponent={loading ? <ActivityIndicator color={colors.skyDark} style={{ margin: space.md }} /> : undefined}
      />

      <View style={styles.composer}>
        {quickReplies.length > 0 && (
          <View style={styles.quick}>
            {quickReplies.map((q) => (
              <Chip key={q} label={q} onPress={() => void send(q)} />
            ))}
          </View>
        )}
        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="輸入你想打的球…"
            style={styles.input}
            maxLength={300}
            onSubmitEditing={() => void send(draft)}
            returnKeyType="send"
            accessibilityLabel="訊息輸入框"
          />
          <Button label="送出" onPress={() => void send(draft)} disabled={!draft.trim() || loading} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  list: { padding: space.lg, gap: space.md },
  bubbleWrap: { gap: space.sm, alignItems: "flex-start" },
  bubble: { maxWidth: "85%", paddingHorizontal: space.md, paddingVertical: 10, borderRadius: radius.lg },
  botBubble: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  userBubble: { backgroundColor: colors.skyDark },
  botText: { fontSize: 15, color: colors.text, lineHeight: 21 },
  userText: { fontSize: 15, color: "#fff", lineHeight: 21 },
  rec: {
    width: "92%",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.sky,
    borderRadius: radius.md,
    padding: space.md,
    gap: 2,
  },
  recHeader: { flexDirection: "row", justifyContent: "space-between" },
  recTitle: { fontSize: 15, fontWeight: "700", color: colors.navy, flexShrink: 1 },
  recScore: { fontSize: 12, fontWeight: "700", color: colors.skyDark },
  recSub: { fontSize: 13, color: colors.muted },
  recReason: { fontSize: 12, color: colors.skyDark, marginTop: 2 },
  composer: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card, padding: space.md, gap: space.sm },
  quick: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  inputRow: { flexDirection: "row", gap: space.sm, alignItems: "center" },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
});
