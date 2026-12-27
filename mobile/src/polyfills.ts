/** What the website and server have that React Native's JavaScript engine doesn't. */
import "unicode-segmenter/intl-polyfill";

/** The receipt sorts with this. */
function toSorted<T>(this: T[], compare?: (a: T, b: T) => number) {
  // Sorting a copy in place is what this function is for.
  // oxlint-disable-next-line unicorn/no-array-sort
  return [...this].sort(compare);
}

if (!Array.prototype.toSorted) {
  // Added to the prototype on purpose, as a polyfill has to be.
  // oxlint-disable-next-line no-extend-native
  Object.defineProperty(Array.prototype, "toSorted", { configurable: true, writable: true, value: toSorted });
}
