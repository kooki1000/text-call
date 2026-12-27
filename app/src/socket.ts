import { useSyncExternalStore } from "react";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, Friends, LineState, Ring, ServerToClient } from "../../shared/protocol";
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

// The server sends these unasked, so they're kept from the start for whichever
// screen wants them. A guest is sent neither.
let friends: Friends | undefined;
let ringing: Ring[] = [];
const watchers = new Set<() => void>();

function keep(list: Friends | undefined, rings: Ring[]) {
  friends = list;
  ringing = rings;
  for (const changed of watchers) changed();
}

// A new connection may be signed in as someone else, or as nobody. A signed-in
// one is sent both again straight away.
socket.on("connect", () => keep(undefined, ringing));
socket.on("friends", (list) => keep(list, ringing));
socket.on("ringing", (rings) => keep(friends, rings));

/** After signing out, when nothing more will come. */
export const forgetFriends = () => keep(undefined, []);

function watch(onChange: () => void) {
  watchers.add(onChange);
  return () => void watchers.delete(onChange);
}

/** Your friends list. Unset until the server sends it. */
export const useFriends = () => useSyncExternalStore(watch, () => friends);

/** The friends' calls ringing for you. */
export const useRinging = () => useSyncExternalStore(watch, () => ringing);

/** A line typed while disconnected is skipped: the latest is sent again on reconnect. */
export function sendLine(line: LineState, tally: Tally) {
  if (socket.connected) socket.emit("line", line, tally);
}

/** A buzz is only for now, so one tapped while disconnected is dropped. */
export function sendBuzz() {
  if (socket.connected) socket.emit("buzz");
}
