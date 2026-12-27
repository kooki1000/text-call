import { correction, generate } from "lean-qr";
import { useMemo } from "react";
import Svg, { Path, Rect } from "react-native-svg";

/** The white edge a camera needs around the code, in its squares. */
const EDGE = 4;

/** The QR code of a call's link, made on the phone. Black on white in both themes, so any camera reads it. */
export function QrCode({ link, size }: { link: string; size: number }) {
  const { path, width } = useMemo(() => {
    const code = generate(link, { minCorrectionLevel: correction.M });
    let squares = "";
    for (let y = 0; y < code.size; y++) {
      for (let x = 0; x < code.size; x++) if (code.get(x, y)) squares += `M${x + EDGE} ${y + EDGE}h1v1h-1z`;
    }
    return { path: squares, width: code.size + EDGE * 2 };
  }, [link]);

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${width} ${width}`} accessibilityLabel="QR code that opens your call">
      <Rect width={width} height={width} fill="#FFFFFF" />
      <Path d={path} fill="#000000" />
    </Svg>
  );
}
