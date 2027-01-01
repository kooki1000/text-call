import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, SplashScreen, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useRingingScreen } from "../call/useRingingScreen";
import { refreshAccount } from "../lib/account";
import { useColors } from "../theme";

// Stays up until Inter is ready, so no words change shape on screen.
void SplashScreen.preventAutoHideAsync();

/** After the screens, so that there is somewhere to go. */
function RingingScreen() {
  useRingingScreen();
  return null;
}

export default function Layout() {
  const [loaded, failed] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold });
  const ready = loaded || !!failed;
  const base = useColorScheme() === "dark" ? DarkTheme : DefaultTheme;
  const colors = useColors();

  useEffect(() => void refreshAccount(), []);

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;
  return (
    <SafeAreaProvider>
      {/* Without these, Android gets white strips above and below every screen. */}
      <KeyboardProvider statusBarTranslucent navigationBarTranslucent preserveEdgeToEdge>
        <ThemeProvider value={{ ...base, colors: { ...base.colors, background: colors.background } }}>
          <StatusBar style="auto" />
          <Stack screenOptions={{ headerShown: false }}>
            {/* A swipe would leave a call without hanging up. */}
            <Stack.Screen name="c/[id]" options={{ gestureEnabled: false }} />
          </Stack>
          <RingingScreen />
        </ThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
