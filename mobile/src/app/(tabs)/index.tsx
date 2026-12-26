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
import { FilterSheet } from "@/components/FilterSheet";
import { SessionCard } from "@/components/SessionCard";
import { Button, Chip, Empty, ErrorState } from "@/components/ui";
import { api, type SessionFilters } from "@/lib/api";
import { CITIES, DAYS, SLOTS, SPORTS } from "@/lib/options";
import { colors, radius, space } from "@/lib/theme";
import type { SessionPage } from "@/lib/types";
import { useAppState } from "@/state/app-state";

const openSession = (id: string) => router.push({ pathname: "/session/[id]", params: { id } });

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString("zh-TW", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export default function Explore() {
  const { profile, apiUrl } = useAppState();
  const [filters, setFilters] = useState<SessionFilters>({});
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<"city" | "time" | null>(null);
  const [page, setPage] = useState<SessionPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const listRef = useRef<FlatList>(null);

  const load = useCallback(
    async (mode: "initial" | "refresh" = "initial") => {
      const id = ++requestId.current;
      if (mode === "initial") setLoading(true);
      else setRefreshing(true);
      setError(null);
      setLoadingMore(false);
      setMoreFailed(false);
      try {
        const data = await api.sessions({ ...filters, q: query }, profile);
        if (id !== requestId.current) return;
        setPage(data);
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
      } catch (err) {
        if (id === requestId.current) setError(err instanceof Error ? err.message : "載入失敗");
      } finally {
        if (id === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [filters, query, profile]
  );

  const loadMore = async () => {
    if (!page || loading || refreshing || loadingMore || page.sessions.length >= page.total) return;
    const id = requestId.current;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const next = await api.sessions({ ...filters, q: query }, profile, page.sessions.length);
      if (id !== requestId.current) return;
      // The list on the server can change between two pages, so the same team may come back.
      const seen = new Set(page.sessions.map((s) => s.id));
      const added = next.sessions.filter((s) => !seen.has(s.id));
      setPage({ ...next, sessions: [...page.sessions, ...added], total: added.length ? next.total : page.sessions.length });
    } catch {
      if (id === requestId.current) setMoreFailed(true);
    } finally {
      if (id === requestId.current) setLoadingMore(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => void load(), query ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, query, apiUrl]);

  const set = (change: SessionFilters) => setFilters((f) => ({ ...f, ...change }));
  const sports = page?.facets.sports ?? SPORTS.map((name) => ({ name, count: null }));
  const cities = page?.facets.cities ?? CITIES.map((name) => ({ name, count: null }));
  const withCount = ({ name, count }: { name: string; count: number | null }) => (count === null ? name : `${name} ${count}`);
  const slotName = SLOTS.find((s) => s.value === filters.slot)?.label;
  const timeName = [filters.day, slotName].filter(Boolean).join(" ");
  const filtered = Boolean(filters.sport || filters.city || filters.day || filters.slot || query);
  const clearAll = () => {
    setFilters({});
    setQuery("");
  };
  const doneLabel = loading || !page ? "查看結果" : `查看 ${page.total} 團`;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sub}>
          {profile ? (
            `嗨，${profile.name}。依你的偏好（${profile.sport}、${profile.city}）排序`
          ) : (
            <>
              <Text style={styles.login} onPress={() => router.push("/auth")} accessibilityRole="link">
                登入
              </Text>
              並設定偏好，就會優先列出適合你的球局
            </>
          )}
        </Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="搜尋球隊、場館、地址"
          placeholderTextColor={colors.muted}
          style={styles.search}
          maxLength={40}
          accessibilityLabel="搜尋球局"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>

      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          <Chip label="全部運動" selected={!filters.sport} onPress={() => set({ sport: undefined })} />
          {sports.map((s) => (
            <Chip
              key={s.name}
              label={withCount(s)}
              selected={filters.sport === s.name}
              onPress={() => set({ sport: filters.sport === s.name ? undefined : s.name })}
            />
          ))}
        </ScrollView>
        <View style={styles.filters}>
          <Chip label={filters.city ?? "全部地區"} icon="chevron-down" selected={Boolean(filters.city)} onPress={() => setSheet("city")} />
          <Chip label={timeName || "星期與時段"} icon="chevron-down" selected={Boolean(timeName)} onPress={() => setSheet("time")} />
          {filtered && (
            <Text style={styles.clear} onPress={clearAll} accessibilityRole="button">
              全部清除
            </Text>
          )}
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.skyDark} />
        </View>
      ) : error || !page ? (
        <ErrorState message={error ?? "載入失敗"} onRetry={() => void load()} />
      ) : (
        <FlatList
          ref={listRef}
          data={page.sessions}
          keyExtractor={(s) => s.id}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load("refresh")} />}
          onEndReached={() => void loadMore()}
          onEndReachedThreshold={0.6}
          ListHeaderComponent={
            <View style={styles.summary}>
              {page.stale && (
                <Text style={styles.notice}>目前連不上 CrewPlay 官網，以下是 {formatTime(page.updatedAt)} 讀到的資料。</Text>
              )}
              <Text style={styles.count}>共 {page.total} 團</Text>
              {page.unknownDay > 0 && (
                <Text style={styles.small}>
                  另有 {page.unknownDay} 團的介紹沒寫星期幾，沒有列在這裡。
                </Text>
              )}
            </View>
          }
          ListEmptyComponent={
            <Empty
              title="找不到符合的球局"
              message="試著換個地區、星期或搜尋文字"
              action={filtered ? <Button label="清除所有條件" variant="secondary" onPress={clearAll} style={{ marginTop: space.md }} /> : undefined}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={colors.skyDark} style={{ marginTop: space.lg }} />
            ) : moreFailed ? (
              <Button label="載入更多失敗，再試一次" variant="secondary" onPress={() => void loadMore()} style={{ marginTop: space.lg }} />
            ) : page.sessions.length ? (
              <Text style={styles.footer}>資料來自 CrewPlay 官網，更新於 {formatTime(page.updatedAt)}</Text>
            ) : undefined
          }
          renderItem={({ item }) => <SessionCard session={item} onPress={openSession} />}
        />
      )}

      <FilterSheet
        visible={sheet === "city"}
        title="地區"
        doneLabel={doneLabel}
        onClear={() => set({ city: undefined })}
        onClose={() => setSheet(null)}
      >
        <View style={styles.wrap}>
          <Chip label="全部地區" selected={!filters.city} onPress={() => set({ city: undefined })} />
          {cities.map((c) => (
            <Chip key={c.name} label={withCount(c)} selected={filters.city === c.name} onPress={() => set({ city: c.name })} />
          ))}
        </View>
      </FilterSheet>

      <FilterSheet
        visible={sheet === "time"}
        title="星期與時段"
        doneLabel={doneLabel}
        onClear={() => set({ day: undefined, slot: undefined })}
        onClose={() => setSheet(null)}
      >
        <View style={styles.wrap}>
          {DAYS.map((d) => (
            <Chip key={d} label={d} selected={filters.day === d} onPress={() => set({ day: filters.day === d ? undefined : d })} />
          ))}
        </View>
        <View style={styles.wrap}>
          {SLOTS.map((s) => (
            <Chip
              key={s.value}
              label={s.label}
              selected={filters.slot === s.value}
              onPress={() => set({ slot: filters.slot === s.value ? undefined : s.value })}
            />
          ))}
        </View>
        <Text style={styles.small}>只列出介紹裡有寫明星期或時間的球局。</Text>
      </FilterSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { padding: space.lg, paddingBottom: space.sm, gap: space.sm },
  sub: { fontSize: 13, color: colors.muted },
  login: { color: colors.skyDark, fontWeight: "700", textDecorationLine: "underline" },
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
  filters: { flexDirection: "row", alignItems: "center", paddingHorizontal: space.lg, paddingVertical: 6, gap: space.sm },
  clear: { fontSize: 14, fontWeight: "600", color: colors.skyDark, padding: space.xs },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  list: { padding: space.lg, paddingTop: space.sm },
  summary: { gap: space.xs, marginBottom: space.sm },
  notice: { fontSize: 13, color: colors.warning, fontWeight: "600" },
  count: { fontSize: 13, fontWeight: "700", color: colors.navy },
  small: { fontSize: 12, color: colors.muted },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  footer: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: space.lg },
});
