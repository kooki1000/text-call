import { expect, test } from "bun:test";
import { EMOJI, advance, startAnswering, startCalling, withLink, type CallKeys } from "./exchange";
import type { Exchange } from "./protocol";
import { newSecret } from "./seal";

const random = (count: number) => crypto.getRandomValues(new Uint8Array(count));
const call = "abcd2345";
type Ready = Extract<CallKeys, { state: "ready" }>;

/** Two phones agreeing through a server that passes everything on as it is. */
function agree() {
  const caller = startCalling(random);
  const friend = startAnswering(caller.commit, random)!;
  const first = advance(caller.keys, call, { friendKey: friend.publicKey }, random);
  const second = advance(friend.keys, call, { friendKey: friend.publicKey, reveal: first.reveal }, random);
  return { caller, friend, first, theirs: second.keys as Ready, mine: first.keys as Ready };
}

test("both phones end up with the caller's secret and the same four emoji", () => {
  const { caller, mine, theirs } = agree();
  expect(mine.state).toBe("ready");
  expect(theirs).toEqual({ state: "ready", secret: mine.secret, emoji: mine.emoji! });
  expect(mine.secret).toBe((caller.keys as Extract<CallKeys, { state: "calling" }>).secret);
  expect(mine.emoji).toHaveLength(4);
  for (const emoji of mine.emoji!) expect(EMOJI).toContain(emoji);
});

test("there are 64 emoji to tell apart, all drawn in color", () => {
  expect(new Set(EMOJI).size).toBe(64);
  for (const emoji of EMOJI) expect(emoji).toMatch(/^\p{Emoji_Presentation}$/u);
});

test("a server that swaps in its own keys gives the two phones different emoji", () => {
  const caller = startCalling(random);
  // It rings the friend as if it were the caller, and answers the caller as if it were the friend.
  const asCaller = startCalling(random);
  const friend = startAnswering(asCaller.commit, random)!;
  const asFriend = startAnswering(caller.commit, random)!;

  const mine = advance(caller.keys, call, { friendKey: asFriend.publicKey }, random).keys as Ready;
  const sent = advance(asCaller.keys, call, { friendKey: friend.publicKey }, random).reveal!;
  const theirs = advance(friend.keys, call, { reveal: sent }, random).keys as Ready;
  expect([mine.state, theirs.state]).toEqual(["ready", "ready"]);
  expect(theirs.emoji).not.toEqual(mine.emoji);
});

test("a key that doesn't match the fingerprint from the ring is refused", () => {
  const { first } = agree();
  // The friend was rung with someone else's fingerprint.
  const friend = startAnswering(startCalling(random).commit, random)!;
  expect(advance(friend.keys, call, { reveal: first.reveal }, random).keys).toEqual({ state: "failed" });
});

test("a locked secret that was changed, or moved to another call, is refused", () => {
  const caller = startCalling(random);
  const friend = startAnswering(caller.commit, random)!;
  const { reveal } = advance(caller.keys, call, { friendKey: friend.publicKey }, random);
  const secret = (reveal!.secret.startsWith("A") ? "B" : "A") + reveal!.secret.slice(1);
  expect(advance(friend.keys, call, { reveal: { ...reveal!, secret } }, random).keys.state).toBe("failed");
  expect(advance(friend.keys, "wxyz6789", { reveal }, random).keys.state).toBe("failed");
});

test("a public key that gives no shared secret is refused", () => {
  const caller = startCalling(random);
  expect(advance(caller.keys, call, { friendKey: "A".repeat(43) }, random).keys).toEqual({ state: "failed" });
});

test("the caller never takes a second friend's key, but sends theirs again until it arrives", () => {
  const { first } = agree();
  const other = startAnswering("c".repeat(43), random)!;
  const again: Exchange = { friendKey: other.publicKey };
  expect(advance(first.keys, call, again, random)).toEqual({ keys: first.keys, reveal: first.reveal! });
  expect(advance(first.keys, call, { ...again, reveal: first.reveal }, random)).toEqual({ keys: first.keys });
});

test("a ring doesn't replace the secret a link brought", () => {
  const held = withLink(undefined, newSecret(random));
  expect(startAnswering(startCalling(random).commit, random, held)).toBeNull();
});

test("a link's secret doesn't replace what two friends' phones agreed on", () => {
  const { caller, friend, mine, theirs } = agree();
  const secret = newSecret(random);
  for (const held of [caller.keys, friend.keys, mine, theirs]) expect(withLink(held, secret)).toBe(held);
  // It does replace an older link's, and a friend call that failed.
  const ready = { state: "ready" as const, secret };
  expect(withLink(withLink(undefined, newSecret(random)), secret)).toEqual(ready);
  expect(withLink({ state: "failed" }, secret)).toEqual(ready);
});

test("each phone keeps who it agreed with, from before the server answered", () => {
  const caller = startCalling(random, "Sam");
  const friend = startAnswering(caller.commit, random, undefined, "Koki")!;
  const first = advance(caller.keys, call, { friendKey: friend.publicKey }, random);
  const second = advance(friend.keys, call, { reveal: first.reveal }, random);
  expect(first.keys).toMatchObject({ state: "ready", peer: "Sam" });
  expect(second.keys).toMatchObject({ state: "ready", peer: "Koki" });
});
