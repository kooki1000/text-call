/** How each number on a call receipt is counted, and the line picked from them. */

import { clampLine, lineLength, lineWidth } from "./protocol";

/** One person's running letter totals. */
export interface Tally {
  typed: number;
  takenBack: number;
}

export const emptyTally: Tally = { typed: 0, takenBack: 0 };

/** A pause in one person's typing shorter than this is still typing. */
export const TYPING_MS = 1000;

export interface Person extends Tally {
  name: string;
}

export interface Receipt {
  /** When the call was answered, in milliseconds since 1970. */
  answeredOn: number;
  /** Both in milliseconds. */
  length: number;
  longestPause: number;
  /** How many times two or more people were typing at once. */
  together: number;
  /** The caller first, then the others as they joined, so every phone shows the same receipt. */
  people: Person[];
}

/**
 * An input method shortens a line when it swaps what was typed for other characters, as in にほん
 * to 日本. Backspace only cuts from the end, so it leaves the start of what was there.
 */
const isConversion = (before: string, after: string) =>
  !before.startsWith(after) && lineWidth([...after].at(-1)!) === 2;

/**
 * Adds one change of a line to the totals. Letters taken back are counted by the
 * line getting shorter, since phone keyboards don't reliably report Backspace.
 */
export function addChange(tally: Tally, before: string, after: string): Tally {
  const was = clampLine(before);
  const is = clampLine(after);
  const grew = lineLength(is) - lineLength(was);
  if (grew > 0) return { ...tally, typed: tally.typed + grew };
  if (grew < 0 && !isConversion(was, is)) return { ...tally, takenBack: tally.takenBack - grew };
  return tally;
}

const isCount = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0;

export function isTally(value: unknown): value is Tally {
  if (typeof value !== "object" || value === null) return false;
  const { typed, takenBack } = value as Record<string, unknown>;
  return isCount(typed) && isCount(takenBack);
}

/** Minutes and seconds, such as 12:48. */
export function formatDuration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

const inWords = ["two", "three", "four", "five"];

/** How much of what someone typed they took back. Too little typing to say is zero. */
const share = (person: Person) => (person.typed >= 20 ? person.takenBack / person.typed : 0);

/** The headline: the most remarkable thing about the call. */
export function closingLine({ length, longestPause, together, people }: Receipt): string {
  const typed = people.reduce((sum, person) => sum + person.typed, 0);
  if (typed === 0) return "A whole call without a single letter";

  const unsure = people.reduce((most, person) => (share(person) > share(most) ? person : most));
  if (share(unsure) >= 0.2) {
    // "One letter in two" is the most the count below can say, and past two thirds that undersells it.
    if (unsure.takenBack >= unsure.typed) return `${unsure.name} took back every letter`;
    if (share(unsure) > 2 / 3) return `${unsure.name} took back almost everything`;
    const oneIn = Math.max(2, Math.round(unsure.typed / unsure.takenBack));
    return `${unsure.name} took back one letter in ${inWords[oneIn - 2] ?? oneIn}`;
  }

  const [loudest, next] = people.toSorted((a, b) => b.typed - a.typed) as [Person, Person];
  // In a group, three times as much as anyone else can still be less than half.
  if (typed >= 40 && loudest.typed >= next.typed * 3 && loudest.typed * 2 > typed) {
    return `${loudest.name} did most of the talking`;
  }
  if (together >= 5) return `You talked over each other ${together} times`;
  if (longestPause >= 30_000) return `One silence went on for ${formatDuration(longestPause)}`;
  if (typed >= 40 && people.every((person) => person.takenBack === 0)) return "Not one letter taken back. Suspicious.";
  if (length < 30_000) return "Short and to the point";
  return `${typed.toLocaleString("en")} letters, and not one of them kept`;
}
