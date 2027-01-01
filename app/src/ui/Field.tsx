import { Field as AstryxField } from "@astryxdesign/core/Field";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from "react";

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
  /** The edge to edge version on the blue half of a call, with its label beside what you type. */
  inCall?: boolean;
  /** A button at the field's right, such as Show. */
  trailing?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

/**
 * A small label over a box you type into from the left. The label is Astryx's. The
 * box is ours, since its TextInput has no room for a button such as Show.
 */
export function Field({ label, onChange, onEnter, isError, inCall, trailing, ref, ...input }: Props) {
  const id = useId();
  const control = (
    <input
      {...input}
      id={id}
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
  );

  // There's no room above it in a call, so the label goes first in the row.
  if (inCall) {
    return (
      <label {...stylex.props(styles.strip)}>
        <span {...stylex.props(styles.stripLabel)}>{label}</span>
        {control}
      </label>
    );
  }

  return (
    <AstryxField label={label} inputID={id} xstyle={styles.field}>
      <div {...stylex.props(styles.box, isError && styles.error, trailing !== undefined && styles.withTrailing)}>
        {control}
        {trailing}
      </div>
    </AstryxField>
  );
}

/** The same label over a row that only shows something, such as your email. */
export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <AstryxField label={label} inputID={id} labelID={id} isGroupLabel xstyle={styles.field}>
      <fieldset aria-labelledby={id} {...stylex.props(styles.bare)}>
        {children}
      </fieldset>
    </AstryxField>
  );
}

const styles = stylex.create({
  // Lines the label up with the text in the box, and with the hints under it.
  field: {
    flexShrink: 0,
    gap: 6,
    // Read by the theme's field-label.
    "--label-size": "13px",
    "--label-leading": "1.35",
    "--label-indent": "16px",
  },
  // A fieldset for the grouping alone.
  bare: {
    minWidth: 0,
    margin: 0,
    padding: 0,
    borderWidth: 0,
  },
  box: {
    display: "flex",
    alignItems: "center",
    height: 52,
    borderRadius: 14,
    backgroundColor: colorVars["--color-background-muted"],
    // The ring is for the input. A button beside it has its own.
    outlineColor: "var(--focus-outline-color)",
    outlineStyle: { default: "none", ":has(input:focus)": "solid" },
    outlineWidth: 2,
  },
  error: {
    boxShadow: `inset 0 0 0 2px ${colorVars["--color-error"]}`,
  },
  withTrailing: {
    paddingRight: 4,
  },
  // The keyboard and the typing caret show where you are, so it has no ring.
  strip: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    gap: 16,
    height: 48,
    paddingInline: 20,
    backgroundColor: "rgb(0 0 0 / 0.2)",
    cursor: "text",
  },
  stripLabel: {
    flexShrink: 0,
    color: "color-mix(in srgb, var(--color-on-accent) 88%, transparent)",
  },
  // It fills the box, so a click anywhere in it lands in the input.
  input: {
    flexGrow: 1,
    alignSelf: "stretch",
    minWidth: 0,
    paddingBlock: 0,
    paddingInline: 16,
    borderWidth: 0,
    outlineStyle: "none",
    backgroundColor: "transparent",
    color: "inherit",
    fontFamily: "inherit",
    // Smaller text would make iOS zoom in on focus.
    fontSize: 17,
    fontWeight: 600,
    textOverflow: "ellipsis",
    "::placeholder": {
      color: colorVars["--color-text-secondary"],
    },
  },
  // The browser's own highlight is dark text on blue, which can't be read on the blue half.
  inputInCall: {
    paddingInline: 0,
    color: colorVars["--color-on-accent"],
    "::selection": {
      color: colorVars["--color-on-accent"],
      backgroundColor: "rgb(255 255 255 / 0.3)",
    },
  },
});
