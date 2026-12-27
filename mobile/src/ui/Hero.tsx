import { router } from "expo-router";
import type { ReactNode } from "react";
import { Keyboard, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../theme";
import { BackIcon } from "./icons";

interface Props {
  children: ReactNode;
  /** A chevron back to the screen before. */
  back?: boolean;
  /** At the start and end of the top row. */
  top?: ReactNode;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** The blue block at the top of a screen, with its words at the bottom of it. */
export function Hero({ children, back, top, action, style }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.hero, { paddingTop: insets.top + 8, backgroundColor: colors.accent }, style]}>
      <View style={styles.row}>
        {back && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => {
              // Lets a field save what is in it.
              Keyboard.dismiss();
              router.back();
            }}
            style={styles.back}
          >
            <BackIcon color={colors.onAccent} />
          </Pressable>
        )}
        {top}
        <View style={styles.space} />
        {action}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexGrow: 1, justifyContent: "space-between", gap: 20, paddingHorizontal: 20, paddingBottom: 28 },
  row: { flexDirection: "row", alignItems: "center", height: 44 },
  // The chevron sits at the side margin, in a target big enough to tap.
  back: { width: 44, height: 44, marginLeft: -12, alignItems: "center", justifyContent: "center" },
  space: { flex: 1 },
});
