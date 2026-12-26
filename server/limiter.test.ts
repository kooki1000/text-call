import { expect, test } from "bun:test";
import { createLimiter } from "./limiter";

test("allows a burst, then a steady rate", () => {
  let time = 0;
  const allow = createLimiter(3, 10, () => time);
  expect([allow(), allow(), allow(), allow()]).toEqual([true, true, true, false]);
  time = 100;
  expect([allow(), allow()]).toEqual([true, false]);
  time = 10_000;
  expect([allow(), allow(), allow(), allow()]).toEqual([true, true, true, false]);
});
