import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useRinging } from "../socket";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Set on a friend's call that covered a receipt, which is one Back from it. */
    overReceipt?: boolean;
  }
}

// Once each, or going back while it still rings would return to it.
const shown = new Set<string>();

/**
 * Goes to a friend's call as it rings, unless this screen is `busy` with a call.
 * A call still ringing when the screen is free again is shown then. `here` is
 * the call already on the screen, and `onReceipt` says it's showing its receipt.
 */
export function useRingingScreen(busy: boolean, here?: string, onReceipt = false) {
  const calls = useRinging();
  const navigate = useNavigate();
  const { history } = useRouter();

  useEffect(() => {
    if (here) shown.add(here);
    if (busy) return;
    const call = calls.find(({ id }) => !shown.has(id));
    if (!call) return;
    shown.add(call.id);
    // Another call after a missed one takes its place, so Back still finds the receipt.
    const covered = history.location.state.overReceipt === true;
    void navigate({
      to: "/c/$id",
      params: { id: call.id },
      replace: covered && !onReceipt,
      state: { overReceipt: covered || onReceipt },
    });
  }, [busy, here, onReceipt, calls, navigate, history]);
}
