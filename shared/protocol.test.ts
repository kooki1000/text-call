import { describe, expect, test } from "bun:test";
import { MAX_LINE, MAX_NAME, clampLine, cleanName, isCallId, isLineState, lineLength, lineWidth } from "./protocol";

describe("line limit", () => {
  test("leaves a short line alone", () => {
    expect(clampLine("hello")).toBe("hello");
  });

  test("counts an emoji as it looks, not as two units", () => {
    expect(lineLength("hi 🍜")).toBe(4);
  });

  test("never splits an emoji at the limit", () => {
    const family = "👨‍👩‍👧";
    const line = clampLine("a".repeat(MAX_LINE - 1) + family);
    expect(line).toBe("a".repeat(MAX_LINE - 1));
  });

  test("counts wide characters as two", () => {
    for (const wide of ["あ", "ア", "漢", "한", "。", "Ａ", "　", "🍜", "𠮷"]) expect(lineWidth(wide)).toBe(2);
    for (const narrow of ["a", "é", "’", "…", "ｱ", "Ж"]) expect(lineWidth(narrow)).toBe(1);
  });

  test("holds half as many Japanese characters", () => {
    expect(clampLine("あ".repeat(MAX_LINE))).toBe("あ".repeat(MAX_LINE / 2));
    expect(clampLine("a".repeat(MAX_LINE - 1) + "あ")).toBe("a".repeat(MAX_LINE - 1));
  });
});

describe("isLineState", () => {
  test("accepts a line", () => {
    expect(isLineState({ n: 1, previous: "a", current: "b" })).toBe(true);
  });

  test("rejects long lines and wrong shapes", () => {
    expect(isLineState({ n: 0, previous: "", current: "a".repeat(MAX_LINE + 1) })).toBe(false);
    expect(isLineState({ n: 0, previous: "", current: "あ".repeat(MAX_LINE / 2 + 1) })).toBe(false);
    expect(isLineState({ n: -1, previous: "", current: "" })).toBe(false);
    expect(isLineState({ n: 0, current: "" })).toBe(false);
    expect(isLineState("line")).toBe(false);
    expect(isLineState(null)).toBe(false);
  });
});

test("cleans a name to one short line", () => {
  expect(cleanName("  Sam \n  Lee ")).toBe("Sam Lee");
  expect(cleanName("   ")).toBe("");
  expect(cleanName(42)).toBe("");
  expect(lineLength(cleanName("x".repeat(99)))).toBe(MAX_NAME);
  expect(cleanName("あ".repeat(99))).toBe("あ".repeat(MAX_NAME));
});

test("a call id carries nothing else into an address", () => {
  expect(isCallId("k7f2q8mw")).toBe(true);
  for (const id of ["", "k7f2q8mw#0123456789abcdefABCD-_", "k7f2q8mw?x=1", "k7f2q8mw/..", "a".repeat(33), 8]) {
    expect(isCallId(id)).toBe(false);
  }
});
