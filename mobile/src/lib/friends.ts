/** The friends list and the friends' calls ringing for you, as the server last sent them. */
import { useSyncExternalStore } from "react";
import { isCallId, type AddResult, type Friends, type Ring } from "../../../shared/protocol";
import { socket } from "./socket";

let friends: Friends | null = null;
let rings: Ring[] = [];
const listeners = new Set<() => void>();

function tell() {
  for (const listener of listeners) listener();
}

// Listening from the start: the server sends both as soon as a connection opens.
socket.on("friends", (list) => {
  friends = list;
  tell();
});

socket.on("ringing", (calls) => {
  // An id goes into the call screen's address, where what follows a # passes for a link's secret.
  rings = calls.filter(({ id }) => isCallId(id));
  tell();
});

/** For signing out, so the next account doesn't see this one's friends. */
export function forgetFriends() {
  friends = null;
  rings = [];
  tell();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Null until the server has sent the list. */
export const useFriends = () => useSyncExternalStore(subscribe, () => friends);

export const useRings = () => useSyncExternalStore(subscribe, () => rings);

export const addFriend = (username: string) =>
  new Promise<AddResult>((resolve) => socket.emit("addFriend", username, resolve));

export const acceptFriend = (username: string) => socket.emit("acceptFriend", username);

/** Ends a friendship, declines their request or takes back yours. */
export const removeFriend = (username: string) => socket.emit("removeFriend", username);
