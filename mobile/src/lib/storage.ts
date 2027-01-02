/** What the phone keeps: your name, the keys to your seat and words in a call, and its receipt. */
import { getRandomValues } from "expo-crypto";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import type { CallKeys } from "../../../shared/exchange";
import type { Receipt } from "../../../shared/receipt";
import type { Account } from "./account";

const read = (key: string) => Storage.getItemSync(key);

function write(key: string, value: string | null) {
  if (value === null) Storage.removeItemSync(key);
  else Storage.setItemSync(key, value);
}

const seatKey = (id: string) => `ringtype.seat.${id}`;

/** Who was signed in when the app last heard from the server, so it opens without waiting. */
export function loadAccount(): Account | null {
  const saved = read("ringtype.account");
  return saved ? (JSON.parse(saved) as Account) : null;
}

export const saveAccount = (account: Account | null) =>
  write("ringtype.account", account ? JSON.stringify(account) : null);

export const loadName = () => read("ringtype.name") ?? "";

const nameListeners = new Set<() => void>();

export function saveName(name: string) {
  write("ringtype.name", name);
  for (const listener of nameListeners) listener();
}

function onName(listener: () => void) {
  nameListeners.add(listener);
  return () => void nameListeners.delete(listener);
}

/** The saved name, for a screen that stays open while it can change. */
export const useSavedName = () => useSyncExternalStore(onName, loadName);

export const loadSeat = (id: string) => read(seatKey(id));
export const saveSeat = (id: string, key: string) => write(seatKey(id), key);

// What you're called in one call. It is locked with your words, so this phone keeps
// it rather than take the server's word for it.
const callNameKey = (id: string) => `ringtype.callName.${id}`;

export const loadCallName = (id: string) => read(callNameKey(id));
export const saveCallName = (id: string, name: string) => write(callNameKey(id), name);

export function clearSeat(id: string) {
  write(seatKey(id), null);
  write(callNameKey(id), null);
}

// What locks the words of a call, kept until it is over.
const keysKey = (id: string) => `ringtype.keys.${id}`;

export function loadKeys(id: string): CallKeys | undefined {
  const saved = read(keysKey(id));
  return saved ? (JSON.parse(saved) as CallKeys) : undefined;
}

export const saveKeys = (id: string, keys: CallKeys | undefined) =>
  write(keysKey(id), keys ? JSON.stringify(keys) : null);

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

// Not getRandomBytes, which in a development build can fall back to Math.random.
export const randomBytes = (count: number) => getRandomValues(new Uint8Array(count));

export const newSeatKey = () => Array.from(randomBytes(16), (byte) => byte.toString(16).padStart(2, "0")).join("");
