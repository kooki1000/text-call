/** Starting a call, by link or to a friend, and going to its screen. */

import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { socket } from "../socket";
import { saveSeat } from "../storage";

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

  function end(call?: Call | null) {
    busy.current = false;
    setStarting(false);
    if (!call) return;
    saveSeat(call.id, call.key);
    void navigate({ to: "/c/$id", params: { id: call.id } });
  }

  return {
    starting,
    /** A call with a link to send. */
    startLink(name: string) {
      if (begin()) socket.emit("create", name, end);
    },
    /** Rings a friend. Says why not if it can't. */
    async startFriend(username: string): Promise<"offline" | "failed" | undefined> {
      // Sent later, after a reconnect, it would ring them out of the blue.
      if (!socket.connected) return "failed";
      if (!begin()) return;
      try {
        const call: Call | "offline" | null = await socket.timeout(8000).emitWithAck("callFriend", username, "");
        end(call === "offline" ? null : call);
        if (call === "offline") return "offline";
        return call ? undefined : "failed";
      } catch {
        end();
        return "failed";
      }
    },
  };
}
