import * as stylex from "@stylexjs/stylex";
import { correction, generate } from "lean-qr";
import { toSvgPath } from "lean-qr/extras/svg";

// Cameras need a light margin around a code, four of its squares wide.
const margin = 4;

interface Props {
  text: string;
  label: string;
  xstyle?: stylex.StyleXStyles;
}

/** A QR code of `text`, made on the phone. Black on white in both themes, so any camera reads it. */
export function QrCode({ text, label, xstyle }: Props) {
  const code = generate(text, { minCorrectionLevel: correction.M });
  const size = code.size + margin * 2;
  return (
    <svg
      viewBox={`${-margin} ${-margin} ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      {...stylex.props(styles.code, xstyle)}
    >
      <rect x={-margin} y={-margin} width={size} height={size} fill="#fff" />
      <path d={toSvgPath(code)} fill="#000" />
    </svg>
  );
}

const styles = stylex.create({
  code: {
    display: "block",
    aspectRatio: "1",
    borderRadius: 14,
  },
});
