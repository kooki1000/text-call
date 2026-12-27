import { describe, expect, test } from "bun:test";
import { createKeptLine } from "./keptLine";

const after = (line: string, ...texts: string[]) => {
  const kept = createKeptLine();
  kept.returned(line);
  return texts.map((text) => kept.typed(text));
};

describe("createKeptLine", () => {
  test("leaves typing alone once the field has cleared", () => {
    expect(after("no", "n", "no", "nope")).toEqual(["n", "no", "nope"]);
    expect(after("a", "a", "ab")).toEqual(["a", "ab"]);
  });

  test("takes off a line the field kept, for as long as it keeps it", () => {
    expect(after("hello", "hellox", "helloxy", "helloxy".slice(0, 5), "h")).toEqual(["x", "xy", "", "h"]);
  });

  test("stops once the field lets go", () => {
    expect(after("hi", "hix", "x", "hi there")).toEqual(["x", "x", "hi there"]);
  });

  test("does nothing before Return", () => {
    expect(createKeptLine().typed("hello")).toBe("hello");
  });
});
