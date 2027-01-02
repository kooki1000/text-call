import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useRef } from "react";
import { lineWidth, type LineState } from "../../../shared/protocol";
import { Caret } from "../ui/Caret";
import { isBigEmoji } from "../../../shared/line";
import { useFit } from "./useFit";

interface Props {
  line: LineState;
  typing: boolean;
  /** On your own half, which is blue. */
  mine?: boolean;
  caret?: boolean;
  /** In the call. The more there are, the less room each has. */
  people?: number;
  /** Shown when the current line is empty. */
  placeholder?: string;
}

/**
 * The previous line above the current one, with a caret after the last word.
 * A current line of one emoji is shown big.
 */
export function LineView({ line, typing, mine, caret = true, people = 2, placeholder }: Props) {
  const lines = useRef<HTMLDivElement>(null);
  const long = lineWidth(line.current) > 72;
  const steps = (people > 3 ? forFour : people > 2 ? forThree : forTwo)[long ? "long" : "short"];
  const step = useFit(lines, `${people}\n${line.previous}\n${line.current}\n${placeholder}`, steps.length - 1);
  const { size, alone } = steps[Math.min(step, steps.length - 1)]!;
  const big = isBigEmoji(line.current);

  return (
    <div
      ref={lines}
      {...stylex.props(
        styles.lines,
        !big && size === "size15" && styles.wholeLines15,
        !big && size === "size13" && styles.wholeLines13,
      )}
    >
      {/* A new key replays the slide each time a line starts. */}
      <div key={line.n} {...stylex.props(line.n > 0 && styles.newLine)}>
        <div {...stylex.props(styles.previous, mine && styles.faded, alone && styles.gone)}>{line.previous}</div>
        <div {...stylex.props(styles.current, alone && styles.alone, big ? styles.big : styles[size])}>
          {/* A space beside a big emoji would push it off center. */}
          {big ? line.current.trim() : line.current}
          {caret && (
            <span {...stylex.props(big && styles.bigCaret)}>
              <Caret typing={typing} />
            </span>
          )}
          {!line.current && placeholder && <span {...stylex.props(mine && styles.faded)}> {placeholder}</span>}
        </div>
      </div>
    </div>
  );
}

const slideUp = stylex.keyframes({
  from: { transform: "translateY(20px)", opacity: 0.3 },
});

// A big emoji grows into place.
const pop = stylex.keyframes({
  from: { transform: "scale(0.5)", opacity: 0.3 },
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
    // A big emoji is sized from this box.
    containerType: "size",
  },
  // At the smallest sizes, words that still don't fit lose whole lines from the top, never half of one.
  // The spare pixels are for a box that only cuts into the space above a line.
  wholeLines15: {
    maskImage: "linear-gradient(to top, black round(down, 100% + 4px, 18.75px), transparent 0)",
  },
  wholeLines13: {
    maskImage: "linear-gradient(to top, black round(down, 100% + 4px, 16.25px), transparent 0)",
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
  // The space above is to set it apart from the previous line.
  alone: { marginTop: 0 },
  size28: { fontSize: 28 },
  size22: { fontSize: 22 },
  size17: { fontSize: 17 },
  size15: { fontSize: 15 },
  size13: { fontSize: 13 },
  // Up to 128px: an iPhone's emoji are pictures, and go soft when stretched far.
  // It fits under the previous line, which takes 30px. Below 64px that line goes
  // instead, so the emoji still stands out on a short screen.
  big: {
    fontSize: "max(min(64px, (100cqh - 6px) / 1.25), min((100cqh - 30px) / 1.25, 128px))",
    textAlign: "center",
    animationName: { default: pop, [reducedMotion]: "none" },
    animationDuration: "220ms",
    animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  },
  // The caret stays the size of text, or it would be a long stripe beside the emoji.
  bigCaret: { fontSize: 28 },
  newLine: {
    animationName: { default: slideUp, [reducedMotion]: "none" },
    animationDuration: "220ms",
    animationTimingFunction: "cubic-bezier(0.2, 0.8, 0.2, 1)",
  },
});

interface Step {
  size: "size28" | "size22" | "size17" | "size15" | "size13";
  /** Without the previous line. */
  alone?: boolean;
}

const size28: Step = { size: "size28" };
const size22: Step = { size: "size22" };
const size17: Step = { size: "size17" };
const size15: Step = { size: "size15" };
const size13: Step = { size: "size13" };
const alone = (step: Step): Step => ({ ...step, alone: true });

// What to try until the words fit. A line wider than 72 letters starts a size down.
// With two people the words shrink before the previous line goes. In a group there is
// less room, so the previous line goes first and what's being typed stays readable.
const forTwo = {
  short: [size28, size22, size17, alone(size17)],
  long: [size22, size17, size15, alone(size15), alone(size13)],
};
const longInGroup = [size22, alone(size22), size17, alone(size17), alone(size15), alone(size13)];
const forThree = { short: [size28, alone(size28), ...longInGroup], long: longInGroup };
const forFour = { short: longInGroup, long: longInGroup };
