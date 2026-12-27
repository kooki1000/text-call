/**
 * The typing field on an iPhone can keep a line that Return finished, and hand it
 * back with the next key, seen with a hardware keyboard. This takes it off again.
 */
export function createKeptLine() {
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
    pressed(next: string) {
      key = next;
    },
    /** What was typed, without a line the field should have let go of. */
    typed(text: string) {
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
