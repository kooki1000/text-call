/**
 * How the two phones of a call to a friend agree on its secret, when there is no
 * link to carry it.
 *
 * 1. The caller rings, with a fingerprint (SHA-256) of their public key.
 * 2. The friend answers with theirs.
 * 3. The caller sends their public key, and the call's secret locked with the key
 *    the two now share.
 *
 * Each then works out four emoji from what they share, to compare somewhere else.
 * A server that swapped in keys of its own gets different emoji on the two phones,
 * but for one guess in 64^4. The fingerprint is what holds it to one guess: it has
 * to pick its keys before it can know what they lead to. This is the same idea as
 * in Telegram's calls: https://core.telegram.org/api/end-to-end/voice-calls
 */

import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { x25519 } from "@noble/curves/ed25519.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { concatBytes, utf8ToBytes } from "@noble/hashes/utils.js";
import { fromText, toText } from "./bytes";
import { KEY_BYTES, NONCE_BYTES, SECRET_BYTES, isPublicKey, isReveal } from "./protocol";
import type { Exchange, Reveal } from "./protocol";
import { newSecret, type Random } from "./seal";

// 64 that look nothing alike, and that every phone draws in color.
export const EMOJI = [
  ..."🐶🐱🐭🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🦉🐴🦄🐝🦋🐌🐢🐙🐳🐟🦀🐍🌵🌲🌴🍀",
  ..."🍄🌻🌙⭐🔥🌈⚡⛄🍎🍌🍇🍉🍓🍒🍍🥕🌽🧀🍕🍩🎂☕⚽🎲🎸👑👓🔑🔔🚲🚀⚓",
];
const EMOJI_COUNT = 4;

/**
 * What a phone holds for one call. Kept across reloads until the call is over.
 * `peer` is who a call to a friend is with, as this phone knew them when it started.
 */
export type CallKeys =
  /** The caller of a friend, until the friend's public key arrives. */
  | { state: "calling"; secretKey: string; publicKey: string; secret: string; peer?: string }
  /** The friend, until the caller's public key arrives. */
  | { state: "answering"; secretKey: string; publicKey: string; commit: string; peer?: string }
  /** The secret is here. `emoji` is set on the two phones that agreed on it. */
  | { state: "ready"; secret: string; emoji?: string[]; peer?: string; reveal?: Reveal }
  /** What arrived didn't add up, so nothing is sent. */
  | { state: "failed" };

function keyPair(random: Random) {
  const secretKey = random(KEY_BYTES);
  return { secretKey: toText(secretKey), publicKey: toText(x25519.getPublicKey(secretKey)) };
}

const fingerprint = (publicKey: string) => toText(sha256(fromText(publicKey)));

/** The caller's keys, and the fingerprint to ring with. */
export function startCalling(random: Random, peer?: string) {
  const pair = keyPair(random);
  const keys: CallKeys = { state: "calling", ...pair, secret: newSecret(random), peer };
  return { keys, commit: fingerprint(pair.publicKey) };
}

/**
 * The friend's keys. `commit` is the fingerprint that came with the ring. Null if
 * this phone already has the secret from a link: only the server says a call is
 * ringing, and it mustn't swap that secret for one of its own.
 */
export function startAnswering(commit: string, random: Random, held?: CallKeys, peer?: string) {
  if (held?.state === "ready") return null;
  const pair = keyPair(random);
  const keys: CallKeys = { state: "answering", ...pair, commit, peer };
  return { keys, publicKey: pair.publicKey };
}

/**
 * The keys to keep once a call link's secret is here. It never replaces what two
 * friends' phones agreed on, which no link brought.
 */
export function withLink(held: CallKeys | undefined, secret: string): CallKeys {
  if (held?.state === "calling" || held?.state === "answering") return held;
  if (held?.state === "ready" && (held.emoji || held.secret === secret)) return held;
  return { state: "ready", secret };
}

/** What both phones derive, tied to this call and both public keys. */
function agree(callId: string, secretKey: string, theirKey: string, callerKey: string, friendKey: string) {
  const shared = x25519.getSharedSecret(fromText(secretKey), fromText(theirKey));
  const derive = (use: string, length: number) =>
    hkdf(
      sha256,
      shared,
      utf8ToBytes(callId),
      concatBytes(utf8ToBytes(`ringtype exchange 1 ${use}`), fromText(callerKey), fromText(friendKey)),
      length,
    );
  // Six bits pick one of the 64.
  const bits = derive("emoji", 3).reduce((all, byte) => (all << 8) | byte, 0);
  const emoji = Array.from({ length: EMOJI_COUNT }, (_, index) => EMOJI[(bits >> (18 - index * 6)) & 63]!);
  return { lockKey: derive("lock", KEY_BYTES), emoji };
}

/**
 * Takes in what the other phone has sent. `reveal` is to be sent to the server,
 * again after a reconnect for as long as it hasn't arrived there.
 */
export function advance(
  keys: CallKeys,
  callId: string,
  { friendKey, reveal }: Exchange,
  random: Random,
): { keys: CallKeys; reveal?: Reveal } {
  if (keys.state === "ready") {
    // The first key stays the one: a second try would give a server a second guess.
    return { keys, ...(keys.reveal && friendKey && !reveal && { reveal: keys.reveal }) };
  }
  const failed = { keys: { state: "failed" } as const };
  try {
    if (keys.state === "calling" && friendKey !== undefined) {
      if (!isPublicKey(friendKey)) return failed;
      const { secretKey, publicKey, secret, peer } = keys;
      const { lockKey, emoji } = agree(callId, secretKey, friendKey, publicKey, friendKey);
      const nonce = random(NONCE_BYTES);
      const locked = xchacha20poly1305(lockKey, nonce).encrypt(fromText(secret));
      const sent = { callerKey: publicKey, secret: toText(concatBytes(nonce, locked)) };
      return { keys: { state: "ready", secret, emoji, peer, reveal: sent }, reveal: sent };
    }
    if (keys.state === "answering" && reveal) {
      if (!isReveal(reveal) || fingerprint(reveal.callerKey) !== keys.commit) return failed;
      const { secretKey, publicKey } = keys;
      const { lockKey, emoji } = agree(callId, secretKey, reveal.callerKey, reveal.callerKey, publicKey);
      const bytes = fromText(reveal.secret);
      const secret = xchacha20poly1305(lockKey, bytes.subarray(0, NONCE_BYTES)).decrypt(bytes.subarray(NONCE_BYTES));
      if (secret.length !== SECRET_BYTES) return failed;
      return { keys: { state: "ready", secret: toText(secret), emoji, peer: keys.peer } };
    }
  } catch {
    // A public key that gives no shared secret, or a secret that was changed.
    return failed;
  }
  return { keys };
}
