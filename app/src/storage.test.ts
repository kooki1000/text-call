import { expect, test } from "bun:test";
import { clearSeat, loadSeat, saveSeat } from "./storage";

const blocked = () => {
  throw new Error("blocked");
};

test("a seat key is kept for the page's life when storage is blocked", () => {
  const real = globalThis.localStorage;
  globalThis.localStorage = { getItem: blocked, setItem: blocked, removeItem: blocked } as unknown as Storage;
  try {
    saveSeat("abc", "key");
    expect(loadSeat("abc")).toBe("key");
    clearSeat("abc");
    expect(loadSeat("abc")).toBeNull();
  } finally {
    globalThis.localStorage = real;
  }
});
