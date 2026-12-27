import { useEffect, useState } from "react";
import { Text } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { fonts } from "../theme";

/** Half of a 1.1s blink. */
const BLINK_MS = 550;

/**
 * The typing caret: solid while someone types, blinking when they stop. It is a
 * character, so it sits after the last word and can't wrap away from it.
 */
export function Caret({ color, size, typing = false }: { color: string; size?: number; typing?: boolean }) {
  const still = useReducedMotion();
  const [lit, setLit] = useState(true);
  const blinking = !typing && !still;

  useEffect(() => {
    if (!blinking) return;
    const timer = setInterval(() => setLit((on) => !on), BLINK_MS);
    return () => clearInterval(timer);
  }, [blinking]);

  return (
    <Text
      accessibilityElementsHidden
      importantForAccessibility="no"
      style={{ fontFamily: fonts.regular, fontSize: size, color: lit || !blinking ? color : "transparent" }}
    >
      |
    </Text>
  );
}
