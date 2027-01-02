/** What phones and the server send each other, and the limits on it. */

import { textLength } from "./bytes";

/** The most people in a call. More than this and a phone has no room for everyone's words above the keyboard. */
export const MAX_PEOPLE = 4;
/** A line's limit in Latin letters. A wide character, such as a Japanese one, takes two. */
export const MAX_LINE = 120;
/** A phone sends at most one line update in this long. */
export const SEND_INTERVAL_MS = 100;
/** A name's limit in characters. */
export const MAX_NAME = 24;
/** The server allows bursts after a slow patch of Wi-Fi, then this many updates a second. */
export const LINE_BURST = 120;
export const LINES_PER_SECOND = 20;
/** A phone can buzz the others this often. */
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

/**
 * A locked line is a nonce, the line and its writer's name padded to one size, and
 * a tag that shows any change. Their letter totals are locked the same way, on
 * their own, with the name again for the receipt. See seal.ts.
 */
export const NONCE_BYTES = 24;
export const PLAIN_BYTES = 1152;
/** Two counts, then the name after its length, at up to four bytes a character. */
export const TOTALS_BYTES = 8 + 2 + MAX_NAME * 4;
export const TAG_BYTES = 16;
/** A call's secret, and a public key or fingerprint while two friends' phones agree on one. */
export const SECRET_BYTES = 16;
export const KEY_BYTES = 32;

/** Something locked, as it passes through the server, which can't read it. */
export interface Sealed {
  /** Goes up with each change, so a line sent again after a reconnect doesn't pass for typing. */
  seq: number;
  /** What is locked. Each kind is always the same length. */
  box: string;
}

/** A locked line. `totals` is apart, so a receipt can carry it without the words. */
export interface SealedLine extends Sealed {
  totals: string;
}

/** How long a locked line, and locked totals, are as text. */
export const BOX_LENGTH = textLength(NONCE_BYTES + PLAIN_BYTES + TAG_BYTES);
export const TOTALS_LENGTH = textLength(NONCE_BYTES + TOTALS_BYTES + TAG_BYTES);

const isText = (length: number) => {
  const pattern = new RegExp(`^[A-Za-z0-9_-]{${length}}$`);
  return (value: unknown): value is string => typeof value === "string" && pattern.test(value);
};

export const isSecret = isText(textLength(SECRET_BYTES));
/** A call's id as it goes in a link. Nothing else from the server may go into an address. */
export const isCallId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-z0-9]{1,32}$/.test(value);
/** A public key, or a fingerprint of one. */
export const isPublicKey = isText(textLength(KEY_BYTES));
const isBox = isText(BOX_LENGTH);
const isLockedTotals = isText(TOTALS_LENGTH);
const isLockedSecret = isText(textLength(NONCE_BYTES + SECRET_BYTES + TAG_BYTES));

export function isSealedLine(value: unknown): value is SealedLine {
  if (typeof value !== "object" || value === null) return false;
  const { seq, box, totals } = value as Record<string, unknown>;
  return Number.isSafeInteger(seq) && (seq as number) >= 0 && isBox(box) && isLockedTotals(totals);
}

/** The caller's half of agreeing on a secret with a friend's phone. */
export interface Reveal {
  callerKey: string;
  /** The call's secret, locked for the friend. */
  secret: string;
}

export function isReveal(value: unknown): value is Reveal {
  if (typeof value !== "object" || value === null) return false;
  const { callerKey, secret } = value as Record<string, unknown>;
  return isPublicKey(callerKey) && isLockedSecret(secret);
}

/** What the two phones of a call to a friend have sent each other so far. See exchange.ts. */
export interface Exchange {
  friendKey?: string;
  reveal?: Reveal;
}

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

/** Names are cut off with "…" where they don't fit, so every character counts as one. */
export const clampName = (text: string) => clamp(text, MAX_NAME, lineLength);

/** A name as it's kept: one line, trimmed and no longer than the limit. Empty if there is none. */
export function cleanName(value: unknown): string {
  if (typeof value !== "string") return "";
  return clampName(value.slice(0, 200).replace(/\s+/g, " ").trim()).trim();
}

/** Which seat someone has, in the order people joined. The caller's is 0. */
export type SeatNumber = number;

/** How a finished call ended. */
export type Outcome = "ended" | "missed";

/** Someone in a call, as the others see them. */
export interface Someone {
  seat: SeatNumber;
  name: string;
  here: boolean;
  /** The account they're signed in to, if any. Only sent to people in the call. */
  username?: string;
}

/** Someone with an account. */
export interface Person {
  username: string;
  /** What they're called in calls. */
  name: string;
}

/** Your friends list, as the server sends it to a signed-in connection. */
export interface Friends {
  friends: (Person & { online: boolean })[];
  /** Requests waiting for your answer. */
  requests: Person[];
  /** The usernames you've asked who haven't accepted yet. */
  sent: string[];
}

/**
 * What came of asking someone to be friends. "friends" means you are now, or
 * already were. Null if the connection isn't signed in.
 */
