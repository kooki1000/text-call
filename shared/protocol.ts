/** What phones and the server send each other, and the limits on it. */

export const MAX_LINE = 120;
/** A phone sends at most one line update in this long. */
export const SEND_INTERVAL_MS = 100;
/** The server allows bursts after a slow patch of Wi-Fi, then this many updates a second. */
export const LINE_BURST = 40;
export const LINES_PER_SECOND = 20;
/** The largest message the server accepts, in bytes. */
export const MAX_MESSAGE_BYTES = 16_384;

/** One person's side of the call: the line being typed and the one before it. */
export interface LineState {
  /** How many lines this person has finished. It changes when a new line starts. */
  n: number;
  previous: string;
  current: string;
}

export const emptyLine: LineState = { n: 0, previous: "", current: "" };

/** Characters as people count them, so an emoji isn't cut in half. */
export const lineLength = (text: string) => [...text].length;

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Cuts text to the line limit without splitting a character. */
export function clampLine(text: string, max = MAX_LINE): string {
  if (lineLength(text) <= max) return text;
  let result = "";
  for (const { segment } of graphemes.segment(text)) {
    if (lineLength(result) + lineLength(segment) > max) break;
    result += segment;
  }
  return result;
}

const isLine = (value: unknown): value is string => typeof value === "string" && lineLength(value) <= MAX_LINE;

export function isLineState(value: unknown): value is LineState {
  if (typeof value !== "object" || value === null) return false;
  const { n, previous, current } = value as Record<string, unknown>;
  return Number.isSafeInteger(n) && (n as number) >= 0 && isLine(previous) && isLine(current);
}

export interface ClientToServer {
  line: (line: LineState) => void;
}

export interface ServerToClient {
  line: (line: LineState) => void;
}
