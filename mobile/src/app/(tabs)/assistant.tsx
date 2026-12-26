import { router, Tabs } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Button, Chip, SessionPhoto } from "@/components/ui";
import { api } from "@/lib/api";
import { openOfficial } from "@/lib/official";
import { colors, radius, space } from "@/lib/theme";
import type { AssistantReply, Recommendation, UserProfile } from "@/lib/types";
import { useAppState } from "@/state/app-state";

interface ChatItem {
  id: string;
  role: "user" | "bot";
  text: string;
  recommendations?: Recommendation[];
  link?: AssistantReply["link"];
  /** Set on a message that got no answer, so it can be sent again. */
  retry?: string;
}

const WELCOME: ChatItem = {
  id: "welcome",
  role: "bot",
  text: "嗨，我是 CrewPlay 助理。告訴我你想打什麼、在哪裡、什麼時候，我會從官網現有的球局幫你找。也可以問我怎麼報名或取消。",
};

const starters = (profile: UserProfile | null) => [
  `${profile?.city ?? "高雄市"}${profile?.sport ?? "羽球"}`,
  "新手友善的羽球",
  "週六下午匹克球",
  "怎麼取消報名？",
];

/** What the server needs to keep following the conversation; it stores nothing itself. */
interface Context {
  history: string[];
  shown?: string[];
  focusId?: string | null;
}

