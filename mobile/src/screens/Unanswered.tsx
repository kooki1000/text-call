/** After ringing a friend didn't get anywhere. */
import { useEffect, useEffectEvent, type ReactNode } from "react";
import { BackHandler, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Person } from "../../../shared/protocol";
import { Button } from "../ui/Button";
import { PhoneIcon, ShareIcon } from "../ui/icons";
import { PersonScreen } from "../ui/PersonScreen";

interface Props {
  friend: Person;
  /** Starts a call with a link to send them instead. */
  onLink: () => void;
  onDone: () => void;
  /** Waiting for the server. */
  busy: boolean;
}

export function NoAnswer({ friend, onAgain, onLink, onDone, busy }: Props & { onAgain: () => void }) {
  return (
    <PersonScreen name={friend.name} title="No answer" text={`${friend.name} didn’t pick up.`}>
      <Actions onDone={onDone}>
        <Button label="Call again" icon={PhoneIcon} disabled={busy} onPress={onAgain} />
        <Button label="Send a link" variant="secondary" icon={ShareIcon} disabled={busy} onPress={onLink} />
      </Actions>
    </PersonScreen>
  );
}

export function Offline({ friend, onLink, onDone, busy }: Props) {
  // Android's Back returns to the list it was opened from.
  const onBack = useEffectEvent(() => {
    onDone();
    return true;
  });
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => onBack());
    return () => listener.remove();
  }, []);

  return (
    <PersonScreen
      name={friend.name}
      title={`${friend.name} is offline`}
      text="Ringtype has to be open for a call to ring. You can send a link instead."
    >
      <Actions onDone={onDone}>
        <Button label="Send a link" icon={ShareIcon} busy={busy} onPress={onLink} />
      </Actions>
    </PersonScreen>
  );
}

function Actions({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 20) }]}>
      {children}
      <Button label="Done" variant="ghost" onPress={onDone} />
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { gap: 12, paddingHorizontal: 20 },
});
