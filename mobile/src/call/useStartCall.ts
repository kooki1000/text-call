import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { socket } from "../lib/socket";
import { saveSeat } from "../lib/storage";

type NewCall = { id: string; key: string } | null;

/**
 * Starts calls from a screen. The server's answer can be late, so a call that
 * arrives once the screen has been left is hung up, not opened over another.
 */
export function useStartCall() {
  const [calling, setCalling] = useState(false);
  const inView = useRef(true);

  useFocusEffect(
    useCallback(() => {
      inView.current = true;
      return () => void (inView.current = false);
    }, []),
  );

  /** `replace` puts the call where the screen was, so leaving it doesn't come back here. */
  const arrived = (call: NewCall, replace: boolean) => {
    setCalling(false);
    if (!call) return;
    if (!inView.current) return void socket.emit("hangUp", call.id, call.key, () => {});
    saveSeat(call.id, call.key);
    router[replace ? "replace" : "push"](`/c/${call.id}`);
  };

  return {
    /** Waiting for the server. */
    calling,
    /** A call that anyone with its link can answer. */
    byLink(name: string, replace = false) {
      if (calling) return;
      setCalling(true);
      socket.emit("create", name, (call) => arrived(call, replace));
    },
  };
}
