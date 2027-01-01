import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useColors } from "../theme";
import { Caret } from "./Caret";
import { Txt, titleLine } from "./Txt";

/** The headline on blue, with its caret, and what the app does under it. */
export function Pitch({ lede, small }: { lede: string; small?: boolean }) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  // Smaller with the keyboard open, to leave room for a form.
  const size = small ? 32 : width < 380 ? 36 : 40;
  return (
    <View style={styles.pitch}>
      <Txt
        accessibilityRole="header"
        size={size}
        weight="semibold"
        color={colors.onAccent}
        style={{ lineHeight: titleLine(size), letterSpacing: size * -0.03 }}
      >
        {"A phone call,\nmade of typing"}
        <Caret color={colors.onAccent} size={size} />
      </Txt>
      {!small && (
        <Txt color={colors.onAccentQuiet} style={styles.lede}>
          {lede}
        </Txt>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pitch: { gap: 16 },
  lede: { maxWidth: 310 },
});
