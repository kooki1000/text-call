import { router, useFocusEffect, usePathname } from "expo-router";
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { useRings } from "../lib/friends";

/** How a friend's call may open over the call screen on show. Unset while there's a call on it. */
type Leave = "push" | "replace" | undefined;

let leave: Leave;
const listeners = new Set<() => void>();

function set(next: Leave) {
  leave = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/**
 * For a call screen to say its call is over, so a friend can ring through it.
 * "push" keeps the screen underneath to come back to, which is only safe if it
 * no longer listens for news of calls.
 */
export function useCallOver(how: Leave) {
  useFocusEffect(
    useCallback(() => {
      set(how);
      return () => set(undefined);
    }, [how]),
  );
}

/** A friend's call takes over the screen, unless this one is busy with a call. */
export function useRingingScreen() {
  const calls = useRings();
  const onCall = usePathname().startsWith("/c/");
  const over = useSyncExternalStore(subscribe, () => leave);
  // Once each, or going back while it still rings would return to it.
  const shown = useRef(new Set<string>());

  useEffect(() => {
    if (onCall && !over) return;
    const call = calls.find(({ id }) => !shown.current.has(id));
    if (!call) return;
    shown.current.add(call.id);
    router[over === "replace" ? "replace" : "push"](`/c/${call.id}`);
  }, [calls, onCall, over]);
}
