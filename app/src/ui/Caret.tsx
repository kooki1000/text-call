import * as stylex from "@stylexjs/stylex";

/** The typing caret: solid while someone types, blinking when they stop. */
export function Caret({ typing = false }: { typing?: boolean }) {
  return <span {...stylex.props(styles.caret, !typing && styles.idle)} aria-hidden="true" />;
}

const blink = stylex.keyframes({
  "50%": { borderColor: "transparent" },
});

const styles = stylex.create({
  // A border with a matching negative margin takes no width, so the caret never wraps alone.
  caret: {
    borderLeftWidth: 2,
    borderLeftStyle: "solid",
    borderLeftColor: "currentColor",
    marginRight: -2,
  },
  idle: {
    animationName: { default: blink, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "1.1s",
    animationTimingFunction: "steps(1)",
    animationIterationCount: "infinite",
  },
});
