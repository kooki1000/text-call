import { useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { joinNames } from "../../../shared/names";
import type { Someone } from "../../../shared/protocol";
import { startRinging } from "../lib/sounds";
import { loadName } from "../lib/storage";
import { useColors } from "../theme";
import { useKeyboardCovers } from "../ui/AboveKeyboard";
import { Avatar } from "../ui/Avatar";
import { NameField } from "../ui/Field";
import { HangUpIcon, PhoneIcon } from "../ui/icons";
import { RoundButton } from "../ui/RoundButton";
import { Screen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

interface Props {
  /** Live once someone else has answered, so this phone would join them. */
  kind: "ringing" | "live";
  /** Who is in the call. The caller is first, unless they have left. */
  people: Someone[];
  onAnswer: (name: string) => void;
  onDecline: (name: string) => void;
  /** A friend calling. You're signed in, so there is no name to ask for. */
  known?: boolean;
}

/** What a friend sees on opening the link of a call, or when you ring them. */
export function Incoming({ kind, people, onAnswer, onDecline, known }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const typing = useKeyboardState((state) => state.isVisible);
  const covered = useKeyboardCovers();
  const [name, setName] = useState(loadName);
  const ringing = kind === "ringing";
  const answerLabel = ringing ? "Answer" : "Join";
  useEffect(() => (ringing ? startRinging() : undefined), [ringing]);

  return (
    <Screen>
      <View style={[styles.caller, { paddingTop: insets.top + (typing ? 12 : Math.min(84, height * 0.1)) }]}>
        {/* With the keyboard open there is only room for who is calling. */}
        {!typing && (
          <View style={styles.faces}>
            {people.length === 1 ? (
              <Avatar name={people[0]!.name} size={120} blue />
            ) : (
              people.map(({ seat, name: friend }, index) => (
                <Avatar
                  key={seat}
                  name={friend}
                  size={104}
                  blue={seat === 0}
                  // Overlapping, each cut out of the one before by a ring in the page's color.
                  style={[styles.face, { borderColor: colors.background }, index > 0 && styles.over]}
                />
              ))
            )}
          </View>
        )}
        <Txt size={28} weight="semibold" accessibilityRole="header" style={styles.center}>
          {joinNames(people)}
        </Txt>
        <Txt color={colors.secondary}>{ringing ? "Incoming text call" : "Text call in progress"}</Txt>
      </View>
      {!known && (
        <View style={styles.name}>
          <NameField value={name} onChangeText={setName} placeholder="Friend" />
        </View>
      )}
      <View
        style={[styles.buttons, { paddingTop: typing ? 12 : 40, paddingBottom: covered ? 12 : insets.bottom + 30 }]}
      >
        <Choice label="Decline">
          <RoundButton
            label="Decline"
            size={72}
            tone="red"
            icon={<HangUpIcon color="#FFFFFF" size={30} />}
            onPress={() => onDecline(name)}
          />
        </Choice>
        <Choice label={answerLabel}>
          <RoundButton
            label={answerLabel}
            size={72}
            tone="green"
            icon={<PhoneIcon color="#FFFFFF" size={30} />}
            onPress={() => onAnswer(name)}
          />
        </Choice>
      </View>
    </Screen>
  );
}

/** A round button with its name under it. */
function Choice({ label, children }: { label: string; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.choice}>
      {children}
      {/* The button already says it. */}
      <Txt size={13} color={colors.secondary} accessibilityElementsHidden importantForAccessibility="no">
        {label}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  caller: { flex: 1, alignItems: "center", gap: 8, padding: 20, overflow: "hidden" },
  center: { textAlign: "center" },
  faces: { flexDirection: "row", alignItems: "center", justifyContent: "center", height: 120, marginBottom: 20 },
  face: { borderWidth: 4 },
  over: { marginLeft: -24 },
  name: { paddingHorizontal: 20 },
  buttons: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 48 },
  choice: { alignItems: "center", gap: 8, width: 72 },
});
