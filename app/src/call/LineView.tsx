import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useRef } from "react";
import { lineWidth, type LineState } from "../../../shared/protocol";
import { Caret } from "../ui/Caret";
import { useFit } from "./useFit";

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
  const lines = useRef<HTMLDivElement>(null);
  // On a short screen the current line shrinks, and at the last step the previous one goes.
  const step = useFit(lines, `${line.previous}\n${line.current}\n${placeholder}`, 3);
  const long = lineWidth(line.current) > 72;
  const size = sizes[Math.min(step, 2) + (long ? 1 : 0)];

  return (
    <div ref={lines} {...stylex.props(styles.lines)}>
      {/* A new key replays the slide each time a line starts. */}
      <div key={line.n} {...stylex.props(line.n > 0 && styles.newLine)}>
        <div {...stylex.props(styles.previous, mine && styles.faded, step === 3 && styles.gone)}>{line.previous}</div>
        <div {...stylex.props(styles.current, size)}>
          {line.current}
          {caret && <Caret typing={typing} />}
          {!line.current && placeholder && <span {...stylex.props(mine && styles.faded)}> {placeholder}</span>}
        </div>
      </div>
    </div>
  );
}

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
  gone: {
    display: "none",
  },
  current: {
    marginTop: 6,
    minHeight: "1.25em",
    lineHeight: 1.25,
    letterSpacing: "-0.015em",
    whiteSpace: "pre-wrap",
    overflowWrap: "anywhere",
  },
  size28: { fontSize: 28 },
  size22: { fontSize: 22 },
  size17: { fontSize: 17 },
  size15: { fontSize: 15 },
  newLine: {
    animationName: { default: slideUp, [reducedMotion]: "none" },
    animationDuration: "220ms",
    animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  },
});

// A line wider than 72 letters takes the next size down.
const sizes = [styles.size28, styles.size22, styles.size17, styles.size15];
