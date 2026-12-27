import { IconButton } from "@astryxdesign/core/IconButton";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";

interface Props {
  label: string;
  icon: ReactNode;
  /** 72 for Answer and Decline, 44 during a call. */
  size: 44 | 72;
  tone: "red" | "green" | "grey";
  onClick: () => void;
}

export function RoundButton({ label, icon, size, tone, onClick }: Props) {
  return (
    <IconButton
      label={label}
      icon={icon}
      variant="primary"
      onClick={onClick}
      xstyle={[styles.round, size === 72 ? styles.large : styles.small, styles[tone]]}
    />
  );
}

const styles = stylex.create({
  round: {
    flexShrink: 0,
    borderRadius: "50%",
    color: "#FFFFFF",
  },
  small: { width: 44, height: 44 },
  large: { width: 72, height: 72 },
  red: { backgroundColor: colorVars["--color-error"] },
  green: { backgroundColor: colorVars["--color-success"] },
  grey: { backgroundColor: colorVars["--color-background-muted"], color: colorVars["--color-text-primary"] },
});
