/**
 * The typing field on an iPhone can keep a line that Return finished, and hand it
 * back with the next key, seen with a hardware keyboard. This takes it off again.
 */
export function createKeptLine() {
  let finished = "";
  /** Whether the field has been caught keeping it. */
  let caught = false;

  return {
    /** Return finished this line. */
    returned(line: string) {
      finished = line;
      caught = false;
    },
    /** What was typed, without a line the field should have let go of. */
    typed(text: string) {
      // One key can't type the whole line again and more, so longer means it was kept.
      if (finished && text.startsWith(finished) && (caught || text.length > finished.length)) {
        caught = true;
        return text.slice(finished.length);
      }
      finished = "";
      return text;
    },
  };
}
