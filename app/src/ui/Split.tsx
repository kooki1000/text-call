import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import { APP_NAME } from "../../../shared/app";
import { common } from "../site/common";
import { Caret } from "./Caret";
import { Screen } from "./Screen";

interface Props {
  /** What the blue block holds on a phone. A computer shows the pitch there instead. */
  phone: ReactNode;
  /** What a computer's pitch says under the headline. */
  lede?: string;
  /** The links at the top right of a computer. */
  nav: ReactNode;
  /** On a phone the blue block takes the room left over, unless the body does, as with a list. */
  fill?: "blue" | "body";
  children: ReactNode;
}

const signedInLede = "Call a friend and watch each other type. What you type is never saved.";

/** A screen with a blue block. A phone shows it on top, a computer on the left. */
export function Split({ phone, lede = signedInLede, nav, fill = "blue", children }: Props) {
  return (
    <Screen xstyle={styles.screen}>
      <header {...stylex.props(styles.blue, fill === "body" && styles.short)}>
        <div {...stylex.props(styles.narrowOnly)}>{phone}</div>
        <div {...stylex.props(styles.wideOnly)}>
          <Brand />
          <Pitch lede={lede} level={2} />
        </div>
      </header>
      <div {...stylex.props(styles.side, fill === "body" && styles.grow)}>
        <nav aria-label="Main" {...stylex.props(styles.nav)}>
          {nav}
        </nav>
        <div {...stylex.props(styles.body, fill === "body" && styles.bodyFill)}>{children}</div>
      </div>
    </Screen>
  );
}

export function Brand() {
  return (
    <Link href="/" type="inherit" xstyle={common.brand}>
      <span translate="no">{APP_NAME}</span>
    </Link>
  );
}

export function Pitch({ lede, level }: { lede: string; level: 1 | 2 }) {
  return (
    <div {...stylex.props(styles.pitch)}>
      <Heading level={1} accessibilityLevel={level} color="inherit" xstyle={styles.title}>
        A phone call,
        <br />
        made of typing
        <Caret />
      </Heading>
      <p {...stylex.props(styles.lede)}>{lede}</p>
    </div>
  );
}

/** A screen's name in the blue block of a phone, with a line under it. */
export function BlueTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div>
      <Heading level={1} color="inherit" xstyle={styles.screenTitle}>
        {title}
      </Heading>
      {children && <p {...stylex.props(styles.lede, styles.under)}>{children}</p>}
    </div>
  );
}

/** A computer's heading over the right column, where a phone has it in the blue. */
export function WideHeading({ children }: { children: ReactNode }) {
  return (
    <Heading level={2} accessibilityLevel={1} xstyle={styles.ask}>
      {children}
    </Heading>
  );
}

// Media queries are written out in each file. Imported ones can reach the dev
// server's CSS before they are filled in, which breaks the whole stylesheet.
const wide = "@media (min-width: 901px)";
const tiny = "@media (max-width: 379px)";

const styles = stylex.create({
  screen: {
    display: { default: "flex", [wide]: "grid" },
    gridTemplateColumns: { default: null, [wide]: "repeat(2, minmax(0, 1fr))" },
    gridTemplateRows: { default: null, [wide]: "minmax(560px, 1fr)" },
    maxWidth: { default: 480, [wide]: "none" },
  },
  blue: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: 32,
    flexGrow: 1,
    flexShrink: 0,
    paddingInline: { default: 20, [wide]: 64 },
    paddingTop: {
      default: "calc(env(safe-area-inset-top, 0px) + 12px)",
      [wide]: "calc(env(safe-area-inset-top, 0px) + 22px)",
    },
    paddingBottom: { default: 28, [wide]: 64 },
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
    "--focus-outline-color": "#FFFFFF",
  },
  // Only as tall as what is in it, over a list that takes the rest.
  short: {
    flexGrow: { default: 0, [wide]: 1 },
    paddingBottom: { default: 20, [wide]: 64 },
  },
  narrowOnly: {
    display: { default: "contents", [wide]: "none" },
  },
  wideOnly: {
    display: { default: "none", [wide]: "contents" },
  },
  pitch: {
    display: "flex",
    flexDirection: "column",
    gap: { default: 16, [wide]: 20 },
  },
  title: {
    // Grows with its half of a computer's screen, which keeps it to two lines.
    fontSize: { default: 40, [tiny]: 36, [wide]: "min(64px, calc(7vw - 19px))" },
    lineHeight: { default: 1.1, [wide]: 1.04 },
    letterSpacing: { default: "-0.03em", [wide]: "-0.04em" },
  },
  screenTitle: {
    letterSpacing: "-0.03em",
  },
  lede: {
    maxWidth: { default: 310, [wide]: 380 },
    margin: 0,
    fontSize: { default: null, [wide]: 20 },
    lineHeight: { default: null, [wide]: 1.5 },
    textWrap: "pretty",
    color: "color-mix(in srgb, var(--color-on-accent) 90%, transparent)",
  },
  under: {
    marginTop: 8,
    maxWidth: 340,
  },
  side: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    minHeight: 0,
    paddingInline: { default: 0, [wide]: 64 },
    paddingBottom: { default: 0, [wide]: 64 },
  },
  grow: {
    flexGrow: 1,
    flexShrink: 1,
  },
  nav: {
    display: { default: "none", [wide]: "flex" },
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 32,
    height: 88,
    flexShrink: 0,
  },
  body: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    width: "100%",
    maxWidth: { default: null, [wide]: 380 },
    margin: { default: 0, [wide]: "auto" },
    paddingTop: { default: 20, [wide]: 0 },
    paddingInline: { default: 20, [wide]: 0 },
    paddingBottom: { default: "max(env(safe-area-inset-bottom, 0px), 20px)", [wide]: 24 },
  },
  // A list runs edge to edge on a phone, and sets its own margins.
  bodyFill: {
    flexGrow: 1,
    minHeight: 0,
    gap: 0,
    maxWidth: { default: null, [wide]: 420 },
    paddingTop: 0,
    paddingInline: 0,
  },
  ask: {
    display: { default: "none", [wide]: "block" },
    marginBottom: 12,
    letterSpacing: "-0.02em",
  },
});
