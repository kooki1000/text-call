import { expect, test } from "bun:test";
import { MAX_LINE, emptyLine } from "./protocol";
import { enterLine, isBigEmoji, typeLine } from "./line";

test("Return moves the line up and starts an empty one", () => {
  const typed = typeLine(emptyLine, "ramen?");
  expect(enterLine(typed)).toEqual({ n: 1, previous: "ramen?", current: "" });
});

test("Return on a blank line keeps the previous one", () => {
  const line = { n: 1, previous: "ramen?", current: "  " };
  expect(enterLine(line)).toEqual({ n: 1, previous: "ramen?", current: "" });
});

test("a line stops at the limit", () => {
  expect(typeLine(emptyLine, "a".repeat(MAX_LINE + 20)).current).toHaveLength(MAX_LINE);
});

test("one emoji on its own is shown big", () => {
  for (const line of ["😂", "❤️", "©️", "👍🏽", "🏽", "👨‍👩‍👧", "🏳️‍🌈", "🧑🏽‍💻", "🇹🇭", "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "1️⃣", " 🎉 "]) {
    expect(isBigEmoji(line)).toBe(true);
  }
});

test("anything else stays at the usual size", () => {
  for (const line of ["", " ", "a", "1", "1\uFE0F", "字", "©", "❤", "😂😂", "😂 ok", "ok 😂", "🇹", "😂\u200D"])
    expect(isBigEmoji(line)).toBe(false);
});
