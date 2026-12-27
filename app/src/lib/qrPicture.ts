import { correction, generate } from "lean-qr";

const black = [0, 0, 0] as const;
const white = [255, 255, 255] as const;

/** A QR code of `text`, made on the phone. Black on white with a wide margin, so any camera reads it. */
export function qrPicture(text: string) {
  const code = generate(text, { minCorrectionLevel: correction.M });
  const url = code.toDataURL({ type: "image/png", on: black, off: white, pad: 4, scale: 16 });
  const bytes = Uint8Array.from(atob(url.slice(url.indexOf(",") + 1)), (letter) => letter.charCodeAt(0));
  return { url, file: new File([bytes], "call-link.png", { type: "image/png" }) };
}
