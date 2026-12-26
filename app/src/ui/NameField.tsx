import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { Ref } from "react";
import { MAX_NAME, clampLine } from "../../../shared/protocol";

interface Props {
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  onBlur?: () => void;
  placeholder?: string;
  /** The edge to edge version on the blue half of a call. */
  inCall?: boolean;
  ref?: Ref<HTMLInputElement>;
}

/**
 * "Your name" on the left, what you typed on the right. Astryx's TextInput
 * can't align its text to the right, so this is our own.
 */
export function NameField({ value, onChange, onEnter, onBlur, placeholder, inCall, ref }: Props) {
  return (
    <label {...stylex.props(styles.field, inCall && styles.fieldInCall)}>
      <span {...stylex.props(styles.label, inCall && styles.labelInCall)}>Your name</span>
      <input
        ref={ref}
        {...stylex.props(styles.input, inCall && styles.inputInCall)}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(clampLine(event.target.value, MAX_NAME))}
        onKeyDown={(event) => {
          // While composing, Return picks a word.
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          // `onEnter` can move focus, and the Return would then start a new line there.
          event.preventDefault();
          onEnter?.();
        }}
        onBlur={onBlur}
        autoComplete="off"
        enterKeyHint="done"
      />
    </label>
  );
}

const styles = stylex.create({
  field: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    height: 52,
    paddingInline: 16,
    borderRadius: 14,
    backgroundColor: colorVars["--color-background-muted"],
    cursor: "text",
    outlineColor: "var(--focus-outline-color)",
    outlineStyle: { default: "none", ":focus-within": "solid" },
    outlineWidth: 2,
  },
  fieldInCall: {
    height: 48,
    paddingInline: 20,
    borderRadius: 0,
    backgroundColor: "rgb(0 0 0 / 0.2)",
    // The keyboard and the typing caret show where you are.
    outlineStyle: "none",
  },
  label: {
    flexShrink: 0,
    color: colorVars["--color-text-secondary"],
  },
  labelInCall: {
    color: "color-mix(in srgb, var(--color-on-accent) 88%, transparent)",
  },
  input: {
    flexGrow: 1,
    minWidth: 0,
    padding: 0,
    borderWidth: 0,
    outlineStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    fontFamily: "inherit",
    // Smaller text would make iOS zoom in on focus.
    fontSize: 17,
    fontWeight: 600,
    textAlign: "right",
    "::placeholder": {
      color: colorVars["--color-text-secondary"],
    },
  },
  // The browser's own highlight is dark text on blue, which can't be read on the blue half.
  inputInCall: {
    color: colorVars["--color-on-accent"],
    "::selection": {
      color: colorVars["--color-on-accent"],
      backgroundColor: "rgb(255 255 255 / 0.3)",
    },
  },
});
