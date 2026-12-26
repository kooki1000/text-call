/** The words and numbers of a receipt, shared by the screen and the saved image. */

import { formatDuration, type Receipt } from "../../../shared/receipt";

export const sharedRows = ({ length, longestPause, together }: Receipt) =>
  [
    ["Call length", formatDuration(length)],
    ["Longest pause", formatDuration(longestPause)],
    ["Typed together", `${together} ${together === 1 ? "time" : "times"}`],
  ] as const;

export const personRows = ({ people }: Receipt) =>
  [
    ["Letters typed", people[0].typed.toLocaleString("en"), people[1].typed.toLocaleString("en")],
    ["Letters taken back", people[0].takenBack.toLocaleString("en"), people[1].takenBack.toLocaleString("en")],
  ] as const;

const time = (date: Date) => date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
const day = (date: Date) => date.toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Who was on the call and when. `now` leaves out the date, for a call from today. */
export function whoAndWhen({ people, answeredOn }: Receipt, now?: Date) {
  const then = new Date(answeredOn);
  const date = now && then.toDateString() === now.toDateString() ? "today" : day(then);
  return `${people[0].name} and ${people[1].name}, ${date} at ${time(then)}`;
}
