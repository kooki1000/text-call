import { expect, test } from "bun:test";
import { BOX_LENGTH, MAX_NAME, TOTALS_LENGTH, isSealedLine, type SealedLine, type SeatNumber } from "./protocol";
import { createLock, newSecret, openReceipt } from "./seal";

const random = (count: number) => crypto.getRandomValues(new Uint8Array(count));
const secret = newSecret(random);
const lock = createLock("abcd2345", secret, random);

const line = { n: 3, previous: "see you at 8", current: "もうすぐ着くよ 🚲" };
const tally = { typed: 42, takenBack: 7 };

test("a line and its totals come back as they went in", () => {
  expect(lock.open(1, lock.seal(1, 5, "Sam", line, tally))).toEqual({ name: "Sam", line, tally });
});

test("what is typed can't be read off the message, and neither can its length", () => {
  const short = lock.seal(0, 1, "K", { n: 0, previous: "", current: "" }, { typed: 0, takenBack: 0 });
  // The longest there can be: 120 characters of four bytes on both lines.
  const longest = "𝔸".repeat(120);
  const name = "𝔸".repeat(MAX_NAME);
  const long = lock.seal(0, 2, name, { n: 9, previous: longest, current: longest }, tally);
  expect(short.box).toHaveLength(BOX_LENGTH);
  expect(long.box).toHaveLength(BOX_LENGTH);
  expect(short.totals).toHaveLength(TOTALS_LENGTH);
  expect(long.totals).toHaveLength(TOTALS_LENGTH);
  expect(isSealedLine(short) && isSealedLine(long)).toBe(true);
  expect(lock.open(0, long)).toMatchObject({ name, line: { previous: longest, current: longest } });
  // The same line twice looks different.
  expect(lock.seal(0, 3, "K", line, tally).box).not.toBe(lock.seal(0, 3, "K", line, tally).box);
});

const flip = (text: string, at: number) => text.slice(0, at) + (text[at] === "A" ? "B" : "A") + text.slice(at + 1);
const changed = (sealed: SealedLine) => ({ ...sealed, box: flip(sealed.box, 100) });

test("a line that was changed or moved doesn't open", () => {
  const sealed = lock.seal(1, 5, "Sam", line, tally);
  expect(lock.open(1, changed(sealed))).toBeNull();
  expect(lock.open(1, { ...sealed, totals: flip(sealed.totals, 40) })).toBeNull();
  // The words passed off as totals.
  expect(lock.openTally(1, sealed)).toBeNull();
  // Under someone else's seat.
  expect(lock.open(2, sealed)).toBeNull();
  // Passed off as newer than it is.
  expect(lock.open(1, { ...sealed, seq: 6 })).toBeNull();
  // In another call with the same secret, or this call with another one.
  expect(createLock("wxyz6789", secret, random).open(1, sealed)).toBeNull();
  expect(createLock("abcd2345", newSecret(random), random).open(1, sealed)).toBeNull();
  expect(lock.open(1, { ...sealed, box: "not a locked line" })).toBeNull();
});

/** What the server puts on a receipt for a line: its totals and not its words. */
const totalsOf = (seat: SeatNumber, name: string, sent = tally) => {
  const { seq, totals } = lock.seal(seat, 1, name, line, sent);
  return { seq, box: totals };
};

test("the receipt's letters are counted from everyone's last totals", () => {
  const receipt = openReceipt(
    {
      answeredOn: 1,
      length: 2,
      longestPause: 3,
      together: 4,
      people: [
        { seat: 0, name: "Koki", left: false, totals: totalsOf(0, "Koki") },
        // Never typed, but stayed to the end.
        { seat: 1, name: "Sam", left: false },
        // Left, and their line was only ever cleared.
        { seat: 2, name: "Mia", left: true, totals: totalsOf(2, "Mia", { typed: 0, takenBack: 0 }) },
      ],
    },
    lock,
  );
  expect(receipt).toEqual({
    answeredOn: 1,
    length: 2,
    longestPause: 3,
    together: 4,
    people: [
      { name: "Koki", typed: 42, takenBack: 7 },
      { name: "Sam", typed: 0, takenBack: 0 },
    ],
  });
});

test("names come from what was locked, not from the server", () => {
  // The server swaps the two names on the receipt.
  const receipt = openReceipt(
    {
      answeredOn: 1,
      length: 2,
      longestPause: 3,
      together: 4,
      people: [
        { seat: 0, name: "Sam", left: false, totals: totalsOf(0, "Koki") },
        { seat: 1, name: "Koki", left: false, totals: totalsOf(1, "Sam", { typed: 5, takenBack: 0 }) },
      ],
    },
    lock,
  );
  expect(receipt.people.map(({ name, typed }) => [name, typed])).toEqual([
    ["Koki", 42],
    ["Sam", 5],
  ]);
});
