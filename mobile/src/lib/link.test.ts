import { expect, test } from "bun:test";
import { callId } from "./link";

test("finds the call in a link", () => {
  for (const link of [
    "http://192.168.1.5:3000/c/k7f2q8mw",
    " https://mac.local:3443/c/k7f2q8mw/ ",
    "ringtype://c/k7f2q8mw",
    "192.168.1.5:3000/c/k7f2q8mw?x=1",
  ]) {
    expect(callId(link)).toBe("k7f2q8mw");
  }
});

test("anything else is not a call link", () => {
  for (const link of [
    "",
    "k7f2q8mw",
    "http://192.168.1.5:3000/call",
    "http://a/c/",
    "http://a/c/NOT-ONE",
    "see /c/a b",
  ]) {
    expect(callId(link)).toBeUndefined();
  }
});
