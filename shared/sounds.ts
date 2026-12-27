/** The notes of each sound. The website plays them as they are, and the app has them as files. */

export type Note = [frequency: number, start: number, length: number];

// Up three notes and back one.
export const RINGTONE: Note[] = [
  [784, 0, 0.18],
  [988, 0.13, 0.18],
  [1175, 0.26, 0.18],
  [988, 0.39, 0.4],
];
// Two notes falling.
export const HANG_UP: Note[] = [
  [523, 0, 0.16],
  [392, 0.14, 0.3],
];
// Two low rattles.
export const BUZZ: Note[] = [
  [160, 0, 0.22],
  [160, 0.26, 0.3],
];
