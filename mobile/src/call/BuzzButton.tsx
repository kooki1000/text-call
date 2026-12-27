import { Pressable, StyleSheet, useWindowDimensions } from "react-native";
import { useColors } from "../theme";
import { pressed } from "../ui/Button";
import { BuzzIcon } from "../ui/icons";
import { Txt } from "../ui/Txt";

interface Props {
  /** A buzz has just gone, so the button waits. */
  sent: boolean;
  /** Nobody can be reached right now. */
  unreachable: boolean;
  onPress: () => void;
}

/** Shakes everyone else's screen. It sits on your blue half. */
export function BuzzButton({ sent, unreachable, onPress }: Props) {
  const colors = useColors();
  // A narrow phone has no room for the icon, once "N left" shows too.
  const narrow = useWindowDimensions().width < 360;
  const disabled = sent || unreachable;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed: down }) => [
        styles.button,
        // Room for "Buzzed", so what's beside it stays put.
        { minWidth: narrow ? 76 : 96 },
        disabled && styles.off,
        down && pressed,
      ]}
    >
      {!narrow && <BuzzIcon color={colors.onAccent} />}
      <Txt weight="medium" color={colors.onAccent}>
        {sent ? "Buzzed" : "Buzz"}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // The word ends at the screen's side margin, like End call above it.
  button: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 8, height: 44 },
  off: { opacity: 0.5 },
});
