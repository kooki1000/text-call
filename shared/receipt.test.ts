import { expect, test } from "bun:test";
import { addChange, closingLine, emptyTally, formatDuration, isTally, type Receipt } from "./receipt";

test("counts letters typed and taken back", () => {
  let tally = addChange(emptyTally, "", "hell");
  tally = addChange(tally, "hell", "hello 👋");
  tally = addChange(tally, "hello 👋", "hel");
  expect(tally).toEqual({ typed: 7, takenBack: 4 });
  // Autocorrect that keeps the length changes nothing.
  expect(addChange(tally, "teh", "the")).toBe(tally);
});

test("doesn't count a Japanese or Chinese conversion as taking letters back", () => {
  // Each pair is what was on the line, then what the keyboard turned it into.
  for (const [before, after] of [
    ["にほん", "日本"],
    ["きょうはがっこう", "今日は学校"],
    ["sh", "し"],
    ["ni hao", "你好"],
    ["えがお", "😊"],
  ] as const) {
    expect(addChange(emptyTally, before, after)).toBe(emptyTally);
  }
});

test("counts a Japanese letter that was deleted", () => {
  expect(addChange(emptyTally, "日本語", "日本")).toEqual({ typed: 0, takenBack: 1 });
  expect(addChange(emptyTally, "がっこう", "")).toEqual({ typed: 0, takenBack: 4 });
  // Autocorrect dropping a letter still counts.
  expect(addChange(emptyTally, "helllo", "hello")).toEqual({ typed: 0, takenBack: 1 });
});

test("rejects totals that aren't counts", () => {
  expect(isTally({ typed: 1, takenBack: 0 })).toBe(true);
  expect(isTally({ typed: -1, takenBack: 0 })).toBe(false);
  expect(isTally({ typed: 1.5, takenBack: 0 })).toBe(false);
  expect(isTally(null)).toBe(false);
});

test("formats a duration as minutes and seconds", () => {
  expect(formatDuration(768_900)).toBe("12:48");
  expect(formatDuration(5000)).toBe("0:05");
});

const call = (changes: Partial<Receipt> = {}, koki = [100, 5], sam = [90, 3]): Receipt => ({
  answeredOn: 0,
  length: 600_000,
  longestPause: 4000,
  together: 0,
  people: [
    { name: "Koki", typed: koki[0]!, takenBack: koki[1]! },
    { name: "Sam", typed: sam[0]!, takenBack: sam[1]! },
  ],
  ...changes,
});

test("picks the headline from the numbers", () => {
  expect(closingLine(call({}, [1204, 312], [873, 96]))).toBe("Koki took back one letter in four");
  expect(closingLine(call({}, [60, 40], [90, 0]))).toBe("Koki took back one letter in two");
  expect(closingLine(call({}, [60, 41], [90, 0]))).toBe("Koki took back almost everything");
  expect(closingLine(call({}, [40, 40], [90, 0]))).toBe("Koki took back every letter");
  expect(closingLine(call({}, [0, 0], [0, 0]))).toBe("A whole call without a single letter");
  expect(closingLine(call({}, [30, 1], [200, 2]))).toBe("Sam did most of the talking");
  expect(closingLine(call({ together: 9 }))).toBe("You talked over each other 9 times");
  expect(closingLine(call({ longestPause: 41_000 }))).toBe("One silence went on for 0:41");
  expect(closingLine(call({}, [100, 0], [90, 0]))).toBe("Not one letter taken back. Suspicious.");
  expect(closingLine(call({ length: 9000 }, [10, 1], [8, 0]))).toBe("Short and to the point");
  expect(closingLine(call())).toBe("190 letters, and not one of them kept");
});

const group = (...totals: [number, number][]) =>
  closingLine({
    ...call(),
    people: totals.map(([typed, takenBack], index) => ({
      name: ["Koki", "Sam", "Mia", "Jun"][index]!,
      typed,
      takenBack,
    })),
  });

test("picks a headline for a group", () => {
  expect(group([1204, 160], [873, 96], [641, 214], [188, 12])).toBe("Mia took back one letter in three");
  expect(group([20, 1], [10, 0], [400, 3])).toBe("Mia did most of the talking");
  // Three times as much as anyone, but not most of it.
  expect(group([300, 3], [100, 1], [100, 1], [100, 1])).toBe("600 letters, and not one of them kept");
});
