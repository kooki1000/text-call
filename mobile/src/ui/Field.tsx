import { useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { Pressable, StyleSheet, TextInput, type TextInputInstance, type TextInputProps } from "react-native";
import { clampName } from "../../../shared/protocol";
import { fonts, useColors } from "../theme";
import { Txt } from "./Txt";

interface Props extends Omit<TextInputProps, "style"> {
  label: string;
  /** The edge to edge version on the blue half of a call. */
  inCall?: boolean;
  /** At the end of the row, such as Show. */
  trailing?: ReactNode;
  inputRef?: Ref<TextInputInstance>;
}

/** The label on the left, what you typed on the right. */
export function Field({ label, inCall, trailing, inputRef, onFocus, onBlur, ...props }: Props) {
  const colors = useColors();
  const own = useRef<TextInputInstance>(null);
  const ref = (inputRef ?? own) as RefObject<TextInputInstance | null>;
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessible={false}
      onPress={() => ref.current?.focus()}
      style={[
        styles.field,
        inCall
          ? { height: 48, paddingHorizontal: 20, backgroundColor: colors.strip }
          : [styles.boxed, { backgroundColor: colors.field, borderColor: focused ? colors.link : "transparent" }],
      ]}
    >
      <Txt color={inCall ? colors.onAccentQuiet : colors.secondary} style={styles.label}>
        {label}
      </Txt>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        maxFontSizeMultiplier={1.3}
        // An iPhone otherwise wraps a long value onto lines outside the field while it isn't being edited.
        lineBreakModeIOS="tail"
        placeholderTextColor={colors.secondary}
        selectionColor={inCall ? "rgba(255,255,255,0.3)" : colors.accent}
        cursorColor={inCall ? colors.onAccent : colors.accent}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, { color: inCall ? colors.onAccent : colors.text }]}
        {...props}
      />
      {trailing}
    </Pressable>
  );
}

/** "Your name", held to the length a name can be. */
export function NameField({ onChangeText, ...props }: Omit<Props, "label">) {
  return (
    <Field
      label="Your name"
      autoComplete="off"
      autoCorrect={false}
      autoCapitalize="words"
      returnKeyType="done"
      onChangeText={(text) => onChangeText?.(clampName(text))}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: 16, height: 52 },
  boxed: { borderRadius: 14, borderWidth: 2, paddingHorizontal: 14 },
  // The label keeps its width, and a long value scrolls in what is left.
  label: { flexShrink: 0 },
  input: {
    flex: 1,
    minWidth: 0,
    alignSelf: "stretch",
    padding: 0,
    fontFamily: fonts.semibold,
    fontSize: 17,
    textAlign: "right",
  },
});
