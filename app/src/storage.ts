/** What the phone keeps: your name, and the key to your seat in a call. */

// Storage throws in some private browsing modes, and a call works without it.
function read(key: string) {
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
  } catch {}
}

const seatKey = (id: string) => `ringtype.seat.${id}`;

export const loadName = () => read("ringtype.name") ?? "";
export const saveName = (name: string) => write("ringtype.name", name);
export const loadSeat = (id: string) => read(seatKey(id));
export const saveSeat = (id: string, key: string) => write(seatKey(id), key);
export const clearSeat = (id: string) => write(seatKey(id), null);
