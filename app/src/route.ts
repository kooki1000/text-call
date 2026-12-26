import { useCallback, useEffect, useRef, useState } from "react";
import { socket } from "./socket";
import { loadSeat } from "./storage";

/** The call a path points to, if it's a call link. */
export const callId = (path: string) => /^\/c\/([a-z0-9]{1,32})\/?$/.exec(path)?.[1];

export function useRoute() {
  const [path, setPath] = useState(() => location.pathname);
  const shown = useRef(path);

  useEffect(() => {
    // Leaving a call with the browser's Back button hangs up.
    const onPop = () => {
      const left = callId(shown.current);
      const key = left && loadSeat(left);
      // Back doesn't wait for a receipt.
      if (left && key) socket.emit("hangUp", left, key, () => {});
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
