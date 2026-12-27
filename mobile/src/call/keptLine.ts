/**
 * The typing field on an iPhone can keep a line that Return finished, and hand it
 * back with the next key, seen with a hardware keyboard. This takes it off again.
 */
export function createKeptLine() {
  let finished = "";
  /** Whether the field has been caught keeping it. */
  let caught = false;
  /** The key behind the next change, which an iPhone reports first. */
  let key = "";

  return {
    /** Return finished this line. */
    returned(line: string) {
      key = "";
      // Return on an empty line leaves the field holding whatever it did.
      if (!line.trim()) return;
      finished = line;
      caught = false;
    },
    pressed(next: string) {
      key = next;
    },
    /** What was typed, without a line the field should have let go of. */
    typed(text: string) {
      // Kept if it is the finished line and then just the key. A swiped word or a
      // paste that starts the same way as that line doesn't look like this.
      const kept = finished && (caught ? text.startsWith(finished) : key !== "" && text === finished + key);
      key = "";
      if (!kept) {
        finished = "";
        return text;
      }
      caught = true;
      return text.slice(finished.length);
    },
  };
}
