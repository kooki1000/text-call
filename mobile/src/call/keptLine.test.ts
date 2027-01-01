import { describe, expect, test } from "bun:test";
import { createKeptLine } from "./keptLine";

/** What the field holds after a key, or after a paste, which has none. */
type Change = [key: string, text: string];

const after = (line: string, ...changes: Change[]) => {
  const kept = createKeptLine();
  kept.returned(line);
  return changes.map(([key, text]) => {
    if (key) kept.pressed(key);
    return kept.typed(text);
  });
};

describe("createKeptLine", () => {
  test("leaves typing alone once the field has cleared", () => {
    expect(after("no", ["n", "n"], ["o", "no"], ["p", "nop"])).toEqual(["n", "no", "nop"]);
    expect(after("a", ["a", "a"], ["b", "ab"])).toEqual(["a", "ab"]);
  });

  test("keeps the start of a swiped word or a paste that begins like the finished line", () => {
    expect(after("I", ["It", "It"])).toEqual(["It"]);
    expect(after("ok", ["okay", "okay"])).toEqual(["okay"]);
    expect(after("ha", ["", "haha"])).toEqual(["haha"]);
    expect(after("ha", ["", "ha"])).toEqual(["ha"]);
  });

  test("takes off a line the field kept, for as long as it keeps it", () => {
    expect(after("hello", ["x", "hellox"], ["y", "helloxy"], ["Backspace", "hellox"], ["Backspace", "hello"])).toEqual([
      "x",
      "xy",
      "x",
      "",
    ]);
  });

  test("leaves the line typed again after catching it once", () => {
    expect(after("ok", ["o", "oko"], ["k", "ok"], ["a", "oka"], ["y", "okay"])).toEqual(["o", "ok", "oka", "okay"]);
  });

  test("still does after Return again on an empty line", () => {
    const kept = createKeptLine();
    kept.returned("hello");
    kept.returned("");
    kept.pressed("x");
    expect(kept.typed("hellox")).toBe("x");
  });

  test("stops once the field lets go", () => {
    expect(after("hi", ["x", "hix"], ["y", "xy"], [" ", "hi "])).toEqual(["x", "xy", "hi "]);
  });

  test("drops a correction that lands in a line just cleared", () => {
    let time = 1000;
    const kept = createKeptLine(() => time);
    kept.cleared("teh");
    kept.pressed("The");
    expect(kept.typed("The")).toBe("");
    time += 300;
    kept.pressed("a");
    expect(kept.typed("a")).toBe("a");
  });

  test("keeps letters typed straight after clearing", () => {
    const kept = createKeptLine(() => 1000);
    kept.cleared("teh");
    kept.pressed("x");
    expect(kept.typed("x")).toBe("x");
    kept.pressed("y");
    expect(kept.typed("xy")).toBe("xy");
  });

  test("drops a capital put on a single cleared letter", () => {
    const kept = createKeptLine(() => 1000);
    kept.cleared("i");
    kept.pressed("I");
    expect(kept.typed("I")).toBe("");
  });

  test("does nothing before Return", () => {
    expect(createKeptLine().typed("hello")).toBe("hello");
  });
});
