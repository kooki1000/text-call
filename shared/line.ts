import { clampLine, type LineState } from "./protocol";

export const typeLine = (line: LineState, text: string): LineState => ({ ...line, current: clampLine(text) });

// One whole emoji. A flag, a family or a thumb with a skin tone counts as one.
// Spelled out, since a phone's JavaScript engine has no \p{RGI_Emoji}.
const PART = String.raw`(?!\p{Regional_Indicator}|[#*0-9])(?:\p{Emoji_Modifier_Base}\uFE0F?\p{Emoji_Modifier}|\p{Emoji_Presentation}\uFE0F?|\p{Emoji}\uFE0F)`;
const FLAG = String.raw`\p{Regional_Indicator}{2}`;
const KEYCAP = String.raw`[#*0-9]\uFE0F\u20E3`;
const SUBDIVISION_FLAG = String.raw`\u{1F3F4}[\u{E0020}-\u{E007E}]+\u{E007F}`;
/** Emoji joined into one, such as a family. */
const JOINED = String.raw`${PART}(?:\u200D${PART})*`;
const ONE_EMOJI = new RegExp(`^(?:${FLAG}|${KEYCAP}|${SUBDIVISION_FLAG}|${JOINED})$`, "u");

/** A line with nothing but one emoji is shown big. */
export const isBigEmoji = (text: string) => ONE_EMOJI.test(text.trim());

/** Return starts a new line, and the current one becomes the previous one. */
export function enterLine(line: LineState): LineState {
  if (!line.current.trim()) return { ...line, current: "" };
  return { n: line.n + 1, previous: clampLine(line.current), current: "" };
}
