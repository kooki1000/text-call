import { StyleSheet, View } from "react-native";
import type { CallState } from "../call/useCall";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Screen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

type Reason = Extract<CallState, { screen: "over" }>["reason"] | "incomplete";

const messages: Record<Reason, [title: string, text: string]> = {
  ended: ["Call ended", "What you typed wasn’t saved."],
  leaving: ["Call ended", "Getting your receipt…"],
  missed: ["Missed call", "The call stopped ringing before anyone answered."],
  full: ["Call in progress", "There is no room for anyone else."],
  unknown: ["No call here", "This link doesn’t lead to a call. The server may have restarted."],
  incomplete: ["This link is incomplete", "Ask for it again."],
};

/** A link with no call to join any more. */
export function Over({ reason, onHome }: { reason: Reason; onHome: () => void }) {
  const colors = useColors();
  const [title, description] = messages[reason];
  return (
    <Screen style={styles.screen}>
      <View style={styles.words} accessibilityLiveRegion="polite">
        <Txt size={28} weight="semibold" accessibilityRole="header" style={styles.middle}>
          {title}
        </Txt>
        <Txt color={colors.secondary} style={styles.middle}>
          {description}
        </Txt>
      </View>
      <Button label="Home" onPress={onHome} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { alignItems: "center", justifyContent: "center", gap: 20, padding: 20 },
  words: { alignItems: "center", gap: 8, maxWidth: 320 },
  middle: { textAlign: "center" },
  button: { minWidth: 160 },
});
