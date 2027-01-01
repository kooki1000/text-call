/**
 * Hang-ups the server hasn't answered yet. A connection can be dead before
 * anyone notices, so each one is sent again after every reconnect until the
 * answer comes back with the receipt.
 */

import type { Receipt } from "../../../shared/receipt";
import { socket } from "../lib/socket";
import { clearLeaving, clearSeat, loadLeaving, loadSeat, saveKeys, saveLeaving, saveReceipt } from "../lib/storage";
import { readReceipt } from "./lock";

type Listener = (receipt: Receipt | null) => void;

const unanswered = new Set<string>();
const listeners = new Map<string, Listener>();

function send(id: string) {
  const key = loadLeaving(id);
  if (!key) return void unanswered.delete(id);
  socket.emit("hangUp", id, key, (sealed) => {
    // An earlier try may have been answered already.
    if (!unanswered.delete(id)) return;
    const receipt = sealed && readReceipt(id, sealed);
    clearLeaving(id);
    clearSeat(id);
    saveKeys(id, undefined);
    if (receipt) saveReceipt(id, receipt);
    listeners.get(id)?.(receipt);
  });
}

// Registered when the app loads, so it runs before any screen asks for its seat back.
socket.on("connect", () => unanswered.forEach(send));

/** Hangs up, now or once there's a connection. False if this phone has no seat. */
export function leaveCall(id: string) {
  const key = loadLeaving(id) ?? loadSeat(id);
  if (!key) return false;
  saveLeaving(id, key);
  unanswered.add(id);
  if (socket.connected) send(id);
  return true;
}

/** Hears the answer to a hang-up. Returns a way to stop listening. */
export function onLeft(id: string, listener: Listener) {
  listeners.set(id, listener);
  return () => void listeners.delete(id);
}
