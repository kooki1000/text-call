import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode, Ref } from "react";

interface Props {
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
  xstyle?: stylex.StyleXStyles;
}

/** Fills what is left above the on-screen keyboard. See useViewport. */
export function Screen({ children, ref, xstyle }: Props) {
  return (
    <main ref={ref} {...stylex.props(styles.screen, xstyle)}>
      {children}
    </main>
  );
}

const styles = stylex.create({
  screen: {
    position: "fixed",
    top: "var(--viewport-top, 0px)",
    left: 0,
    right: 0,
    height: "var(--viewport-height, 100%)",
    maxWidth: 480,
    marginInline: "auto",
    display: "flex",
    flexDirection: "column",
    overflowX: "hidden",
    overflowY: "auto",
    backgroundColor: colorVars["--color-background-body"],
    color: colorVars["--color-text-primary"],
  },
});
