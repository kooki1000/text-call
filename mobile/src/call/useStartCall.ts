import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { startCalling, type CallKeys } from "../../../shared/exchange";
import { isCallId, type Person } from "../../../shared/protocol";
import { newSecret } from "../../../shared/seal";
import { socket } from "../lib/socket";
import { randomBytes, saveKeys, saveSeat } from "../lib/storage";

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

  /**
   * `keys` lock the call's words. `replace` puts the call where the screen was,
   * so leaving it doesn't come back here.
   */
  const arrived = (call: NewCall, replace: boolean, keys?: CallKeys) => {
    setCalling(false);
    // The id goes into an address, as in friends.ts.
    if (!call || !isCallId(call.id)) return;
    if (!inView.current) return void socket.emit("hangUp", call.id, call.key, () => {});
    saveSeat(call.id, call.key);
    saveKeys(call.id, keys);
    router[replace ? "replace" : "push"](`/c/${call.id}`);
  };

  return {
    /** Waiting for the server. */
    calling,
    /** A call that anyone with its link can answer. */
    byLink(name: string, replace = false) {
      if (calling) return;
      setCalling(true);
      const secret = newSecret(randomBytes);
      socket.emit("create", name, (call) => arrived(call, replace, { state: "ready", secret }));
    },
    /** Rings a friend. Says why not if it can't. */
    async friend({ username, name }: Person, replace = false): Promise<"offline" | "failed" | undefined> {
      // Sent later, after a reconnect, it would ring them out of the blue.
      if (!socket.connected) return "failed";
      if (calling) return;
      setCalling(true);
      try {
        const { keys, commit } = startCalling(randomBytes, name);
        // With no name, the call shows the account's.
        const call = await socket.timeout(8000).emitWithAck("callFriend", username, "", commit);
        arrived(call === "offline" ? null : call, replace, keys);
        if (call === "offline") return "offline";
        return call ? undefined : "failed";
      } catch {
        arrived(null, replace);
        return "failed";
      }
    },
  };
}
