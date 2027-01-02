import { StyleSheet, View } from "react-native";
import { useColors } from "../theme";
import { Dialog } from "../ui/Dialog";
import { Txt } from "../ui/Txt";

interface Props {
  /** In a call to a friend, the four that both phones should show, and whose the other one is. */
  check?: { emoji: string[]; name: string };
  isOpen: boolean;
  onClose: () => void;
}

/** What the lock by the call's timer means. */
export function Encryption({ check, isOpen, onClose }: Props) {
  const colors = useColors();
  return (
    <Dialog title="End-to-end encrypted" isOpen={isOpen} onClose={onClose}>
      <Txt color={colors.secondary}>
        What you type is locked on your phone and unlocked only on the phones in this call. The server passes it on, but
        can’t read it.
      </Txt>
      {check && (
        <>
          <View style={[styles.divider, { backgroundColor: colors.dialogBorder }]} />
          <View style={styles.emoji}>
            {check.emoji.map((each, place) => (
              // The same one can come twice, and the four never change.
              // oxlint-disable-next-line react/no-array-index-key
              <Txt key={place} size={40}>
                {each}
              </Txt>
            ))}
          </View>
          <Txt color={colors.secondary} style={styles.ask}>
            {check.name} should see the same four. To check, ask in person, by phone or in another app.
          </Txt>
        </>
      )}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, marginVertical: 4 },
  emoji: { flexDirection: "row", justifyContent: "center", gap: 20, paddingVertical: 8 },
  ask: { textAlign: "center" },
});
