import type { ReactNode } from "react";
import { Platform, type StyleProp, type ViewStyle } from "react-native";
import {
  KeyboardAvoidingView,
  useKeyboardState,
  useReanimatedKeyboardAnimation,
} from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

interface Props {
  children?: ReactNode;
  style: StyleProp<ViewStyle>;
}

/** Fills its space, and stays clear of the keyboard. */
export function AboveKeyboard({ children, style }: Props) {
  if (Platform.OS === "android") return <FollowKeyboard style={style}>{children}</FollowKeyboard>;
  return (
    <KeyboardAvoidingView behavior="padding" style={style}>
      {children}
    </KeyboardAvoidingView>
  );
}

// Android can swap the keyboard for a small toolbar that takes no room. The library's view then keeps
// the full keyboard's height, which leaves a blank space below, so this follows the height as it is.
function FollowKeyboard({ children, style }: Props) {
  // Negative, as the keyboard moves things up.
  const { height } = useReanimatedKeyboardAnimation();
  const space = useAnimatedStyle(() => ({ paddingBottom: -height.value }));
  return <Animated.View style={[style, space]}>{children}</Animated.View>;
}

/** Whether the keyboard covers the bottom of the screen. A toolbar or a floating one doesn't. */
export const useKeyboardCovers = () => useKeyboardState((state) => state.isVisible && state.height > 0);
