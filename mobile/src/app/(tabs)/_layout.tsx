import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs, useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View, type ColorValue } from "react-native";
import { colors } from "@/lib/theme";
import { useAppState } from "@/state/app-state";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

function TabIcon({
  name,
  focusedName,
  focused,
  color,
  size,
}: {
  name: IconName;
  focusedName: IconName;
  focused: boolean;
  color: ColorValue;
  size: number;
}) {
  return <Ionicons name={focused ? focusedName : name} size={size} color={color as string} />;
}

const icon = (name: IconName, focusedName: IconName) =>
  function renderIcon(props: { color: ColorValue; focused: boolean; size: number }) {
    return <TabIcon name={name} focusedName={focusedName} {...props} />;
  };

export default function TabsLayout() {
  const { ready, account, profile } = useAppState();
  const focused = useIsFocused();

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.skyDark} />
      </View>
    );
  }
  if (account && !profile) return <Redirect href="/onboarding" />;

  return (
    <>
      {/* The tabs have a navy header; screens pushed on top of them go back to the dark status bar. */}
      {focused && <StatusBar style="light" />}
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.skyDark,
          tabBarInactiveTintColor: colors.muted,
          headerStyle: { backgroundColor: colors.navy },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "700" },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "探索球局", tabBarIcon: icon("search-outline", "search") }} />
        <Tabs.Screen name="assistant" options={{ title: "AI 助理", tabBarIcon: icon("sparkles-outline", "sparkles") }} />
        <Tabs.Screen name="mine" options={{ title: "我的球局", tabBarIcon: icon("calendar-outline", "calendar") }} />
        <Tabs.Screen name="profile" options={{ title: "我的", tabBarIcon: icon("person-outline", "person") }} />
      </Tabs>
    </>
  );
}
