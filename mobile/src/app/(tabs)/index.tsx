import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Empty, ErrorState, Chip } from "@/components/ui";
import { SessionCard } from "@/components/SessionCard";
import { api } from "@/lib/api";
import { DAYS, SPORTS } from "@/lib/options";
import { colors, radius, space } from "@/lib/theme";
import type { Session } from "@/lib/types";
import { useAppState } from "@/state/app-state";

export default function Explore() {
  const { profile, registrations, apiUrl } = useAppState();
  const [sport, setSport] = useState<string | undefined>();
  const [day, setDay] = useState<string | undefined>();
  const [query, setQuery] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      const id = ++requestId.current;
      if (mode === "initial") setLoading(true);
      else setRefreshing(true);
      setError(null);
      try {
        const data = await api.sessions({ sport, day, q: query }, profile);
        if (id === requestId.current) setSessions(data.sessions);
      } catch (err) {
        if (id === requestId.current) setError(err instanceof Error ? err.message : "載入失敗");
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [sport, day, query, profile]
  );

  useEffect(() => {
    const timer = setTimeout(() => void load(), query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query, apiUrl]);

  const registeredIds = new Set(registrations.map((r) => r.session.id));

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.greeting}>嗨，{profile?.name}</Text>
        <Text style={styles.sub}>
          依你的偏好（{profile?.sport}、{profile?.city}）為你排序
        </Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="搜尋場館、地區、主揪"
          style={styles.search}
          accessibilityLabel="搜尋球局"
          returnKeyType="search"
        />
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Chip label="全部運動" selected={!sport} onPress={() => setSport(undefined)} />
          {SPORTS.map((s) => (
            <Chip key={s} label={s} selected={sport === s} onPress={() => setSport(sport === s ? undefined : s)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Chip label="每天" selected={!day} onPress={() => setDay(undefined)} />
          {DAYS.map((d) => (
            <Chip key={d} label={d} selected={day === d} onPress={() => setDay(day === d ? undefined : d)} />
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.skyDark} />
        </View>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={(s) => s.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load("refresh")} />}
          ListEmptyComponent={<Empty title="找不到符合的球局" message="試著放寬運動、日期或搜尋條件" />}
          ListFooterComponent={
            sessions.length ? <Text style={styles.footer}>目前為示範球局資料</Text> : undefined
          }
          renderItem={({ item }) => (
            <SessionCard
              session={item}
              registered={registeredIds.has(item.id)}
              onPress={() => router.push({ pathname: "/session/[id]", params: { id: item.id } })}
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: space.lg, paddingBottom: space.sm, gap: 4 },
  greeting: { fontSize: 22, fontWeight: "800", color: colors.navy },
  sub: { fontSize: 13, color: colors.muted, marginBottom: space.sm },
  search: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  filters: { paddingHorizontal: space.lg, paddingVertical: 6, gap: space.sm },
  list: { padding: space.lg },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  footer: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: space.lg },
});
