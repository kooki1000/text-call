import { createFileRoute, Outlet, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { leaveCall } from "../call/leaving";
import { useViewport } from "../lib/useViewport";
import { callId, heldBack } from "../route";
import { useRinging } from "../socket";
import { unlockSound } from "../sound";

// The screens of the app. Calls only exist in the browser, so none of this is
// drawn at build time.
export const Route = createFileRoute("/_app")({ ssr: false, component: AppLayout });

/** Back does what the screen says instead of leaving it, or cancels a ringing call on the way out. */
function useBackButton() {
  const { history } = useRouter();
  useEffect(
    () =>
      history.block({
        // Reloading or closing the page shouldn't ask first.
        enableBeforeUnload: false,
        blockerFn: ({ action, currentLocation }) => {
          if (action === "PUSH" || action === "REPLACE") return false;
          const onBack = heldBack();
          if (onBack) {
            onBack();
            return true;
          }
          const left = callId(currentLocation.pathname);
          if (left) leaveCall(left);
          return false;
        },
      }),
    [history],
  );
}

/** A friend's call takes over the screen, unless this one is busy with a call. */
function useRingingScreen() {
  const calls = useRinging();
  const onCall = useLocation({ select: ({ pathname }) => callId(pathname) !== undefined });
  const navigate = useNavigate();
  // Once each, or going back while it still rings would return to it.
  const shown = useRef(new Set<string>());

  useEffect(() => {
    if (onCall) return;
    const call = calls.find(({ id }) => !shown.current.has(id));
    if (!call) return;
    shown.current.add(call.id);
    void navigate({ to: "/c/$id", params: { id: call.id } });
  }, [calls, onCall, navigate]);
}

function AppLayout() {
  useViewport();
  useBackButton();
  useRingingScreen();
  useEffect(() => unlockSound(), []);
  return <Outlet />;
}
