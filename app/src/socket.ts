import { io, type Socket } from "socket.io-client";
import type { ClientToServer, LineState, ServerToClient } from "../../shared/protocol";

export const socket: Socket<ServerToClient, ClientToServer> = io();

/** A line typed while disconnected is skipped: the latest is sent again on reconnect. */
export function sendLine(line: LineState) {
  if (socket.connected) socket.emit("line", line);
}
