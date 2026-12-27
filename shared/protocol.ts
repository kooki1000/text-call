/** What phones and the server send each other, and the limits on it. */

import type { Receipt, Tally } from "./receipt";

/** A line's limit in Latin letters. A wide character, such as a Japanese one, takes two. */
export const MAX_LINE = 120;
/** A phone sends at most one line update in this long. */
export const SEND_INTERVAL_MS = 100;
/** The server allows bursts after a slow patch of Wi-Fi, then this many updates a second. */
export const LINE_BURST = 120;
export const LINES_PER_SECOND = 20;
/** A phone can buzz the other one this often. */
export const BUZZ_INTERVAL_MS = 3000;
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

/** Characters as people count them, so an emoji isn't counted twice. */
export const lineLength = (text: string) => [...text].length;

// Japanese, Chinese and Korean characters, full-width forms and emoji.
const WIDE =
  /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua000-\ua4cf\ua960-\ua97f\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6\u{1b000}-\u{1b16f}\u{20000}-\u{3fffd}\p{Emoji_Presentation}]/u;

/** How much room text takes, in Latin letters. Wide characters take about two. */
export const lineWidth = (text: string) => [...text].reduce((width, char) => width + (WIDE.test(char) ? 2 : 1), 0);

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Cuts text to a limit without splitting a character. */
function clamp(text: string, max: number, measure: (text: string) => number): string {
  if (measure(text) <= max) return text;
  let result = "";
  for (const { segment } of graphemes.segment(text)) {
    if (measure(result) + measure(segment) > max) break;
    result += segment;
  }
  return result;
}

export const clampLine = (text: string) => clamp(text, MAX_LINE, lineWidth);

const isLine = (value: unknown): value is string => typeof value === "string" && lineWidth(value) <= MAX_LINE;

export function isLineState(value: unknown): value is LineState {
  if (typeof value !== "object" || value === null) return false;
  const { n, previous, current } = value as Record<string, unknown>;
  return Number.isSafeInteger(n) && (n as number) >= 0 && isLine(previous) && isLine(current);
}

export const MAX_NAME = 24;

/** Names are cut off with "…" where they don't fit, so every character counts as one. */
export const clampName = (text: string) => clamp(text, MAX_NAME, lineLength);

/** A name as it's kept: one line, trimmed and no longer than the limit. Empty if there is none. */
export function cleanName(value: unknown): string {
  if (typeof value !== "string") return "";
  return clampName(value.slice(0, 200).replace(/\s+/g, " ").trim()).trim();
}

export type Role = "caller" | "friend";

/** How a finished call ended. */
export type Outcome = "ended" | "declined" | "missed";

/** A call as one of its two phones sees it. */
export interface SeatView {
  phase: "ringing" | "live" | Outcome;
  myName: string;
  /** The other person's name, once known. */
  theirName: string;
  theyAreHere: boolean;
  /** How long the call has been live, in milliseconds. */
  elapsed: number;
  /** Sent with the end of a call that was hung up. */
  receipt?: Receipt;
}

/** What someone without a seat finds at a call's link. */
export type LinkState = { kind: "ringing"; callerName: string } | { kind: Outcome | "full" | "unknown" };

/**
 * What opens one seat in a call: 32 hex digits. The friend's phone makes its own
 * before answering, so it can take the seat back even if the reply is lost.
 */
export const isSeatKey = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{32}$/.test(value);

/** Both people's lines as the server last had them. */
export interface Lines {
  mine: LineState;
  theirs: LineState;
  /** Your own letter totals. */
  tally: Tally;
}

export type Rejoined = { role: Role; view: SeatView; link: string; lines: Lines } | { receipt: Receipt };

/**
 * A phone that was offline sends what it queued before it has its seat back, so
 * anything that must not be lost names the call and the key.
 */
export interface ClientToServer {
  /** Starts a call. The reply is null without a name. */
  create: (name: string, reply: (call: { id: string; key: string } | null) => void) => void;
  /** Looks at a link, and keeps hearing about changes to it. */
  open: (id: string, reply: (state: LinkState) => void) => void;
  /** The reply is null if the call can't be answered. */
  answer: (id: string, name: string, key: string, reply: (view: SeatView | null) => void) => void;
  decline: (id: string) => void;
  /**
   * Takes back your own seat after a reload or a dropped connection. A phone
   * that comes back just after the call ended gets the receipt instead.
   */
  rejoin: (id: string, key: string, reply: (seat: Rejoined | null) => void) => void;
  hangUp: (id: string, key: string, reply: (receipt: Receipt | null) => void) => void;
  name: (id: string, key: string, name: string) => void;
  /** The whole current line, with your running letter totals. */
  line: (line: LineState, tally: Tally) => void;
  /** Shakes the other phone's screen. */
  buzz: () => void;
}

export interface ServerToClient {
  call: (view: SeatView) => void;
  link: (state: LinkState) => void;
  line: (line: LineState) => void;
  buzz: () => void;
}