export default function Assistant() {
  const { profile } = useAppState();
  const [items, setItems] = useState<ChatItem[]>([WELCOME]);
  const [quickReplies, setQuickReplies] = useState<string[]>(() => starters(profile));
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const context = useRef<Context>({ history: [] });
  const conversation = useRef(0);
  const nextId = useRef(0);
  const listRef = useRef<FlatList<ChatItem>>(null);

  const add = (item: Omit<ChatItem, "id">) => {
    const id = String(nextId.current++);
    setItems((prev) => [...prev, { ...item, id }]);
  };

  const ask = async (text: string) => {
    const current = conversation.current;
    setQuickReplies([]);
    setLoading(true);
    try {
      const reply = await api.assistant({
        ...context.current,
        text,
        defaults: profile
          ? { sport: profile.sport, city: profile.city, level: profile.level, budgetMax: profile.budgetMax }
          : {},
      });
      if (current !== conversation.current) return;
      const cards = reply.recommendations;
      context.current = {
        history: [...context.current.history, text].slice(-10),
        shown: cards.length ? cards.map((c) => c.id) : context.current.shown,
        focusId: reply.focusId,
      };
      add({ role: "bot", text: reply.reply, recommendations: cards, link: reply.link });
      setQuickReplies(reply.quickReplies);
    } catch (err) {
      if (current !== conversation.current) return;
      add({ role: "bot", text: err instanceof Error ? err.message : "發生錯誤，請稍後再試", retry: text });
    } finally {
      if (current === conversation.current) setLoading(false);
    }
  };

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    add({ role: "user", text: trimmed });
    setDraft("");
    void ask(trimmed);
  };

  const retry = (item: ChatItem) => {
    if (loading || !item.retry) return;
    setItems((prev) => prev.filter((i) => i.id !== item.id));
    void ask(item.retry);
  };

  const startOver = () => {
    conversation.current++;
    context.current = { history: [] };
    setItems([WELCOME]);
    setQuickReplies(starters(profile));
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={90}
      style={styles.container}
    >
      <Tabs.Screen
        options={{
          headerRight: () =>
            items.length > 1 ? (
              <Text style={styles.startOver} onPress={startOver} accessibilityRole="button">
                重新開始
              </Text>
            ) : null,
        }}
      />
      <FlatList
        ref={listRef}
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => (
          <View style={[styles.bubbleWrap, item.role === "user" && { alignItems: "flex-end" }]}>
            <View style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.botBubble]}>
              <Text style={item.role === "user" ? styles.userText : styles.botText}>{item.text}</Text>
            </View>
            {item.recommendations?.map((team) => <TeamCard key={team.id} team={team} />)}
            {item.link ? <Button label={item.link.label} variant="secondary" onPress={() => openOfficial(item.link!.url)} /> : null}
            {item.retry ? <Button label="再試一次" variant="secondary" onPress={() => retry(item)} /> : null}
          </View>
        )}
        ListFooterComponent={loading ? <ActivityIndicator color={colors.skyDark} style={{ margin: space.md }} /> : undefined}
      />

      <View style={styles.composer}>
        {quickReplies.length > 0 && (
          <View style={styles.quick}>
            {quickReplies.map((q) => (
              <Chip key={q} label={q} onPress={() => (q === "重新開始" ? startOver() : send(q))} />
            ))}
          </View>
        )}
        <View style={styles.inputRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="例如：週三晚上三民區羽球，250 元內"
            placeholderTextColor={colors.muted}
            style={styles.input}
            maxLength={300}
            onSubmitEditing={() => send(draft)}
            submitBehavior="submit"
            returnKeyType="send"
            accessibilityLabel="訊息輸入框"
          />
          <Button label="送出" onPress={() => send(draft)} disabled={!draft.trim() || loading} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function TeamCard({ team }: { team: Recommendation }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`查看 ${team.title}`}
      onPress={() => router.push({ pathname: "/session/[id]", params: { id: team.id } })}
      style={({ pressed }) => [styles.team, pressed && { opacity: 0.85 }]}
    >
      <SessionPhoto uri={team.photoUrl} sport={team.sport} label={team.title} size="small" />
      <View style={styles.teamBody}>
        <Text style={styles.teamTitle} numberOfLines={2}>
          {team.title}
        </Text>
        <Text style={styles.teamMeta} numberOfLines={2}>
          {team.when}
        </Text>
        <Text style={styles.teamMeta} numberOfLines={1}>
          {team.place}
        </Text>
        <Text style={styles.teamFee} numberOfLines={1}>
          {team.feeLabel ?? "費用未標示"}
        </Text>
        {team.datedText ? (
          <Text style={styles.teamWarning}>介紹寫的是 {team.datedText}，請先確認是否還有開團</Text>
        ) : team.nextDate ? (
          <Text style={team.nextConflict ? styles.teamWarning : styles.teamNext}>
            官網下一場次 {team.nextDate}
            {team.nextConflict ? "，和團主的介紹不同，請先確認" : ""}
          </Text>
        ) : null}
        {team.differs.length > 0 && <Text style={styles.teamDiffers}>{team.differs.join("、")}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  startOver: { color: "#fff", fontSize: 14, fontWeight: "600", padding: space.md },
  list: { padding: space.lg, gap: space.md },
  bubbleWrap: { gap: space.sm, alignItems: "flex-start" },
  bubble: { maxWidth: "88%", paddingHorizontal: space.md, paddingVertical: 10, borderRadius: radius.lg },
  botBubble: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  userBubble: { backgroundColor: colors.skyDark },
  botText: { fontSize: 15, color: colors.text, lineHeight: 22 },
  userText: { fontSize: 15, color: "#fff", lineHeight: 22 },
  team: {
    width: "100%",
    flexDirection: "row",
    gap: space.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.md,
  },
  teamBody: { flex: 1, gap: 2 },
  teamTitle: { fontSize: 15, fontWeight: "700", color: colors.navy },
  teamMeta: { fontSize: 13, color: colors.muted },
  teamFee: { fontSize: 14, fontWeight: "700", color: colors.navy },
  teamNext: { fontSize: 12, color: colors.skyDark },
  teamDiffers: { fontSize: 12, fontWeight: "600", color: colors.navy2 },
  teamWarning: { fontSize: 12, color: colors.warning },
  composer: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.card, padding: space.md, gap: space.sm },
  quick: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  inputRow: { flexDirection: "row", gap: space.sm, alignItems: "center" },
  input: {
    flex: 1,
    minWidth: 0,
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
