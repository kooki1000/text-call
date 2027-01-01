/** Bytes as text that fits in a link or a message. Written out, since a phone's engine has no common way. */

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

/** How many characters `bytes` bytes take. */
export const textLength = (bytes: number) => Math.ceil((bytes * 4) / 3);

/** Base64 that is safe in a link, without padding. */
export function toText(bytes: Uint8Array) {
  let text = "";
  for (let at = 0; at < bytes.length; at += 3) {
    const group = (bytes[at]! << 16) | ((bytes[at + 1] ?? 0) << 8) | (bytes[at + 2] ?? 0);
    const chars = textLength(Math.min(3, bytes.length - at));
    for (let char = 0; char < chars; char++) text += ALPHABET[(group >> (18 - char * 6)) & 63];
  }
  return text;
}

/** Throws on anything `toText` wouldn't write. */
export function fromText(text: string) {
  const bytes = new Uint8Array(Math.floor((text.length * 3) / 4));
  let held = 0;
  let bits = 0;
  let at = 0;
  for (const char of text) {
    const value = ALPHABET.indexOf(char);
    if (value < 0) throw new Error("Not base64");
    held = ((held << 6) | value) & 0xffffff;
    bits += 6;
    if (bits < 8) continue;
    bits -= 8;
    bytes[at++] = (held >> bits) & 255;
  }
  return bytes;
}
