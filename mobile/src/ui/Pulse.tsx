import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useColors } from "../theme";
import { Avatar } from "./Avatar";

/** Whoever you're waiting for, with a ring spreading from them. Without a name, a placeholder. */
export function Pulse({ name, style }: { name?: string; style?: StyleProp<ViewStyle> }) {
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
    <View style={[styles.pulse, style]}>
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
      <Avatar name={name} size={120} />
    </View>
  );
}

const styles = StyleSheet.create({
  pulse: { width: 120, height: 120 },
  ring: { borderRadius: 60 },
});
