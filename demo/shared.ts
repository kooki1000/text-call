/** What the demo's page and the program behind it tell each other. */

export type Who = "mia" | "sam";

export const PHONES: readonly Who[] = ["mia", "sam"];
export const NAMES: Record<Who, string> = { mia: "Mia", sam: "Sam" };
/** The caller takes the first seat of a call, and whoever answers the next. */
export const SEATS: Record<Who, number> = { mia: 0, sam: 1 };

/** A new call, and each phone's way into it. */
export interface Started {
  id: string;
  /** The port of the website itself, which the phones' ways in lead to. */
  site: number;
  phones: Record<Who, { port: number; key: string }>;
}

/** One thing that reached the server. */
export interface Row {
  /** Goes up with each one. */
  n: number;
  /** Seconds since the call was answered. */
  at: number;
  seat: number;
  name: string;
  /** The start of a locked line. Unset for a buzz. */
  box?: string;
}

/** What the server has for the call that is on the page. */
export interface Snapshot {
  id?: string;
  wifi: Record<Who, boolean>;
  /** Set once the call is over: someone hung up, or a dropped phone was away too long. */
  ended?: "hungUp" | "dropped";
  rows: Row[];
}
