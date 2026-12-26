import { useCallback, useEffect, useState } from "react";
import { socket } from "./socket";

/** The call a path points to, if it's a call link. */
export const callId = (path: string) => /^\/c\/([a-z0-9]{1,32})\/?$/.exec(path)?.[1];

export function useRoute() {
  const [path, setPath] = useState(() => location.pathname);

  useEffect(() => {
    // Leaving a call with the browser's Back button hangs up.
    const onPop = () => {
      socket.emit("hangUp", () => {});
      setPath(location.pathname);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    history.pushState(null, "", to);
    setPath(to);
  }, []);

  return [path, navigate] as const;
}
