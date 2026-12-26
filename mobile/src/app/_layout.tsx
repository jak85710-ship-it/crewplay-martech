import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppStateProvider, useAppState } from "@/state/app-state";
import { colors } from "@/lib/theme";

// Screens read saved preferences once on mount, so wait for storage before rendering them.
function Navigator() {
  const { ready } = useAppState();

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.skyDark} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.navy,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: colors.bg },
        // iOS takes the style from the top screen and ignores <StatusBar>.
        statusBarStyle: "dark",
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "返回", statusBarStyle: "light" }} />
      <Stack.Screen name="auth" options={{ headerShown: false }} />
      <Stack.Screen name="auth-callback" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ title: "個人偏好", headerBackVisible: false }} />
      <Stack.Screen name="session/[id]" options={{ title: "球局詳情" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <StatusBar style="dark" />
        <Navigator />
      </AppStateProvider>
    </SafeAreaProvider>
  );
}
