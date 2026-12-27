/** The words and numbers of a receipt, shared by the screen and the saved image. */

import { formatDuration, type Person, type Receipt } from "../../../shared/receipt";
import { joinNames } from "../lib/names";

export const sharedRows = ({ length, longestPause, together }: Receipt) =>
  [
    ["Call length", formatDuration(length)],
    ["Longest pause", formatDuration(longestPause)],
    ["Typed together", `${together} ${together === 1 ? "time" : "times"}`],
  ] as const;

interface Letters {
  /** Above the labels. */
  corner: string;
  columns: string[];
  rows: { label: string; values: string[] }[];
}

const typed = (person: Person) => person.typed.toLocaleString("en");
const takenBack = (person: Person) => person.takenBack.toLocaleString("en");

/** The table of everyone's letters. Two people get a column each, and more get a row each. */
export function letters({ people }: Receipt): Letters {
  if (people.length > 2) {
    return {
      corner: "Letters",
      columns: ["Typed", "Taken back"],
      rows: people.map((person) => ({ label: person.name, values: [typed(person), takenBack(person)] })),
    };
  }
  return {
    corner: "",
    columns: people.map((person) => person.name),
    rows: [
      { label: "Letters typed", values: people.map(typed) },
      { label: "Letters taken back", values: people.map(takenBack) },
    ],
  };
}

const time = (date: Date) => date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const day = (date: Date) => date.toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Who was on the call and when. `now` leaves out the date, for a call from today. */
export function whoAndWhen({ people, answeredOn }: Receipt, now?: Date) {
  const then = new Date(answeredOn);
  const date = now && then.toDateString() === now.toDateString() ? "today" : day(then);
  return `${joinNames(people)}, ${date} at ${time(then)}`;
}
