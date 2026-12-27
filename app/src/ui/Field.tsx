import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { InputHTMLAttributes, ReactNode, Ref } from "react";

type Input = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "name" | "autoComplete" | "enterKeyHint" | "placeholder" | "autoCapitalize" | "spellCheck" | "onBlur"
>;

interface Props extends Input {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Without it, Return sends the form the field is in. */
  onEnter?: () => void;
  /** Marks the field that is at fault. */
  isError?: boolean;
  /** The edge to edge version on the blue half of a call. */
  inCall?: boolean;
  /** A button at the field's right, such as Show. */
  trailing?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/**
 * The label on the left, what you typed on the right. Astryx's TextInput can't
 * align its text to the right, so this is our own.
 */
export function Field({ label, onChange, onEnter, isError, inCall, trailing, ref, ...input }: Props) {
  return (
    <div
      {...stylex.props(
        styles.field,
        inCall && styles.fieldInCall,
        isError && styles.error,
        trailing !== undefined && styles.withTrailing,
      )}
    >
      <label {...stylex.props(styles.row, inCall && styles.rowInCall)}>
        <span {...stylex.props(styles.label, inCall && styles.labelInCall)}>{label}</span>
        <input
          {...input}
          ref={ref}
          {...stylex.props(styles.input, inCall && styles.inputInCall)}
          aria-invalid={isError || undefined}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            // While composing, Return picks a word.
            if (!onEnter || event.key !== "Enter" || event.nativeEvent.isComposing) return;
            // `onEnter` can move focus, and the Return would then start a new line there.
            event.preventDefault();
            onEnter();
          }}
        />
      </label>
      {trailing}
    </div>
  );
}

const styles = stylex.create({
  field: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    height: 52,
    borderRadius: 14,
    backgroundColor: colorVars["--color-background-muted"],
    // The ring is for the input. A button beside it has its own.
    outlineColor: "var(--focus-outline-color)",
    outlineStyle: { default: "none", ":has(input:focus)": "solid" },
    outlineWidth: 2,
  },
  fieldInCall: {
    height: 48,
    borderRadius: 0,
    backgroundColor: "rgb(0 0 0 / 0.2)",
    // The keyboard and the typing caret show where you are.
    outlineStyle: "none",
  },
  error: {
    boxShadow: `inset 0 0 0 2px ${colorVars["--color-error"]}`,
  },
  withTrailing: {
    paddingRight: 4,
  },
  row: {
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    gap: 16,
    flexGrow: 1,
    minWidth: 0,
    paddingInline: 16,
    cursor: "text",
  },
  rowInCall: {
    paddingInline: 20,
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
