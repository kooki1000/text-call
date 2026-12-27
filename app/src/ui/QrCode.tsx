import * as stylex from "@stylexjs/stylex";
import { useMemo } from "react";
import { qrPicture } from "../lib/qrPicture";

/** The QR code of a call's link. A picture, so it can be pressed and held to save it. */
export function QrCode({ link, xstyle }: { link: string; xstyle?: stylex.StyleXStyles }) {
  const { url } = useMemo(() => qrPicture(link), [link]);
  return <img src={url} alt="QR code that opens your call link" {...stylex.props(styles.code, xstyle)} />;
}

const styles = stylex.create({
  code: {
    display: "block",
    aspectRatio: "1",
    borderRadius: 14,
  },
});
