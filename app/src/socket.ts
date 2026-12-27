import { useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, LineState, ServerToClient } from "../../shared/protocol";
import type { Tally } from "../../shared/receipt";

// Retries stay quick, because a call only waits so long for a dropped phone.
export const socket: Socket<ServerToClient, ClientToServer> = io({ reconnectionDelayMax: 2000 });

function subscribe(onChange: () => void) {
  socket.on("connect", onChange);
  socket.on("disconnect", onChange);
  return () => {
    socket.off("connect", onChange);
    socket.off("disconnect", onChange);
  };
}

/** Whether this phone has a connection to the server right now. */
export const useConnected = () => useSyncExternalStore(subscribe, () => socket.connected);

/** A line typed while disconnected is skipped: the latest is sent again on reconnect. */
export function sendLine(line: LineState, tally: Tally) {
  if (socket.connected) socket.emit("line", line, tally);
}

/** A buzz is only for now, so one tapped while disconnected is dropped. */
export function sendBuzz() {
  if (socket.connected) socket.emit("buzz");
}
