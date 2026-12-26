import { FlatList, StyleSheet, Text, View } from "react-native";
import { Button, Card, SectionTitle, Tag } from "@/components/ui";
import { MY_BOOKINGS_URL, openOfficial } from "@/lib/official";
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
      ListHeaderComponent={
        <View style={{ gap: space.lg, marginBottom: space.md }}>
          <Card style={{ gap: space.sm }}>
            <SectionTitle>官網的預約</SectionTitle>
            <Text style={styles.body}>
              報名、查詢與取消都在 CrewPlay 官網進行，App 看不到你在官網的報名。請用報名時的 LINE 或 Email 登入官網查看。
            </Text>
            <Button label="開啟官網的「我的預約」" onPress={() => openOfficial(MY_BOOKINGS_URL)} style={{ marginTop: space.xs }} />
          </Card>
          {registrations.length > 0 && (
            <View>
              <SectionTitle>舊版 App 的紀錄</SectionTitle>
              <Text style={styles.small}>這些是舊版 App 的示範球局，沒有送到官網，也不代表已經報名成功。</Text>
            </View>
          )}
        </View>
      }
      renderItem={({ item }) => (
        <Card style={{ gap: 6 }}>
          <View style={styles.header}>
            <Text style={styles.sport}>{item.session.sport}</Text>
            <Tag label="舊紀錄" color={colors.muted} />
          </View>
          <Text style={styles.title}>{item.session.venue}</Text>
          <Text style={styles.small}>
            {item.session.day} {item.session.timeLabel} · {item.session.city}
            {item.session.district} · {levelLabel(item.session.level)} · NT$ {item.session.price}
          </Text>
          <Text style={styles.small}>送出時間：{new Date(item.createdAt).toLocaleString("zh-TW")}</Text>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: space.lg, flexGrow: 1 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sport: { fontSize: 13, fontWeight: "700", color: colors.skyDark },
  title: { fontSize: 17, fontWeight: "700", color: colors.text },
  body: { fontSize: 14, color: colors.text, lineHeight: 21 },
  small: { fontSize: 13, color: colors.muted, lineHeight: 19 },
});
