import type { ReactNode } from "react";
import { Pressable } from "react-native";
import { useColors } from "../theme";
import { pressed } from "./Button";

interface Props {
  label: string;
  icon: ReactNode;
  /** 72 for Answer and Decline, 44 during a call. */
  size: 44 | 72;
  tone: "red" | "green" | "grey";
  onPress: () => void;
}

export function RoundButton({ label, icon, size, tone, onPress }: Props) {
  const colors = useColors();
  const fill = { red: colors.red, green: colors.green, grey: colors.field }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed: down }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: fill,
          alignItems: "center",
          justifyContent: "center",
        },
        down && pressed,
      ]}
    >
      {icon}
    </Pressable>
  );
}
