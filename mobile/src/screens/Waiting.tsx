import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View, useWindowDimensions, type ViewInstance } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_PEOPLE } from "../../../shared/protocol";
import { useColors } from "../theme";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { QrCode } from "../ui/QrCode";
import { Screen } from "../ui/Screen";
import { LinkRow, ShareCode, ShareLink } from "../ui/Sharing";
import { Txt } from "../ui/Txt";

interface Props {
  link: string;
  /** The last friend to turn the call down. It still rings for the others. */
  declinedBy?: string;
  onCancel: () => void;
}

/** The caller's screen while the call rings. */
export function Waiting({ link, declinedBy, onCancel }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const code = useRef<ViewInstance>(null);
  /** The height left for the QR code. */
  const [room, setRoom] = useState(0);
  const size = Math.floor(Math.min(200, room));
  // The smallest phones, where every gap tightens to keep Cancel call in view.
  const smallest = height <= 620;

  return (
    <Screen>
      <View style={[styles.middle, { paddingTop: insets.top + (height <= 800 ? (smallest ? 12 : 20) : 64) }]}>
        {/* Too low for the avatar as well as a code that a camera can read. */}
        {height > 720 && <Pulse />}
        <Txt size={28} weight="semibold" accessibilityRole="header" style={styles.center}>
          Waiting for an answer
        </Txt>
        <Txt color={colors.secondary} accessibilityLiveRegion="polite" style={[styles.center, styles.hint]}>
          {declinedBy
            ? `${declinedBy} declined. The link still works for anyone else.`
            : `Up to ${MAX_PEOPLE - 1} friends can join with this link. It starts when the first one answers.`}
        </Txt>
        <View style={styles.codeSpace} onLayout={(event) => setRoom(event.nativeEvent.layout.height)}>
          {size > 0 && (
            <View ref={code} collapsable={false}>
              <QrCode link={link} size={size} />
            </View>
          )}
        </View>
      </View>
      <View
        style={[
          styles.actions,
          {
            gap: smallest ? 8 : 12,
            paddingTop: smallest ? 8 : 20,
            paddingBottom: Math.max(insets.bottom, smallest ? 8 : 20),
          },
        ]}
      >
        <ShareCode code={code} />
        <View style={[styles.divider, { marginVertical: smallest ? 4 : 8, backgroundColor: colors.border }]} />
        <LinkRow link={link} />
        <ShareLink link={link} />
        <Button label="Cancel call" variant="ghost" color={colors.cancel} onPress={onCancel} />
      </View>
    </Screen>
  );
}

/** A placeholder for whoever answers, with a ring spreading from it. */
function Pulse() {
  const colors = useColors();
  const still = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (still) return;
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: 1, duration: 2000, easing: Easing.out(Easing.ease), useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [progress, still]);

  return (
    <View style={styles.pulse}>
      {!still && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.ring,
            {
              backgroundColor: colors.border,
              opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
              transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] }) }],
            },
          ]}
        />
      )}
      <Avatar size={120} />
    </View>
  );
}

const styles = StyleSheet.create({
  middle: { flex: 1, alignItems: "center", gap: 8, paddingHorizontal: 20, paddingBottom: 8 },
  center: { textAlign: "center" },
  hint: { maxWidth: 300 },
  pulse: { width: 120, height: 120, marginBottom: 20 },
  ring: { borderRadius: 60 },
  // Takes the room left over, and the code shrinks to fit it.
  codeSpace: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minHeight: 120,
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  actions: { paddingHorizontal: 20 },
  divider: { height: 1 },
});
