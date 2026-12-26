import { clampLine, type LineState } from "../../../shared/protocol";

export const typeLine = (line: LineState, text: string): LineState => ({ ...line, current: clampLine(text) });

/** Return starts a new line, and the current one becomes the previous one. */
export function enterLine(line: LineState): LineState {
  if (!line.current.trim()) return { ...line, current: "" };
  return { n: line.n + 1, previous: clampLine(line.current), current: "" };
}
