import { createFileRoute, Outlet, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { leaveCall } from "../call/leaving";
import { useViewport } from "../lib/useViewport";
import { callId, heldBack } from "../route";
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

function AppLayout() {
  useViewport();
  useBackButton();
  useEffect(() => unlockSound(), []);
  return <Outlet />;
}
