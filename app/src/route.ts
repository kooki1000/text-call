import { useCallback, useEffect, useRef, useState } from "react";
import { leaveCall } from "./call/leaving";

/** The call a path points to, if it's a call link. */
export const callId = (path: string) => /^\/c\/([a-z0-9]{1,32})\/?$/.exec(path)?.[1];

// Set while Back should do something here instead of leaving the page.
let held: (() => void) | undefined;

/** Makes Back run `onBack` and stay on this page. Returns a way to stop. */
export function holdBack(onBack: () => void) {
  held = onBack;
  return () => {
    held = undefined;
  };
}

export function useRoute() {
  const [path, setPath] = useState(() => location.pathname);
  const shown = useRef(path);

  useEffect(() => {
    const onPop = () => {
      if (held) {
        // Back has already changed the address, so this puts it back.
        history.pushState(null, "", shown.current);
        return held();
      }
      // Leaving a ringing call with Back cancels it.
      const left = callId(shown.current);
      if (left) leaveCall(left);
      shown.current = location.pathname;
      setPath(location.pathname);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    history.pushState(null, "", to);
    shown.current = to;
    setPath(to);
  }, []);

  return [path, navigate] as const;
}
