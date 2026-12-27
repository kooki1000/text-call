import { router, useFocusEffect, usePathname } from "expo-router";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { useRings } from "../lib/friends";

/** Set while the call screen on show has nothing left on it to lose. */
let over = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  over = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** For a call screen to say its call is over, so a friend's call can take its place. */
export function useCallOver(isOver: boolean) {
  useFocusEffect(
    useCallback(() => {
      set(isOver);
      return () => set(false);
    }, [isOver]),
  );
}

/** A friend's call takes over the screen, unless this one is busy with a call. */
export function useRingingScreen() {
  const calls = useRings();
  const onCall = usePathname().startsWith("/c/");
  const free = useSyncExternalStore(subscribe, () => over);
  // Once each, or going back while it still rings would return to it.
  const shown = useRef(new Set<string>());

  useEffect(() => {
    if (onCall && !free) return;
    const call = calls.find(({ id }) => !shown.current.has(id));
    if (!call) return;
    shown.current.add(call.id);
    // Never one call screen on another: the one underneath would take this one's news as its own.
    router[onCall ? "replace" : "push"](`/c/${call.id}`);
  }, [calls, onCall, free]);
}
