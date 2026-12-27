import { createFileRoute, Outlet, useLocation, useRouter } from "@tanstack/react-router";
import { lazy, Suspense, useEffect } from "react";
import { leaveCall } from "../call/leaving";
import { useRingingScreen } from "../call/useRingingScreen";
import { useViewport } from "../lib/useViewport";
import { callId, heldBack } from "../route";
import { unlockSound } from "../sound";

// Fetched only where signing in can work, so a friend on a call link doesn't download it.
const FollowAccount = lazy(() => import("../account/client").then((account) => ({ default: account.FollowAccount })));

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
  // A call screen decides for itself, once its call is over.
  useRingingScreen(useLocation({ select: ({ pathname }) => callId(pathname) !== undefined }));
  useEffect(() => unlockSound(), []);
  return (
    <>
      <Outlet />
      {window.isSecureContext && (
        <Suspense>
          <FollowAccount />
        </Suspense>
      )}
    </>
  );
}
