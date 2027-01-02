import { expect, test } from "bun:test";
import { fromText, textLength, toText } from "./bytes";

test("bytes of any length come back from their text, which is the usual base64url", () => {
  for (let length = 0; length < 70; length++) {
    const bytes = crypto.getRandomValues(new Uint8Array(length));
    const text = toText(bytes);
    expect(text).toBe(Buffer.from(bytes).toString("base64url"));
    expect(text).toHaveLength(textLength(length));
    expect(fromText(text)).toEqual(bytes);
  }
});

test("other text is refused", () => {
  expect(() => fromText("a+b/")).toThrow();
});
