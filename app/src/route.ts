/** The call a path points to, if it's a call link. */
export const callId = (path: string) => /^\/c\/([a-z0-9]{1,32})\/?$/.exec(path)?.[1];

// What Back should do here instead of leaving the page. The last one goes first.
const held: (() => void)[] = [];

/** Makes Back run `onBack` and stay on this page. Returns a way to stop. */
export function holdBack(onBack: () => void) {
  held.push(onBack);
  return () => void held.splice(held.lastIndexOf(onBack), 1);
}

/** What Back should do right now instead of leaving the page, if anything. */
export const heldBack = () => held.at(-1);
