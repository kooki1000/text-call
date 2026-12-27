import { Avatar } from "@astryxdesign/core/Avatar";
import { Heading } from "@astryxdesign/core/Heading";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import { Screen } from "./Screen";

interface Props {
  /** Whose initial the circle holds. */
  name: string;
  title: string;
  text: string;
  /** A ring that grows out of the circle, while something is being waited for. */
  pulsing?: boolean;
  /** What sits at the bottom. */
  children: ReactNode;
}

/** A screen about one friend: calling them, or why that didn't work. */
export function PersonScreen({ name, title, text, pulsing, children }: Props) {
  return (
    <Screen>
      <div {...stylex.props(styles.middle)}>
        <div {...stylex.props(styles.face)}>
          {pulsing && <span {...stylex.props(styles.ring)} />}
          <Avatar name={name} size={128} tooltip={false} xstyle={styles.avatar} />
        </div>
        <Heading level={2} accessibilityLevel={1} justify="center">
          {title}
        </Heading>
        <p aria-live="polite" {...stylex.props(styles.text)}>
          {text}
        </p>
      </div>
      {children}
    </Screen>
  );
}

const grow = stylex.keyframes({
  from: { transform: "scale(1)", opacity: 0.55 },
  to: { transform: "scale(1.35)", opacity: 0 },
});

const styles = stylex.create({
  middle: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    flexGrow: 1,
    padding: 20,
    paddingTop: "calc(env(safe-area-inset-top, 0px) + min(84px, 10vh))",
    textAlign: "center",
    overflowWrap: "anywhere",
  },
  face: {
    position: "relative",
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  ring: {
    position: "absolute",
    inset: 0,
    borderRadius: "50%",
    backgroundColor: colorVars["--color-border"],
    animationName: { default: grow, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "2s",
    animationTimingFunction: "ease-out",
    animationIterationCount: "infinite",
  },
  avatar: {
    position: "relative",
    width: 120,
    height: 120,
  },
  text: {
    maxWidth: 300,
    margin: 0,
    textWrap: "balance",
    color: colorVars["--color-text-secondary"],
  },
});
