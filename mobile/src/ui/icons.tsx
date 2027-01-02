/** The website's icons, drawn with react-native-svg. */
import { Platform } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

interface Props {
  color: string;
  size?: number;
}

const stroke = (color: string) =>
  ({ fill: "none", stroke: color, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }) as const;

const handset =
  "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z";

export function PhoneIcon({ color, size = 24 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={handset} fill={color} />
    </Svg>
  );
}

/** The same handset, turned to hang up. */
export function HangUpIcon({ color, size = 24 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={handset} fill={color} rotation={135} origin="12, 12" />
    </Svg>
  );
}

/** Each phone has its own sign for sharing. */
export function ShareIcon({ color, size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      {Platform.OS === "ios" ? (
        <Path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M16 7l-4-4-4 4M12 3v12" />
      ) : (
        <>
          <Circle cx="18" cy="5" r="3" />
          <Circle cx="6" cy="12" r="3" />
          <Circle cx="18" cy="19" r="3" />
          <Path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </>
      )}
    </Svg>
  );
}

/** A person and a plus. */
export function AddPersonIcon({ color, size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      <Circle cx="9" cy="7.5" r="4" />
      <Path d="M2 21v-1.5a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5V21M19 7v6M22 10h-6" />
    </Svg>
  );
}

export function LinkIcon({ color, size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      <Path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
    </Svg>
  );
}

export function LockIcon({ color, size = 12 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      <Rect x="5" y="11" width="14" height="10" rx="2" />
      <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Svg>
  );
}

export function ClearIcon({ color, size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Circle cx="10" cy="10" r="10" fill={color} fillOpacity={0.24} />
      <Path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4" stroke={color} strokeWidth={1.75} strokeLinecap="round" />
    </Svg>
  );
}

export function PencilIcon({ color, size = 16 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      <Path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z" />
    </Svg>
  );
}

/** A phone with shake lines on both sides. */
export function BuzzIcon({ color, size = 16 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      <Rect x="8" y="5" width="8" height="14" rx="1.5" />
      <Path d="M2 8l2 2-2 2 2 2-2 2M22 8l-2 2 2 2-2 2 2 2" />
    </Svg>
  );
}

export function CloseIcon({ color, size = 20 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      <Path d="M18 6L6 18M6 6l12 12" />
    </Svg>
  );
}

/** A chevron on an iPhone and an arrow on Android. */
export function BackIcon({ color, size = 24 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
      <Path d={Platform.OS === "ios" ? "M15 19l-7-7 7-7" : "M19 12H5M11 18l-6-6 6-6"} />
    </Svg>
  );
}
