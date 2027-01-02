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

/** What a locked line holds. */
export interface Opened {
  line: LineState;
  tally: Tally;
}

// The line's number first, then each text after its length. Zeros fill the rest.
const NUMBER_BYTES = 4;

/** Always the same size, so the length of a message says nothing about what was typed. */
function pack({ n, previous, current }: LineState) {
  const bytes = new Uint8Array(PLAIN_BYTES);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, n);
  let at = NUMBER_BYTES;
  for (const text of [current, previous]) {
    const encoded = utf8ToBytes(clampLine(text));
    view.setUint16(at, encoded.length);
    bytes.set(encoded, at + 2);
    at += 2 + encoded.length;
  }
  return bytes;
}

/** Null for anything but a line within its limits, whoever locked it. */
function unpack(bytes: Uint8Array): LineState | null {
  if (bytes.length !== PLAIN_BYTES) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = NUMBER_BYTES;
  const read = () => {
    const end = at + 2 + view.getUint16(at);
    const text = new TextDecoder().decode(bytes.subarray(at + 2, end));
    at = end;
    return text;
  };
  const current = read();
  const line = { n: view.getUint32(0), previous: read(), current };
  return isLineState(line) ? line : null;
}

function packTally({ typed, takenBack }: Tally) {
  const bytes = new Uint8Array(TOTALS_BYTES);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, typed);
  view.setUint32(4, takenBack);
  return bytes;
}

function unpackTally(bytes: Uint8Array): Tally | null {
  if (bytes.length !== TOTALS_BYTES) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tally = { typed: view.getUint32(0), takenBack: view.getUint32(4) };
  return isTally(tally) ? tally : null;
}

/** Locks and opens the lines of one call. */
export function createLock(callId: string, secret: string, random: Random) {
  const key = hkdf(sha256, fromText(secret), utf8ToBytes(callId), utf8ToBytes("ringtype line 1"), KEY_BYTES);
  // Each only opens as what it was locked as, in the call, seat and place in the order it was locked for.
  const cipher = (kind: "line" | "totals", seat: SeatNumber, seq: number, nonce: Uint8Array) =>
    xchacha20poly1305(key, nonce, utf8ToBytes(`ringtype ${kind} 1/${callId}/${seat}/${seq}`));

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
    seal(seat: SeatNumber, seq: number, line: LineState, tally: Tally): SealedLine {
      return { seq, box: lock("line", seat, seq, pack(line)), totals: lock("totals", seat, seq, packTally(tally)) };
    },
    /** Null if either half can't be unlocked. */
    open(seat: SeatNumber, { seq, box, totals }: SealedLine): Opened | null {
      try {
        const line = unpack(unlock("line", seat, seq, box));
        const tally = openTally(seat, { seq, box: totals });
        return line && tally ? { line, tally } : null;
      } catch {
        return null;
      }
    },
    openTally,
  };
}

export type Lock = ReturnType<typeof createLock>;

/** Adds the letter counts, which only a phone with the call's secret can read. */
export function openReceipt({ people, ...times }: SealedReceipt, lock: Lock | undefined): Receipt {
  return {
    ...times,
    people: people.flatMap(({ seat, name, left, totals }) => {
      const tally = (totals && lock?.openTally(seat, totals)) ?? emptyTally;
      // Someone who came and went without a word isn't worth a row.
      return left && tally.typed === 0 ? [] : [{ name, ...tally }];
    }),
  };
}
