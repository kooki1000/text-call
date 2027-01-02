/**
 * Locks what is typed, so that the server passes it on without being able to read
 * it. Each call has a secret that only its phones hold: it comes in the link after
 * the #, or is agreed between two friends' phones (see exchange.ts).
 *
 * The cipher and the key derivation are the audited noble libraries'.
 */

import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { concatBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { fromText, toText } from "./bytes";
import {
  KEY_BYTES,
  NONCE_BYTES,
  PLAIN_BYTES,
  SECRET_BYTES,
  TOTALS_BYTES,
  cleanName,
  clampLine,
  isLineState,
  type LineState,
  type SealedReceipt,
  type Sealed,
  type SealedLine,
  type SeatNumber,
} from "./protocol";
import { emptyTally, isTally, type Receipt, type Tally } from "./receipt";

/** Secure random bytes. The website and the app each have their own source. */
export type Random = (bytes: number) => Uint8Array;

export const newSecret = (random: Random) => toText(random(SECRET_BYTES));

/**
 * What a locked line holds. The name is the one its writer's phone had, so the
 * server can't put someone else's beside their words.
 */
export interface Opened {
  name: string;
  line: LineState;
  tally: Tally;
}

// The line's number or the two letter counts come first, then each text after its length. Zeros fill the rest.
const NUMBER_BYTES = 4;
const COUNT_BYTES = 2 * NUMBER_BYTES;

function writeTexts(bytes: Uint8Array, at: number, texts: string[]) {
  const view = new DataView(bytes.buffer);
  for (const text of texts) {
    const encoded = utf8ToBytes(text);
    view.setUint16(at, encoded.length);
    bytes.set(encoded, at + 2);
    at += 2 + encoded.length;
  }
}

/** Reads the texts back, one each time it is called. */
function textReader(bytes: Uint8Array, at: number) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return () => {
    const end = at + 2 + view.getUint16(at);
    const text = new TextDecoder().decode(bytes.subarray(at + 2, end));
    at = end;
    return text;
  };
}

/** Always the same size, so the length of a message says nothing about what was typed. */
function pack(name: string, { n, previous, current }: LineState) {
  const bytes = new Uint8Array(PLAIN_BYTES);
  new DataView(bytes.buffer).setUint32(0, n);
  writeTexts(bytes, NUMBER_BYTES, [cleanName(name), clampLine(current), clampLine(previous)]);
  return bytes;
}

/** Null for anything but a line within its limits, whoever locked it. */
function unpack(bytes: Uint8Array) {
  if (bytes.length !== PLAIN_BYTES) return null;
  const read = textReader(bytes, NUMBER_BYTES);
  const name = cleanName(read());
  const current = read();
  const n = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
  const line = { n, previous: read(), current };
  return isLineState(line) ? { name, line } : null;
}

function packTally(name: string, { typed, takenBack }: Tally) {
  const bytes = new Uint8Array(TOTALS_BYTES);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, typed);
  view.setUint32(NUMBER_BYTES, takenBack);
  writeTexts(bytes, COUNT_BYTES, [cleanName(name)]);
  return bytes;
}

function unpackTally(bytes: Uint8Array) {
  if (bytes.length !== TOTALS_BYTES) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tally = { typed: view.getUint32(0), takenBack: view.getUint32(NUMBER_BYTES) };
  return isTally(tally) ? { name: cleanName(textReader(bytes, COUNT_BYTES)()), tally } : null;
}

/** Locks and opens the lines of one call. */
export function createLock(callId: string, secret: string, random: Random) {
  const key = hkdf(sha256, fromText(secret), utf8ToBytes(callId), utf8ToBytes("ringtype line 1"), KEY_BYTES);
  // Each only opens as what it was locked as, in the call, seat and place in the order it was locked for.
  const cipher = (kind: "line" | "totals", seat: SeatNumber, seq: number, nonce: Uint8Array) =>
    xchacha20poly1305(key, nonce, utf8ToBytes(`ringtype ${kind} 2/${callId}/${seat}/${seq}`));

  function lock(kind: "line" | "totals", seat: SeatNumber, seq: number, plain: Uint8Array) {
    // Fresh each time. Long enough that a random one never repeats.
    const nonce = random(NONCE_BYTES);
    return toText(concatBytes(nonce, cipher(kind, seat, seq, nonce).encrypt(plain)));
  }

  /** Throws if it was changed, moved from another seat or call, or locked with another secret. */
  function unlock(kind: "line" | "totals", seat: SeatNumber, seq: number, box: string) {
    const bytes = fromText(box);
    return cipher(kind, seat, seq, bytes.subarray(0, NONCE_BYTES)).decrypt(bytes.subarray(NONCE_BYTES));
  }

  /** Null if they can't be unlocked. */
  function openTally(seat: SeatNumber, { seq, box }: Sealed) {
    try {
      return unpackTally(unlock("totals", seat, seq, box));
    } catch {
      return null;
    }
  }

  return {
    seal(seat: SeatNumber, seq: number, name: string, line: LineState, tally: Tally): SealedLine {
      const box = lock("line", seat, seq, pack(name, line));
      return { seq, box, totals: lock("totals", seat, seq, packTally(name, tally)) };
    },
    /** Null if either half can't be unlocked. */
    open(seat: SeatNumber, { seq, box, totals }: SealedLine): Opened | null {
      try {
        const words = unpack(unlock("line", seat, seq, box));
        const counted = openTally(seat, { seq, box: totals });
        return words && counted ? { ...words, tally: counted.tally } : null;
      } catch {
        return null;
      }
    },
    openTally,
  };
}

export type Lock = ReturnType<typeof createLock>;

/**
 * Adds the letter counts, which only a phone with the call's secret can read, and
 * the names locked with them, so nobody's letters go under another's name.
 */
export function openReceipt({ people, ...times }: SealedReceipt, lock: Lock | undefined): Receipt {
  return {
    ...times,
    people: people.flatMap(({ seat, name, left, totals }) => {
      const counted = totals && lock?.openTally(seat, totals);
      const tally = counted ? counted.tally : emptyTally;
      // Someone who came and went without a word isn't worth a row.
      return left && tally.typed === 0 ? [] : [{ name: (counted && counted.name) || name, ...tally }];
    }),
  };
}
