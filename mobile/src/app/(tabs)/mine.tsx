import { router } from "expo-router";
import { FlatList, Linking, StyleSheet, Text, View } from "react-native";
import { Button, Card, Empty, Tag } from "@/components/ui";
import { levelLabel } from "@/lib/options";
import { colors, space } from "@/lib/theme";
import { useAppState } from "@/state/app-state";

export default function Mine() {
  const { registrations } = useAppState();

  return (
    <FlatList
      data={registrations}
      keyExtractor={(r) => r.id}
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={styles.list}
      ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
      ListEmptyComponent={
        <Empty
          title="還沒有報名的球局"
          message="到「探索球局」找一場適合你的球局，報名後會顯示在這裡。"
          action={<Button label="去探索球局" onPress={() => router.push("/")} style={{ marginTop: space.md }} />}
        />
      }
      renderItem={({ item }) => (
        <Card style={{ gap: 6 }}>
          <View style={styles.header}>
            <Text style={styles.sport}>{item.session.sport}</Text>
            <Tag label="已報名" color={colors.success} />
          </View>
          <Text style={styles.title}>{item.session.venue}</Text>
          <Text style={styles.meta}>
            {item.session.day} {item.session.timeLabel} · {item.session.city}
            {item.session.district} · {levelLabel(item.session.level)} · NT$ {item.session.price}
          </Text>
          <Text style={styles.meta}>主揪 {item.session.host} 會與你聯絡確認</Text>
          <Text style={styles.small}>報名時間：{new Date(item.createdAt).toLocaleString("zh-TW")}</Text>
          <View style={styles.actions}>
            <Button label="查看詳情" variant="secondary" onPress={() => router.push({ pathname: "/session/[id]", params: { id: item.session.id } })} style={{ flex: 1 }} />
          </View>
        </Card>
      )}
      ListFooterComponent={
        registrations.length ? (
          <Text style={styles.footer} onPress={() => void Linking.openURL("https://www.crewplay.tw")}>
            如需取消或更改，請直接聯絡主揪或客服
          </Text>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, flexGrow: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sport: { fontSize: 13, fontWeight: "700", color: colors.skyDark },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
  small: { fontSize: 12, color: colors.muted },
  actions: { flexDirection: "row", marginTop: space.sm },
  footer: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: space.lg },
});
