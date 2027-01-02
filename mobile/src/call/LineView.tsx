import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View, type ViewInstance } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { isBigEmoji } from "../../../shared/line";
import { lineWidth, type LineState } from "../../../shared/protocol";
import { useColors } from "../theme";
import { Caret } from "../ui/Caret";
import { Txt } from "../ui/Txt";
import { useFit } from "./useFit";

interface Props {
  line: LineState;
  typing: boolean;
  /** On your own half, which is blue. */
  mine?: boolean;
  caret?: boolean;
  /** In the call. The more there are, the less room each has. */
  people?: number;
  /** Shown when the current line is empty. */
  placeholder?: string;
  /** For words that may be out of date. */
  away?: boolean;
}

/**
 * The previous line above the current one, with a caret after the last word.
 * A current line of one emoji is shown big.
 */
export function LineView({ line, typing, mine, caret = true, people = 2, placeholder, away }: Props) {
  const colors = useColors();
  const box = useRef<ViewInstance>(null);
  const content = useRef<ViewInstance>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 });

  const long = lineWidth(line.current) > 72;
  const steps = (people > 3 ? forFour : people > 2 ? forThree : forTwo)[long ? "long" : "short"];
  const words = [room.width, room.height, people, line.previous, line.current, placeholder].join("\n");
  const step = useFit(box, content, words, steps.length - 1);
  const { size, alone } = steps[Math.min(step, steps.length - 1)]!;

  const big = isBigEmoji(line.current);
  // Up to 128: it fits under the previous line, which takes 30. Below 64 that
  // line goes instead, so the emoji still stands out on a short screen.
  const bigSize = Math.floor(
    Math.max(Math.min(64, (room.height - 6) / 1.25), Math.min((room.height - 30) / 1.25, 128)),
  );
  const hidePrevious = big ? room.height < 30 + bigSize * 1.25 : alone;
  const fontSize = big ? bigSize || 64 : size;

  const color = mine ? colors.onAccent : away ? colors.secondary : colors.text;
  const quiet = mine ? colors.onAccentQuiet : colors.secondary;

  return (
    <View
      ref={box}
      style={styles.box}
      onLayout={({ nativeEvent: { layout } }) => setRoom({ width: layout.width, height: layout.height })}
    >
      {/* Far taller than the box, so the words are measured whole. Android otherwise cuts
          them to the box, and a long line would never look too big. */}
      <View pointerEvents="none" style={styles.unbounded}>
        {/* A new key replays the slide each time a line starts. */}
        <Arrive key={line.n} play={line.n > 0} from="below">
          <View ref={content}>
            {!hidePrevious && (
              <Txt color={quiet} numberOfLines={1} style={styles.previous}>
                {line.previous}
              </Txt>
            )}
            <Arrive key={big ? "big" : "words"} play={big} from="small">
              <Txt
                size={fontSize}
                color={color}
                maxFontSizeMultiplier={1}
                style={[
                  styles.current,
                  { lineHeight: fontSize * 1.25, letterSpacing: -0.015 * fontSize },
                  hidePrevious && styles.alone,
                  big && styles.big,
                ]}
              >
                {/* A space beside a big emoji would push it off center. */}
                {big ? line.current.trim() : line.current}
                {/* The caret stays the size of text, or it would be a long stripe beside the emoji. */}
                {caret && <Caret color={color} size={big ? 28 : undefined} typing={typing} />}
                {!line.current && placeholder ? <Txt size={fontSize} color={quiet}>{` ${placeholder}`}</Txt> : null}
              </Txt>
            </Arrive>
          </View>
        </Arrive>
      </View>
    </View>
  );
}

/** Slides a new line up, or grows a big emoji into place. */
function Arrive({ play, from, children }: { play: boolean; from: "below" | "small"; children: ReactNode }) {
  const still = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(play && !still ? 0 : 1));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 220,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: true,
    }).start();
  }, [progress]);

  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
  const transform =
    from === "below"
      ? [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }]
      : [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }];
  return <Animated.View style={{ opacity, transform }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  // Text is anchored to the bottom and left, so typed words don't shift sideways.
  box: { flex: 1, overflow: "hidden" },
  unbounded: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2000, justifyContent: "flex-end" },
  previous: { height: 23 },
  current: { marginTop: 6, includeFontPadding: false },
  // The space above is to set it apart from the previous line.
  alone: { marginTop: 0 },
  big: { textAlign: "center" },
});

interface Step {
  size: 28 | 22 | 17 | 15 | 13;
  /** Without the previous line. */
  alone?: boolean;
}

const size28: Step = { size: 28 };
const size22: Step = { size: 22 };
const size17: Step = { size: 17 };
const size15: Step = { size: 15 };
const size13: Step = { size: 13 };
const alone = (step: Step): Step => ({ ...step, alone: true });

// What to try until the words fit. A line wider than 72 letters starts a size down.
// With two people the words shrink before the previous line goes. In a group there is
// less room, so the previous line goes first and what's being typed stays readable.
const forTwo = {
  short: [size28, size22, size17, alone(size17)],
  long: [size22, size17, size15, alone(size15), alone(size13)],
};
const longInGroup = [size22, alone(size22), size17, alone(size17), alone(size15), alone(size13)];
const forThree = { short: [size28, alone(size28), ...longInGroup], long: longInGroup };
const forFour = { short: longInGroup, long: longInGroup };
