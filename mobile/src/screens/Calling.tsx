import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Person } from "../../../shared/protocol";
import { useColors } from "../theme";
import { HangUpIcon } from "../ui/icons";
import { PersonScreen } from "../ui/PersonScreen";
import { RoundButton } from "../ui/RoundButton";
import { Txt } from "../ui/Txt";

/** The caller's screen while a friend's phone rings. */
export function Calling({ friend, onCancel }: { friend: Person; onCancel: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <PersonScreen name={friend.name} title={friend.name} text="Calling…" pulsing>
      <View style={[styles.cancel, { paddingBottom: insets.bottom + 30 }]}>
        <RoundButton
          label="Cancel"
          size={72}
          tone="red"
          icon={<HangUpIcon color="#FFFFFF" size={30} />}
          onPress={onCancel}
        />
        {/* The button already says it. */}
        <Txt size={13} color={colors.secondary} accessibilityElementsHidden importantForAccessibility="no">
          Cancel
        </Txt>
      </View>
    </PersonScreen>
  );
}

const styles = StyleSheet.create({
  cancel: { alignItems: "center", gap: 8 },
});
