/** Who is in each call and what state it is in. Nothing here is written to disk. */

import { cleanName, type LinkState, type Outcome, type Role, type SeatView } from "../shared/protocol";

/** How long an unanswered call rings. */
export const RING_MS = 5 * 60_000;
/** How long a live call waits for a dropped phone. */
export const HOLD_MS = 30_000;
/** A caller who was away sending the link when the friend answered gets longer. */
export const CALLER_RETURN_MS = 2 * 60_000;

/** Caps on what a server keeps, far above what one Wi-Fi network needs. */
const MAX_OPEN = 500;
const MAX_FINISHED = 5000;

interface Seat {
  key: string;
  name: string;
  here: boolean;
  hold?: unknown;
}

interface Call {
  id: string;
  caller: Seat;
  /** Set when the call is answered, which is what makes it live. */
  friend?: Seat;
  answeredAt: number;
  ringing?: unknown;
}

export interface Clock {
  now: () => number;
  set: (run: () => void, wait: number) => unknown;
  clear: (timer: unknown) => void;
}

const realClock: Clock = {
  now: () => performance.now(),
  set: (run, wait) => setTimeout(run, wait),
  clear: (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
};

// No 0, 1, i, l or o, so a link can be read out loud.
const ID_CHARS = "23456789abcdefghjkmnpqrstuvwxyz";

const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => ID_CHARS[byte % ID_CHARS.length]).join("");

/** `onChange` runs whenever what a phone should see may have changed. */
export function createCalls(onChange: (id: string) => void, clock = realClock) {
  const open = new Map<string, Call>();
  /** A finished call keeps only its link and how it ended. */
  const finished = new Map<string, Outcome>();

  function finish(call: Call, outcome: Outcome) {
    for (const timer of [call.ringing, call.caller.hold, call.friend?.hold]) clock.clear(timer);
    open.delete(call.id);
    finished.set(call.id, outcome);
    if (finished.size > MAX_FINISHED) finished.delete(finished.keys().next().value!);
    onChange(call.id);
  }

  const seatOf = (call: Call, role: Role) => (role === "caller" ? call.caller : call.friend);

  function holdSeat(call: Call, seat: Seat, wait: number) {
    clock.clear(seat.hold);
    seat.hold = clock.set(() => finish(call, "ended"), wait);
  }

  return {
    create(name: unknown) {
      const clean = cleanName(name);
      if (!clean || open.size >= MAX_OPEN) return null;
      const call: Call = {
        id: randomId(),
        caller: { key: crypto.randomUUID(), name: clean, here: true },
        answeredAt: 0,
      };
      call.ringing = clock.set(() => finish(call, "missed"), RING_MS);
      open.set(call.id, call);
      return { id: call.id, key: call.caller.key };
    },

    linkState(id: string): LinkState {
      const call = open.get(id);
      if (!call) return { kind: finished.get(id) ?? "unknown" };
      return call.friend ? { kind: "full" } : { kind: "ringing", callerName: call.caller.name };
    },

    /** Returns the friend's seat key, or null if the call isn't ringing. */
    answer(id: string, name: unknown) {
      const call = open.get(id);
      if (!call || call.friend) return null;
      clock.clear(call.ringing);
      call.friend = { key: crypto.randomUUID(), name: cleanName(name) || "Friend", here: true };
      call.answeredAt = clock.now();
      if (!call.caller.here) holdSeat(call, call.caller, CALLER_RETURN_MS);
      onChange(id);
      return call.friend.key;
    },

    decline(id: string) {
      const call = open.get(id);
      if (call && !call.friend) finish(call, "declined");
    },

    /** Returns whose seat the key opens, or null if the call is over or the key is wrong. */
    rejoin(id: string, key: unknown): Role | null {
      const call = open.get(id);
      if (!call) return null;
      const role = call.caller.key === key ? "caller" : call.friend?.key === key ? "friend" : null;
      if (!role) return null;
      const seat = seatOf(call, role)!;
      clock.clear(seat.hold);
      seat.here = true;
      onChange(id);
      return role;
    },

    /** The phone in this seat lost its connection. A ringing call keeps ringing. */
    away(id: string, role: Role) {
      const call = open.get(id);
      const seat = call && seatOf(call, role);
      if (!call || !seat) return;
      seat.here = false;
      if (call.friend) holdSeat(call, seat, HOLD_MS);
      onChange(id);
    },

    hangUp(id: string, role: Role) {
      const call = open.get(id);
      if (!call || !seatOf(call, role)) return;
      finish(call, call.friend ? "ended" : "missed");
    },

    rename(id: string, role: Role, name: unknown) {
      const call = open.get(id);
      const seat = call && seatOf(call, role);
      const clean = cleanName(name);
      if (!seat || !clean) return;
      seat.name = clean;
      onChange(id);
    },

    isLive: (id: string) => open.get(id)?.friend !== undefined,

    view(id: string, role: Role): SeatView {
      const call = open.get(id);
      if (!call) {
        return { phase: finished.get(id) ?? "ended", myName: "", theirName: "", theyAreHere: false, elapsed: 0 };
      }
      const them = seatOf(call, role === "caller" ? "friend" : "caller");
      return {
        phase: call.friend ? "live" : "ringing",
        myName: seatOf(call, role)?.name ?? "",
        theirName: them?.name ?? "",
        theyAreHere: them?.here ?? false,
        elapsed: call.friend ? Math.round(clock.now() - call.answeredAt) : 0,
      };
    },
  };
}
