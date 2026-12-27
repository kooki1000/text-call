import { View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { useColors } from "../theme";
import { Txt } from "./Txt";

/** The first letters of the first and last words of a name. */
function initials(name: string) {
  const words = name.split(" ").filter(Boolean);
  const picked = words.length > 1 ? [words[0]!, words.at(-1)!] : words;
  return picked.map((word) => [...word][0]!.toUpperCase()).join("");
}

interface Props {
  /** Without one, it is the shape of a person. */
  name?: string;
  size: number;
  /** Blue, as the caller's is. */
  blue?: boolean;
  /** White, for your own on a blue header. */
  onBlue?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Avatar({ name, size, blue, onBlue, style }: Props) {
  const colors = useColors();
  let fill = name ? colors.friend : colors.border;
  let letter = colors.friendLetter;
  if (blue) [fill, letter] = [colors.accent, colors.onAccent];
  if (onBlue) [fill, letter] = [colors.onAccent, colors.accent];

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: fill,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        },
        style,
      ]}
    >
      {name ? (
        <Txt size={Math.round(size * 0.38)} weight="medium" color={letter} maxFontSizeMultiplier={1}>
          {initials(name)}
        </Txt>
      ) : (
        <Svg width={size} height={size} viewBox="0 0 24 24">
          <Circle cx="12" cy="9" r="4" fill={colors.secondary} />
          <Path d="M4.5 22c0-5 3.4-7.5 7.5-7.5s7.5 2.5 7.5 7.5z" fill={colors.secondary} />
        </Svg>
      )}
    </View>
  );
}
