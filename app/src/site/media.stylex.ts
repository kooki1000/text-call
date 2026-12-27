import * as stylex from "@stylexjs/stylex";

/** The widths where the site's layout changes. */
export const media = stylex.defineConsts({
  /** Room for two columns. The opposite of `narrow`. */
  wide: "@media (min-width: 901px)",
  /** Columns stack and type gets smaller. */
  narrow: "@media (max-width: 900px)",
  /** The smallest phones, where the pictures shrink too. */
  tiny: "@media (max-width: 379px)",
});

export const colors = stylex.defineConsts({
  /** A line between rows on blue. */
  ruleOnBlue: "rgb(255 255 255 / 0.35)",
});
