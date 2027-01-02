import { expect, test } from "bun:test";
import { readLink } from "./link";

test("finds the call in a link", () => {
  for (const link of [
    "http://192.168.1.5:3000/c/k7f2q8mw",
    " https://mac.local:3443/c/k7f2q8mw/ ",
    "ringtype://c/k7f2q8mw",
    "192.168.1.5:3000/c/k7f2q8mw?x=1",
  ]) {
    expect(readLink(link)).toEqual({ id: "k7f2q8mw" });
  }
});

test("finds the secret after the #", () => {
  const secret = "0123456789abcdefABCD-_";
  for (const link of [`http://192.168.1.5:3000/c/k7f2q8mw#${secret}`, ` ringtype://c/k7f2q8mw?x=1#${secret} `]) {
    expect(readLink(link)).toEqual({ id: "k7f2q8mw", secret });
  }
  // One that was cut off on the way is no secret.
  expect(readLink(`ringtype://c/k7f2q8mw#${secret.slice(1)}`)).toEqual({ id: "k7f2q8mw" });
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
    expect(readLink(link)).toBeUndefined();
  }
});
