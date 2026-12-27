import type { ComponentType } from "react";
import { ActivityIndicator, Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { useColors } from "../theme";
import { Txt } from "./Txt";

interface Props {
  label: string;
  onPress: () => void;
  /** Blue, grey, or just the words. */
  variant?: "primary" | "secondary" | "ghost";
  /** Drawn before the label, in its color. */
  icon?: ComponentType<{ color: string; size?: number }>;
  disabled?: boolean;
  busy?: boolean;
  /** Of the words and the icon. */
  color?: string;
  style?: StyleProp<ViewStyle>;
}

/** A press scales and dims, as on the website. */
export const pressed = { opacity: 0.88, transform: [{ scale: 0.97 }] };

export function Button({ label, onPress, variant = "primary", icon: Icon, disabled, busy, color, style }: Props) {
  const colors = useColors();
  const fill = { primary: colors.accent, secondary: colors.field, ghost: "transparent" }[variant];
  const words = color ?? { primary: colors.onAccent, secondary: colors.text, ghost: colors.link }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed: down }) => [
        styles.button,
        { backgroundColor: fill },
        down && pressed,
        disabled && styles.off,
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={words} /> : Icon && <Icon color={words} size={18} />}
      <Txt weight={variant === "ghost" ? "medium" : "semibold"} color={words} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
  },
  off: { opacity: 0.4 },
});
