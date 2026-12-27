/** What the phone keeps: your name, the key to your seat in a call, and its receipt. */
import { getRandomBytes } from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import type { Receipt } from "../../../shared/receipt";

const read = (key: string) => Storage.getItemSync(key);

function write(key: string, value: string | null) {
  if (value === null) Storage.removeItemSync(key);
  else Storage.setItemSync(key, value);
}

const seatKey = (id: string) => `ringtype.seat.${id}`;

export const loadName = () => read("ringtype.name") ?? "";
export const saveName = (name: string) => write("ringtype.name", name);
export const loadSeat = (id: string) => read(seatKey(id));
export const saveSeat = (id: string, key: string) => write(seatKey(id), key);
export const clearSeat = (id: string) => write(seatKey(id), null);

// Kept from hanging up until the server answers, so reopening the app doesn't rejoin.
const leavingKey = (id: string) => `ringtype.leaving.${id}`;

export const loadLeaving = (id: string) => read(leavingKey(id));
export const saveLeaving = (id: string, key: string) => write(leavingKey(id), key);
export const clearLeaving = (id: string) => write(leavingKey(id), null);

// A receipt only lasts as long as the app is open.
const receipts = new Map<string, Receipt>();

export const loadReceipt = (id: string) => receipts.get(id);

export function saveReceipt(id: string, receipt: Receipt | null) {
  if (receipt) receipts.set(id, receipt);
  else receipts.delete(id);
}

export const newSeatKey = () => Array.from(getRandomBytes(16), (byte) => byte.toString(16).padStart(2, "0")).join("");
