import type { ReactNode } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../theme";
import { Avatar } from "./Avatar";
import { Pulse } from "./Pulse";
import { Screen } from "./Screen";
import { Txt } from "./Txt";

interface Props {
  /** Whose avatar it shows. */
  name: string;
  title: string;
  text: string;
  /** While their phone rings. */
  pulsing?: boolean;
  /** The buttons at the bottom. */
  children: ReactNode;
}

/** A friend in the middle, with a few words about them and what you can do. */
export function PersonScreen({ name, title, text, pulsing, children }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <Screen>
      <View style={[styles.person, { paddingTop: insets.top + Math.min(84, height * 0.1) }]}>
        {pulsing ? (
          <Pulse name={name} style={styles.avatar} />
        ) : (
          <Avatar name={name} size={120} style={styles.avatar} />
        )}
        <Txt size={28} weight="semibold" accessibilityRole="header" style={styles.center}>
          {title}
        </Txt>
        <Txt color={colors.secondary} accessibilityLiveRegion="polite" style={[styles.center, styles.text]}>
          {text}
        </Txt>
      </View>
      {children}
    </Screen>
  );
}

const styles = StyleSheet.create({
  person: { flex: 1, alignItems: "center", gap: 8, paddingHorizontal: 20, overflow: "hidden" },
  avatar: { marginBottom: 20 },
  center: { textAlign: "center" },
  text: { maxWidth: 300 },
});