export type AddResult = "sent" | "friends" | "unknown" | "self" | "tooMany" | null;

/** A friend's call that is ringing for you. */
export interface Ring {
  id: string;
  from: Person;
  /** The fingerprint of the caller's public key, which the key they send later must match. */
  commit: string;
}

/** A receipt as the server has it: it times the call, and only the phones can count the letters. */
export interface SealedReceipt {
  answeredOn: number;
  length: number;
  longestPause: number;
  together: number;
  people: {
    seat: SeatNumber;
    name: string;
    /** Left while the call went on, so they only get a row if they typed. */
    left: boolean;
    /** Their letter totals, and none of their words. */
    totals?: Sealed;
  }[];
}

/** A call as one of its phones sees it. */
export interface SeatView {
  phase: "ringing" | "live" | Outcome;
  /** Your own seat. Unset until the server has seated you. */
  seat?: SeatNumber;
  myName: string;
  /** Everyone else, in the order they joined. */
  others: Someone[];
  /** How many more people can join. */
  room: number;
  /** While the call rings, the last friend to turn it down. */
  declinedBy?: string;
  /** While a call to a friend rings, who it rings. */
  calling?: Person;
  /** In a call to a friend, only for the caller and that friend. */
  exchange?: Exchange;
  /** How long the call has been live, in milliseconds. */
  elapsed: number;
  /** Sent with the end of a call that was hung up. */
  receipt?: SealedReceipt;
}

/** What someone without a seat finds at a call's link. */
export type LinkState = { kind: "ringing" | "live"; people: Someone[] } | { kind: Outcome | "full" | "unknown" };

/**
 * What opens one seat in a call: 32 hex digits. The friend's phone makes its own
 * before answering, so it can take the seat back even if the reply is lost.
 */
export const isSeatKey = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{32}$/.test(value);

/** Everyone's last lines, as the server has them. Nothing for someone who hasn't typed. */
export interface Lines {
  mine?: SealedLine;
  others: { seat: SeatNumber; line?: SealedLine }[];
}

/** What a phone needs to show a call it has a seat in. */
export interface Seated {
  view: SeatView;
  link: string;
  lines: Lines;
}

/**
 * A phone that was offline sends what it queued before it has its seat back, so
 * anything that must not be lost names the call and the key.
 */
export interface ClientToServer {
  /** Starts a call. The reply is null without a name. */
  create: (name: string, reply: (call: { id: string; key: string } | null) => void) => void;
  /** Looks at a link, and keeps hearing about changes to it. */
  open: (id: string, reply: (state: LinkState) => void) => void;
  /**
   * Answers a ringing call or joins a live one. The reply is null if there's no
   * room or no call. A friend answering your ring sends a public key.
   */
  answer: (
    id: string,
    name: string,
    key: string,
    publicKey: string | null,
    reply: (seated: Seated | null) => void,
  ) => void;
  /** The caller of a friend sends their public key once they have the friend's. */
  reveal: (id: string, key: string, reveal: Reveal) => void;
  /** Tells the caller. The call keeps ringing for anyone else with the link. */
  decline: (id: string, name: string) => void;
  /**
   * Takes back your own seat after a reload or a dropped connection. A phone
   * that comes back too late, once its seat or the call is gone, gets the receipt instead.
   */
  rejoin: (id: string, key: string, reply: (seat: Seated | { receipt: SealedReceipt } | null) => void) => void;
  /** Leaves the call. It goes on for the others while there are two of them. */
  hangUp: (id: string, key: string, reply: (receipt: SealedReceipt | null) => void) => void;
  name: (id: string, key: string, name: string) => void;
  /** The whole current line and your running letter totals, locked. */
  line: (line: SealedLine) => void;
  /** Shakes everyone else's screen. */
  buzz: () => void;
  // The rest need a signed-in connection. What they change comes back as `friends`.
  /** Asks someone to be friends by username, or accepts them if they asked first. */
  addFriend: (username: string, reply: (result: AddResult) => void) => void;
  acceptFriend: (username: string) => void;
  /** Ends a friendship, declines their request or takes back yours. They aren't told. */
  removeFriend: (username: string) => void;
  /**
   * Starts a call that rings a friend, to be taken up with `rejoin` like any
   * other. "offline" if they don't have Ringtype open, and null if they aren't a friend.
   * `commit` is the fingerprint of your public key.
   */
  callFriend: (
    username: string,
    name: string,
    commit: string,
    reply: (call: { id: string; key: string } | "offline" | null) => void,
  ) => void;
}

export interface ServerToClient {
  call: (view: SeatView) => void;
  link: (state: LinkState) => void;
  line: (seat: SeatNumber, line: SealedLine) => void;
  buzz: (seat: SeatNumber) => void;
  /** Your whole list, on connecting and after every change. */
  friends: (list: Friends) => void;
  /**
   * Every friend's call ringing for you, on connecting and after every change.
   * Answer or decline one with its id.
   */
  ringing: (calls: Ring[]) => void;
}
