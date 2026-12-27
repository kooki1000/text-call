import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { APP_NAME } from "../../../shared/app";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Hero } from "../ui/Hero";
import { Pitch } from "../ui/Pitch";
import { Screen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

/** The first screen of a phone that isn't signed in. */
export function Welcome() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Screen blueTop>
      <Hero
        top={
          <Txt weight="semibold" color={colors.onAccent}>
            {APP_NAME}
          </Txt>
        }
      >
        <Pitch lede="Call a friend and watch each other type. What you type is never saved." />
      </Hero>
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <Button label="Create account" onPress={() => router.push("/sign-up")} />
        <Button label="Sign in" variant="secondary" onPress={() => router.push("/sign-in")} />
        <Button label="Call without an account" variant="ghost" onPress={() => router.push("/guest")} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 12, paddingHorizontal: 20, paddingTop: 20 },
});
