/** What the phone keeps: your name, the key to your seat in a call, and its receipt. */

import type { Receipt } from "../../shared/receipt";

// Storage throws when a browser blocks it. What it refuses is held here until
// the page reloads, or the caller's own link would look like someone ringing.
const unsaved = new Map<string, string | null>();

function read(key: string) {
  const held = unsaved.get(key);
  if (held !== undefined) return held;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    unsaved.delete(key);
  } catch {
    unsaved.set(key, value);
  }
}

const seatKey = (id: string) => `ringtype.seat.${id}`;

export const loadName = () => read("ringtype.name") ?? "";
export const saveName = (name: string) => write("ringtype.name", name);
export const loadSeat = (id: string) => read(seatKey(id));
export const saveSeat = (id: string, key: string) => write(seatKey(id), key);
export const clearSeat = (id: string) => write(seatKey(id), null);

// Kept from hanging up until the server answers, so a reload doesn't rejoin.
const leavingKey = (id: string) => `ringtype.leaving.${id}`;

export const loadLeaving = (id: string) => read(leavingKey(id));
export const saveLeaving = (id: string, key: string) => write(leavingKey(id), key);
export const clearLeaving = (id: string) => write(leavingKey(id), null);

// A receipt only lasts as long as its tab, so a reload doesn't lose it.
const receiptKey = (id: string) => `ringtype.receipt.${id}`;

export function loadReceipt(id: string): Receipt | undefined {
  try {
    const saved = sessionStorage.getItem(receiptKey(id));
    return saved ? (JSON.parse(saved) as Receipt) : undefined;
  } catch {
    return undefined;
  }
}

export function saveReceipt(id: string, receipt: Receipt | null) {
  try {
    if (receipt) sessionStorage.setItem(receiptKey(id), JSON.stringify(receipt));
    else sessionStorage.removeItem(receiptKey(id));
  } catch {}
}

// Not randomUUID, which a phone on plain HTTP doesn't have.
export const newSeatKey = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
