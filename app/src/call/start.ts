/** Starting a call, by link or to a friend, and going to its screen. */

import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { startCalling, type CallKeys } from "../../../shared/exchange";
import type { Person } from "../../../shared/protocol";
import { newSecret } from "../../../shared/seal";
import { socket } from "../socket";
import { randomBytes, saveKeys, saveSeat } from "../storage";

type Call = { id: string; key: string };

export function useStartCall() {
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  // A second tap before the answer must not start a second call.
  const busy = useRef(false);

  function begin() {
    if (busy.current) return false;
    busy.current = true;
    setStarting(true);
    return true;
  }

  /** `keys` lock the call's words. `hash` puts their secret in the address, for a call with a link. */
  function end(call?: Call | null, keys?: CallKeys, hash?: string) {
    busy.current = false;
    setStarting(false);
    if (!call) return;
    saveSeat(call.id, call.key);
    saveKeys(call.id, keys);
    void navigate({ to: "/c/$id", params: { id: call.id }, hash });
  }

  return {
    starting,
    /** A call with a link to send. */
    startLink(name: string) {
      if (!begin()) return;
      const secret = newSecret(randomBytes);
      socket.emit("create", name, (call) => end(call, { state: "ready", secret }, secret));
    },
    /** Rings a friend. Says why not if it can't. */
    async startFriend({ username, name }: Person): Promise<"offline" | "failed" | undefined> {
      // Sent later, after a reconnect, it would ring them out of the blue.
      if (!socket.connected) return "failed";
      if (!begin()) return;
      try {
        const { keys, commit } = startCalling(randomBytes, name);
        const call: Call | "offline" | null = await socket
          .timeout(8000)
          .emitWithAck("callFriend", username, "", commit);
        end(call === "offline" ? null : call, keys);
        if (call === "offline") return "offline";
        return call ? undefined : "failed";
      } catch {
        end();
        return "failed";
      }
    },
  };
}
