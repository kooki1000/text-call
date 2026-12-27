import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Sets `--w`, the width of the screen. */
  xstyle?: stylex.StyleXStyles<Record<string, unknown>>;
  screenXstyle?: stylex.StyleXStyles;
}

/** The top of a phone, cut off where its keyboard would start. */
export function Phone({ children, xstyle, screenXstyle }: Props) {
  return (
    <div {...stylex.props(styles.frame, xstyle)}>
      <div {...stylex.props(styles.screen, screenXstyle)}>{children}</div>
    </div>
  );
}

const styles = stylex.create({
  frame: {
    "--edge": "calc(var(--w) * 0.03)",
    position: "relative",
    flexShrink: 0,
    width: "calc(var(--w) + var(--edge) * 2)",
    paddingTop: "var(--edge)",
    paddingInline: "var(--edge)",
    borderTopLeftRadius: "calc(var(--w) * 0.155)",
    borderTopRightRadius: "calc(var(--w) * 0.155)",
    backgroundColor: "light-dark(#101319, #05070a)",
    boxShadow: "inset 0 0 0 1.5px light-dark(#4a505b, #4b5563)",
  },
  screen: {
    position: "relative",
    overflow: "hidden",
    borderTopLeftRadius: "calc(var(--w) * 0.125)",
    borderTopRightRadius: "calc(var(--w) * 0.125)",
    backgroundColor: colorVars["--color-background-body"],
    // The camera cut-out.
    "::before": {
      content: '""',
      position: "absolute",
      zIndex: 3,
      top: "calc(var(--w) * 0.03)",
      left: "50%",
      width: "calc(var(--w) * 0.27)",
      height: "calc(var(--w) * 0.072)",
      marginLeft: "calc(var(--w) * -0.135)",
      borderRadius: 99,
      backgroundColor: "#000000",
    },
  },
});
