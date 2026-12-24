import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Chip, SectionTitle } from "@/components/ui";
import { BUDGETS, CITIES, DAYS, LEVELS, SLOTS, SPORTS } from "@/lib/options";
import { colors, radius, space } from "@/lib/theme";
import type { Day, Level, Slot, Sport } from "@/lib/types";
import { useAppState } from "@/state/app-state";

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export default function Onboarding() {
  const { account, profile, saveProfile } = useAppState();
  const { edit } = useLocalSearchParams<{ edit?: string }>();

  const [name, setName] = useState(profile?.name ?? account?.name ?? "");
  const [contact, setContact] = useState(profile?.contact ?? account?.email ?? "");
  const [sport, setSport] = useState<Sport>(profile?.sport ?? "羽球");
  const [city, setCity] = useState(profile?.city ?? "新北市");
  const [level, setLevel] = useState<Level>(profile?.level ?? "intermediate");
  const [days, setDays] = useState<Day[]>(profile?.days ?? []);
  const [slots, setSlots] = useState<Slot[]>(profile?.slots ?? []);
  const [budgetMax, setBudgetMax] = useState<number | null>(profile?.budgetMax ?? 200);
  const [error, setError] = useState<string | null>(null);

  if (!account) return <Redirect href="/auth" />;

  const submit = () => {
    if (!name.trim()) {
      setError("請輸入你的暱稱，報名時會顯示給主揪");
      return;
    }
    saveProfile({ name: name.trim(), contact: contact.trim(), sport, city, level, days, slots, budgetMax });
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{edit ? "編輯偏好" : "歡迎來到 CrewPlay"}</Text>
          <Text style={styles.subtitle}>
            告訴我們你的運動偏好，首頁會依此為你排序球局，AI 助理也會記得你的條件。
          </Text>

          <SectionTitle>暱稱</SectionTitle>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="例如：小宇"
            style={styles.input}
            maxLength={40}
            accessibilityLabel="暱稱"
          />

          <SectionTitle>聯絡方式（報名時預設帶入）</SectionTitle>
          <TextInput
            value={contact}
            onChangeText={setContact}
            placeholder="LINE ID、電話或 Email"
            autoCapitalize="none"
            style={styles.input}
            maxLength={80}
            accessibilityLabel="聯絡方式"
          />

          <SectionTitle>想打的運動</SectionTitle>
          <View style={styles.chips}>
            {SPORTS.map((s) => (
              <Chip key={s} label={s} selected={sport === s} onPress={() => setSport(s)} />
            ))}
          </View>

          <SectionTitle>地區</SectionTitle>
          <View style={styles.chips}>
            {CITIES.map((c) => (
              <Chip key={c} label={c} selected={city === c} onPress={() => setCity(c)} />
            ))}
          </View>

          <SectionTitle>程度</SectionTitle>
          <View style={styles.chips}>
            {LEVELS.map((l) => (
              <Chip key={l.value} label={l.label} selected={level === l.value} onPress={() => setLevel(l.value)} />
            ))}
          </View>

          <SectionTitle>方便的日子（可複選）</SectionTitle>
          <View style={styles.chips}>
            {DAYS.map((d) => (
              <Chip key={d} label={d} selected={days.includes(d)} onPress={() => setDays(toggle(days, d))} />
            ))}
          </View>

          <SectionTitle>方便的時段（可複選）</SectionTitle>
          <View style={styles.chips}>
            {SLOTS.map((s) => (
              <Chip key={s.value} label={s.label} selected={slots.includes(s.value)} onPress={() => setSlots(toggle(slots, s.value))} />
            ))}
          </View>

          <SectionTitle>每次預算（元）</SectionTitle>
          <View style={styles.chips}>
            {BUDGETS.map((b) => (
              <Chip key={b.label} label={b.label} selected={budgetMax === b.value} onPress={() => setBudgetMax(b.value)} />
            ))}
          </View>

          {error && <Text style={styles.error}>{error}</Text>}
          <Button label={edit ? "儲存偏好" : "開始探索"} onPress={submit} style={{ marginTop: space.xl }} />
          {edit ? <Button label="取消" variant="ghost" onPress={() => router.back()} /> : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: space.lg, paddingBottom: 40, gap: space.sm },
  title: { fontSize: 26, fontWeight: "800", color: colors.navy },
  subtitle: { fontSize: 14, color: colors.muted, marginBottom: space.md },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, marginBottom: space.sm },
  error: { color: colors.danger, marginTop: space.md },
});
