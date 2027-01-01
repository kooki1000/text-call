import { Platform, Text, type TextProps } from "react-native";
import { fonts, useColors } from "../theme";

interface Props extends TextProps {
  size?: number;
  weight?: keyof typeof fonts;
  color?: string;
}

/** The line height of a large title. Android cuts the tails off letters on a tighter one. */
export const titleLine = (size: number) => Math.round(size * (Platform.OS === "android" ? 1.22 : 1.1));

/** Text in Inter, 17 unless said otherwise. */
export function Txt({ size = 17, weight = "regular", color, style, ...props }: Props) {
  const colors = useColors();
  return (
    <Text
      // Much larger and the screens stop fitting a phone.
      maxFontSizeMultiplier={1.3}
      {...props}
      style={[
        {
          fontFamily: fonts[weight],
          fontSize: size,
          lineHeight: Math.round(size * (size >= 28 ? 1.2 : 1.35)),
          color: color ?? colors.text,
        },
        style,
      ]}
    />
  );
}
