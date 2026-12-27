import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { BuzzIcon } from "../ui/icons";

interface Props {
  /** A buzz has just gone, so the button waits. */
  sent: boolean;
  /** Your friend can't be reached right now. */
  unreachable: boolean;
  onClick: () => void;
}

/** Shakes your friend's screen. It sits on your blue half. */
export function BuzzButton({ sent, unreachable, onClick }: Props) {
  return (
    <Button
      label={sent ? "Buzzed" : "Buzz"}
      variant="ghost"
      icon={<Icon icon={BuzzIcon} size="sm" />}
      isDisabled={sent || unreachable}
      onClick={onClick}
      xstyle={styles.button}
    />
  );
}

const styles = stylex.create({
  button: {
    position: "relative",
    zIndex: 2,
    flexShrink: 0,
    height: 44,
    // Room for "Buzzed", so what's beside it stays put.
    minWidth: 112,
    // The word ends at the screen's side margin, like End call above it.
    justifyContent: "flex-end",
    paddingInline: 12,
    marginInlineEnd: -12,
    color: colorVars["--color-on-accent"],
    pointerEvents: "auto",
  },
});
