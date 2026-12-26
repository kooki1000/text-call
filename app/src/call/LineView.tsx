import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { lineLength, type LineState } from "../../../shared/protocol";

interface Props {
  line: LineState;
  typing: boolean;
  /** On your own half, which is blue. */
  mine?: boolean;
  caret?: boolean;
  /** Shown when the current line is empty. */
  placeholder?: string;
}

/** The previous line above the current one, with a caret after the last word. */
export function LineView({ line, typing, mine, caret = true, placeholder }: Props) {
  return (
    <div {...stylex.props(styles.lines)}>
      {/* A new key replays the slide each time a line starts. */}
      <div key={line.n} {...stylex.props(line.n > 0 && styles.newLine)}>
        <div {...stylex.props(styles.previous, mine && styles.faded)}>{line.previous}</div>
        <div {...stylex.props(styles.current, lineLength(line.current) > 72 && styles.long)}>
          {line.current}
          {caret && <span {...stylex.props(styles.caret, !typing && styles.idle)} aria-hidden="true" />}
          {!line.current && placeholder && <span {...stylex.props(mine && styles.faded)}> {placeholder}</span>}
        </div>
      </div>
    </div>
  );
}

const blink = stylex.keyframes({
  "50%": { borderColor: "transparent" },
});

const slideUp = stylex.keyframes({
  from: { transform: "translateY(20px)", opacity: 0.3 },
});

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  // Text is anchored to the bottom and left, so typed words don't shift sideways.
  lines: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    flexGrow: 1,
    minHeight: 0,
    overflow: "hidden",
  },
  previous: {
    color: colorVars["--color-text-secondary"],
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  faded: {
    color: "color-mix(in srgb, var(--color-on-accent) 88%, transparent)",
  },
  current: {
    marginTop: 6,
    minHeight: 35,
    fontSize: 28,
    lineHeight: 1.25,
    letterSpacing: "-0.015em",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  },
  long: {
    fontSize: 22,
  },
  // A border with a matching negative margin takes no width, so the caret never wraps alone.
  caret: {
    borderLeftWidth: 2,
    borderLeftStyle: "solid",
    borderLeftColor: "currentColor",
    marginRight: -2,
  },
  idle: {
    animationName: { default: blink, [reducedMotion]: "none" },
    animationDuration: "1.1s",
    animationTimingFunction: "steps(1)",
    animationIterationCount: "infinite",
  },
  newLine: {
    animationName: { default: slideUp, [reducedMotion]: "none" },
    animationDuration: "220ms",
    animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  },
});
