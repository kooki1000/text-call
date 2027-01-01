import { Divider } from "@astryxdesign/core/Divider";
import { Text } from "@astryxdesign/core/Text";
import * as stylex from "@stylexjs/stylex";
import { CallDialog } from "../ui/CallDialog";

interface Props {
  /** In a call to a friend, the four that both phones should show, and whose the other one is. */
  check?: { emoji: string[]; name: string };
  isOpen: boolean;
  onClose: () => void;
}

/** What the lock by the call's timer means. */
export function Encryption({ check, isOpen, onClose }: Props) {
  return (
    <CallDialog title="End-to-end encrypted" isOpen={isOpen} onClose={onClose}>
      <Text color="secondary">
        What you type is locked on your phone and unlocked only on the phones in this call. The server passes it on, but
        can’t read it.
      </Text>
      {check && (
        <>
          <Divider xstyle={styles.divider} />
          <div {...stylex.props(styles.emoji)}>
            {check.emoji.map((each, place) => (
              // The same one can come twice, and the four never change.
              // oxlint-disable-next-line react/no-array-index-key
              <span key={place}>{each}</span>
            ))}
          </div>
          <Text color="secondary" xstyle={styles.ask}>
            {check.name} should see the same four. To check, ask in person, by phone or in another app.
          </Text>
        </>
      )}
    </CallDialog>
  );
}

const styles = stylex.create({
  divider: {
    marginBlock: 4,
  },
  emoji: {
    display: "flex",
    justifyContent: "center",
    gap: 20,
    paddingBlock: 8,
    fontSize: 40,
    lineHeight: 1,
  },
  ask: {
    textAlign: "center",
    textWrap: "balance",
  },
});
