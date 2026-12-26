import { describe, expect, test } from "bun:test";
import { MAX_LINE, MAX_NAME, clampLine, cleanName, isLineState, lineLength } from "./protocol";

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
});

describe("isLineState", () => {
  test("accepts a line", () => {
    expect(isLineState({ n: 1, previous: "a", current: "b" })).toBe(true);
  });

  test("rejects long lines and wrong shapes", () => {
    expect(isLineState({ n: 0, previous: "", current: "a".repeat(MAX_LINE + 1) })).toBe(false);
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
});
