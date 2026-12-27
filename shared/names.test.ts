import { expect, test } from "bun:test";
import { joinNames } from "./names";

const list = (...names: string[]) => joinNames(names.map((name) => ({ name })));

test("names read as a sentence would list them", () => {
  expect(list()).toBe("");
  expect(list("Koki")).toBe("Koki");
  expect(list("Koki", "Sam")).toBe("Koki and Sam");
  expect(list("Koki", "Sam", "Mia")).toBe("Koki, Sam and Mia");
});
