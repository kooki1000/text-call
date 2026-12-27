import { useState } from "react";
import { Pressable } from "react-native";
import { useColors } from "../theme";
import { Field } from "./Field";
import { Txt } from "./Txt";

/** A password, hidden until Show is tapped. */
export function PasswordField(props: Omit<Parameters<typeof Field>[0], "label" | "trailing" | "secureTextEntry">) {
  const colors = useColors();
  const [shown, setShown] = useState(false);
  return (
    <Field
      label="Password"
      secureTextEntry={!shown}
      autoCapitalize="none"
      autoCorrect={false}
      returnKeyType="go"
      trailing={
        <Pressable accessibilityRole="button" hitSlop={12} onPress={() => setShown((was) => !was)}>
          <Txt weight="medium" color={colors.link}>
            {shown ? "Hide" : "Show"}
          </Txt>
        </Pressable>
      }
      {...props}
    />
  );
}
