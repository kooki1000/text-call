import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useRinging } from "../socket";

// Once each, or going back while it still rings would return to it.
const shown = new Set<string>();

/**
 * Goes to a friend's call as it rings, unless this screen is `busy` with a call.
 * A call still ringing when the screen is free again is shown then. `here` is
 * the call already on the screen.
 */
export function useRingingScreen(busy: boolean, here?: string) {
  const calls = useRinging();
  const navigate = useNavigate();

  useEffect(() => {
    if (here) shown.add(here);
    if (busy) return;
    const call = calls.find(({ id }) => !shown.has(id));
    if (!call) return;
    shown.add(call.id);
    void navigate({ to: "/c/$id", params: { id: call.id } });
  }, [busy, here, calls, navigate]);
}
