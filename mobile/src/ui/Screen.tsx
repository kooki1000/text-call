import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useColors } from "../theme";

interface Props {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** The top of the screen is blue, so the phone's clock and battery are white. */
  blueTop?: boolean;
}

/** Fills the phone, and what is left of it above the keyboard. */
export function Screen({ children, style, blueTop }: Props) {
  const colors = useColors();
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Every screen says, or one opened over a blue one keeps its white clock. */}
      <StatusBar style={blueTop ? "light" : "auto"} />
      <View style={[{ flex: 1 }, style]}>{children}</View>
    </KeyboardAvoidingView>
  );
}
