import { router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { useRings } from "../lib/friends";

/** A friend's call takes over the screen, unless this one is busy with a call. */
export function useRingingScreen() {
  const calls = useRings();
  const onCall = usePathname().startsWith("/c/");
  // Once each, or going back while it still rings would return to it.
  const shown = useRef(new Set<string>());

  useEffect(() => {
    if (onCall) return;
    const call = calls.find(({ id }) => !shown.current.has(id));
    if (!call) return;
    shown.current.add(call.id);
    router.push(`/c/${call.id}`);
  }, [calls, onCall]);
}
