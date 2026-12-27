import { clampLine, type LineState } from "../../../shared/protocol";

export const typeLine = (line: LineState, text: string): LineState => ({ ...line, current: clampLine(text) });

// One whole emoji. A flag, a family or a thumb with a skin tone counts as one.
// Built from a string, since the v flag in a literal needs a newer TypeScript target.
const ONE_EMOJI = new RegExp("^\\p{RGI_Emoji}$", "v");

/** A line with nothing but one emoji is shown big. */
export const isBigEmoji = (text: string) => ONE_EMOJI.test(text.trim());

/** Return starts a new line, and the current one becomes the previous one. */
export function enterLine(line: LineState): LineState {
  if (!line.current.trim()) return { ...line, current: "" };
  return { n: line.n + 1, previous: clampLine(line.current), current: "" };
}
