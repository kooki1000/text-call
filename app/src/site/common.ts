import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";

// Media queries are written out in each file. Imported ones can reach the dev
// server's CSS before they are filled in, which breaks the whole stylesheet.
const narrow = "@media (max-width: 900px)";

/** The type and blocks that the site's sections share. */
export const common = stylex.create({
  // The content's column, with the side margins.
  wrap: {
    width: "100%",
    maxWidth: 1280,
    marginInline: "auto",
    // Clear of a notch when a phone is on its side.
    paddingLeft: {
      default: "max(env(safe-area-inset-left, 0px), 64px)",
      [narrow]: "max(env(safe-area-inset-left, 0px), 20px)",
    },
    paddingRight: {
      default: "max(env(safe-area-inset-right, 0px), 64px)",
      [narrow]: "max(env(safe-area-inset-right, 0px), 20px)",
    },
  },
  blue: {
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
    // The usual blue ring can't be seen here.
    "--focus-outline-color": "#FFFFFF",
  },
  h2: {
    margin: 0,
    fontSize: { default: 52, [narrow]: 36 },
    lineHeight: 1.06,
    letterSpacing: "-0.035em",
    textWrap: "balance",
  },
  h3: {
    margin: 0,
    fontSize: { default: 22, [narrow]: 20 },
    lineHeight: 1.25,
    letterSpacing: "-0.015em",
    textWrap: "balance",
  },
  text: {
    margin: 0,
  },
  lede: {
    margin: 0,
    fontSize: { default: 20, [narrow]: 17 },
    lineHeight: 1.5,
    textWrap: "pretty",
  },
  dim: {
    color: colorVars["--color-text-secondary"],
  },
  dimOnBlue: {
    color: "rgb(255 255 255 / 0.88)",
  },
  // White on blue, where the usual blue button would vanish.
  invert: {
    backgroundColor: { default: "#FFFFFF", ":hover": "#E6EEFC" },
    color: "#174FB5",
  },
  // A plain link in a row of them, 44px tall to tap.
  navLink: {
    display: "inline-flex",
    alignItems: "center",
    height: 44,
    color: "inherit",
    fontWeight: 500,
    textDecorationLine: { default: "none", ":hover": "underline" },
    textDecorationThickness: 1.5,
    textUnderlineOffset: 5,
  },
  brand: {
    display: "inline-flex",
    alignItems: "center",
    height: 44,
    color: "inherit",
    fontSize: 20,
    fontWeight: 600,
    letterSpacing: "-0.01em",
    textDecorationLine: "none",
  },
});
