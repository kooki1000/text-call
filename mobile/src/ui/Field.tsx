import { useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from "react-native";
import { clampName } from "../../../shared/protocol";
import { fonts, useColors } from "../theme";
import { Txt } from "./Txt";

interface Props extends Omit<TextInputProps, "style"> {
  label: string;
  /** The edge to edge version on the blue half of a call. */
  inCall?: boolean;
  /** The box's color, where the usual one wouldn't show. */
  fill?: string;
  /** At the end of the row, such as Show. */
  trailing?: ReactNode;
  inputRef?: Ref<TextInputInstance>;
}

/**
 * A small label over a box you type into from the left. In a call there's no room
 * above, so the label goes first in the row.
 */
export function Field({ label, inCall, fill, trailing, inputRef, onFocus, onBlur, ...props }: Props) {
  const colors = useColors();
  const own = useRef<TextInputInstance>(null);
  const ref = (inputRef ?? own) as RefObject<TextInputInstance | null>;
  const [focused, setFocused] = useState(false);

  const input = (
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
  );

  return (
    <Pressable
      accessible={false}
      onPress={() => ref.current?.focus()}
      style={inCall ? [styles.row, styles.strip, { backgroundColor: colors.strip }] : styles.field}
    >
      {inCall ? (
        <>
          <Txt color={colors.onAccentQuiet} style={styles.stripLabel}>
            {label}
          </Txt>
          {input}
        </>
      ) : (
        <>
          {/* The input already says it. */}
          <Txt
            size={13}
            color={colors.secondary}
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={styles.label}
          >
            {label}
          </Txt>
          <View
            style={[
              styles.row,
              styles.boxed,
              { backgroundColor: fill ?? colors.field, borderColor: focused ? colors.link : "transparent" },
            ]}
          >
            {input}
            {trailing}
          </View>
        </>
      )}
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
  field: { gap: 6 },
  // Lines the label up with the text in the box, and with the hints under it.
  label: { paddingHorizontal: 16 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, height: 52 },
  boxed: { borderRadius: 14, borderWidth: 2, paddingHorizontal: 14 },
  strip: { height: 48, paddingHorizontal: 20 },
  // The label keeps its width, and a long value scrolls in what is left.
  stripLabel: { flexShrink: 0 },
  input: {
    flex: 1,
    minWidth: 0,
    alignSelf: "stretch",
    padding: 0,
    fontFamily: fonts.semibold,
    fontSize: 17,
  },
});
