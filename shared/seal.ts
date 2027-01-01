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
  clampLine,
  isLineState,
  type LineState,
  type SealedReceipt,
  type Sealed,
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

// Numbers first, then each line after its length. Zeros fill the rest.
const NUMBERS = 3;

/** Always the same size, so the length of a message says nothing about what was typed. */
function pack({ n, previous, current }: LineState, { typed, takenBack }: Tally) {
  const bytes = new Uint8Array(PLAIN_BYTES);
  const view = new DataView(bytes.buffer);
  [n, typed, takenBack].forEach((number, index) => view.setUint32(index * 4, number));
  let at = NUMBERS * 4;
  for (const text of [current, previous]) {
    const encoded = utf8ToBytes(clampLine(text));
    view.setUint16(at, encoded.length);
    bytes.set(encoded, at + 2);
    at += 2 + encoded.length;
  }
  return bytes;
}

/** Null for anything but a line and totals within their limits, whoever locked it. */
function unpack(bytes: Uint8Array): Opened | null {
  if (bytes.length !== PLAIN_BYTES) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const [n, typed, takenBack] = [view.getUint32(0), view.getUint32(4), view.getUint32(8)];
  let at = NUMBERS * 4;
  const read = () => {
    const end = at + 2 + view.getUint16(at);
    const text = new TextDecoder().decode(bytes.subarray(at + 2, end));
    at = end;
    return text;
  };
  const current = read();
  const line = { n, previous: read(), current };
  const tally = { typed, takenBack };
  return isLineState(line) && isTally(tally) ? { line, tally } : null;
}

/** Locks and opens the lines of one call. */
export function createLock(callId: string, secret: string, random: Random) {
  const key = hkdf(sha256, fromText(secret), utf8ToBytes(callId), utf8ToBytes("ringtype line 1"), KEY_BYTES);
  // A line only opens in the call, seat and place in the order it was locked for.
  const place = (seat: SeatNumber, seq: number) => utf8ToBytes(`ringtype line 1/${callId}/${seat}/${seq}`);

  return {
    seal(seat: SeatNumber, seq: number, line: LineState, tally: Tally): Sealed {
      // Fresh each time. Long enough that a random one never repeats.
      const nonce = random(NONCE_BYTES);
      const box = xchacha20poly1305(key, nonce, place(seat, seq)).encrypt(pack(line, tally));
      return { seq, box: toText(concatBytes(nonce, box)) };
    },
    /** Null if it was changed, moved from another seat or call, or locked with another secret. */
    open(seat: SeatNumber, { seq, box }: Sealed): Opened | null {
      try {
        const bytes = fromText(box);
        const cipher = xchacha20poly1305(key, bytes.subarray(0, NONCE_BYTES), place(seat, seq));
        return unpack(cipher.decrypt(bytes.subarray(NONCE_BYTES)));
      } catch {
        return null;
      }
    },
  };
}

export type Lock = ReturnType<typeof createLock>;

/** Adds the letter counts, which only a phone with the call's secret can read. */
export function openReceipt({ people, ...times }: SealedReceipt, lock: Lock | undefined): Receipt {
  return {
    ...times,
    people: people.flatMap(({ seat, name, left, line }) => {
      const tally = (line && lock?.open(seat, line)?.tally) ?? emptyTally;
      // Someone who came and went without a word isn't worth a row.
      return left && tally.typed === 0 ? [] : [{ name, ...tally }];
    }),
  };
}
