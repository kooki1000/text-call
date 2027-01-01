/** How long after the line is cleared a change is the iPhone's and not yours. */
const AFTER_CLEAR_MS = 200;

/**
 * The typing field on an iPhone can keep a line that Return finished, and hand it
 * back with the next key, seen with a hardware keyboard. It can also put a correction
 * it had waiting into a line that was just cleared. This takes both off again.
 */
export function createKeptLine(now: () => number = Date.now) {
  let clearedAt = -Infinity;
  let finished = "";
  /** What the field held when it was last caught keeping it. */
  let held = "";
  /** The key behind the next change, which an iPhone reports first. */
  let key = "";

  return {
    /** Return finished this line. */
    returned(line: string) {
      key = "";
      // Return on an empty line leaves the field holding whatever it did.
      if (!line.trim()) return;
      finished = line;
      held = "";
    },
    /** The line was cleared. */
    cleared() {
      clearedAt = now();
      finished = "";
      key = "";
    },
    pressed(next: string) {
      key = next;
    },
    /** What was typed, without a line the field should have let go of. */
    typed(text: string) {
      if (now() - clearedAt < AFTER_CLEAR_MS) {
        key = "";
        return "";
      }
      // Kept if it is what the field held, the finished line at first, and then just the
      // key. A swiped word or a paste that starts the same way doesn't look like this,
      // and nor does the line being typed again once the field has let go.
      const grown = key !== "" && text === (held || finished) + key;
      const rubbedOut = key === "Backspace" && held.startsWith(text);
      key = "";
      if (!finished || !(grown || rubbedOut)) {
        finished = "";
        return text;
      }
      held = text;
      return text.slice(finished.length);
    },
  };
}
