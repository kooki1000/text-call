/** Who is in each call and what state it is in. Nothing here is written to disk. */

import { cleanName, emptyLine, isSeatKey } from "../shared/protocol";
import type { LineState, Lines, LinkState, Outcome, Role, SeatView } from "../shared/protocol";
import { TYPING_MS, emptyTally, type Receipt, type Tally } from "../shared/receipt";

/** How long an unanswered call rings. */
export const RING_MS = 5 * 60_000;
/** How long a live call waits for a dropped phone. */
export const HOLD_MS = 30_000;
/** A caller who was away sending the link when the friend answered gets longer. */
export const CALLER_RETURN_MS = 2 * 60_000;
/** How long a phone that missed the end of a call can still fetch its receipt. */
export const RECEIPT_MS = 10 * 60_000;

/** Caps on what a server keeps, far above what one Wi-Fi network needs. */
const MAX_OPEN = 500;
const MAX_FINISHED = 5000;

interface Seat {
  key: string;
  name: string;
  here: boolean;
  /** Kept only while the call is, so a phone that comes back can show it again. */
  line: LineState;
  tally: Tally;
  typedAt: number;
  /** When this phone dropped, if it's gone. */
  awayAt: number;
  hold?: unknown;
}

interface Call {
  id: string;
  caller: Seat;
  /** Set when the call is answered, which is what makes it live. */
  friend?: Seat;
  answeredAt: number;
  answeredOn: number;
  ringing?: unknown;
  /** Set once both phones have been here together, so there is a call to report. */
  met: boolean;
  /** When the current pause began, or null while a phone is away. */
  quietSince: number | null;
  longestPause: number;
  together: number;
  togetherUntil: number;
}

/** A finished call keeps only its link and how it ended, apart from a short-lived receipt. */
interface Finished {
  outcome: Outcome;
  receipt?: Receipt;
  keys?: Record<Role, string>;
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

const randomKey = () => crypto.randomUUID().replaceAll("-", "");

const randomId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => ID_CHARS[byte % ID_CHARS.length]).join("");

const newSeat = (name: string, key: string): Seat => ({
  key,
  name,
  here: true,
  line: emptyLine,
  tally: emptyTally,
  typedAt: -Infinity,
  awayAt: 0,
});

/** `onChange` runs whenever what a phone should see may have changed. */
export function createCalls(onChange: (id: string) => void, clock = realClock) {
  const open = new Map<string, Call>();
  const finished = new Map<string, Finished>();

  /** Counts the silence up to now, if both phones are here to hear it. */
  function breakQuiet(call: Call, at: number) {
    if (call.quietSince === null) return;
    call.longestPause = Math.max(call.longestPause, at - call.quietSince);
    call.quietSince = at;
  }

  function receiptOf(call: Call, friend: Seat, endedAt: number): Receipt {
    breakQuiet(call, endedAt);
    const person = ({ name, tally }: Seat) => ({ name, ...tally });
    return {
      answeredOn: call.answeredOn,
      length: Math.round(endedAt - call.answeredAt),
      longestPause: Math.round(call.longestPause),
      together: call.together,
      people: [person(call.caller), person(friend)],
    };
  }

  function finish(call: Call, outcome: Outcome, endedAt = clock.now()) {
    for (const timer of [call.ringing, call.caller.hold, call.friend?.hold]) clock.clear(timer);
    open.delete(call.id);
    const record: Finished = { outcome };
    if (call.friend && call.met) {
      record.receipt = receiptOf(call, call.friend, endedAt);
      record.keys = { caller: call.caller.key, friend: call.friend.key };
      // The names and numbers go once both phones have had time to fetch them.
      clock.set(() => finished.has(call.id) && finished.set(call.id, { outcome }), RECEIPT_MS);
    }
    finished.set(call.id, record);
    if (finished.size > MAX_FINISHED) finished.delete(finished.keys().next().value!);
    onChange(call.id);
  }

  const seatOf = (call: Call, role: Role) => (role === "caller" ? call.caller : call.friend);

  function holdSeat(call: Call, seat: Seat, wait: number) {
    clock.clear(seat.hold);
    // The call ended, in effect, when the phone that never came back dropped.
    seat.hold = clock.set(() => finish(call, "ended", seat.awayAt), wait);
  }

  /** Whose seat in an open call the key opens. */
  function roleOf(id: string, key: unknown): Role | null {
    const call = open.get(id);
    if (!call || typeof key !== "string") return null;
    return call.caller.key === key ? "caller" : call.friend?.key === key ? "friend" : null;
  }

  return {
    roleOf,

    create(name: unknown) {
      const clean = cleanName(name);
      if (!clean || open.size >= MAX_OPEN) return null;
      const call: Call = {
        id: randomId(),
        caller: newSeat(clean, randomKey()),
        answeredAt: 0,
        answeredOn: 0,
        met: false,
        quietSince: null,
        longestPause: 0,
        together: 0,
        togetherUntil: 0,
      };
      call.ringing = clock.set(() => finish(call, "missed"), RING_MS);
      open.set(call.id, call);
      return { id: call.id, key: call.caller.key };
    },

    linkState(id: string): LinkState {
      const call = open.get(id);
      if (!call) return { kind: finished.get(id)?.outcome ?? "unknown" };
      return call.friend ? { kind: "full" } : { kind: "ringing", callerName: call.caller.name };
    },

    /** Seats a friend who holds `key`. False if the call isn't ringing. */
    answer(id: string, name: unknown, key: unknown) {
      const call = open.get(id);
      if (!call || call.friend || !isSeatKey(key)) return false;
      clock.clear(call.ringing);
      call.friend = newSeat(cleanName(name) || "Friend", key);
      call.answeredAt = clock.now();
      call.answeredOn = Date.now();
      if (call.caller.here) {
        call.met = true;
        call.quietSince = call.answeredAt;
      } else {
        call.caller.awayAt = call.answeredAt;
        holdSeat(call, call.caller, CALLER_RETURN_MS);
      }
      onChange(id);
      return true;
    },

    decline(id: string) {
      const call = open.get(id);
      if (call && !call.friend) finish(call, "declined");
    },

    /** Returns whose seat the key opens, or null if the call is over or the key is wrong. */
    rejoin(id: string, key: unknown): Role | null {
      const call = open.get(id);
      const role = roleOf(id, key);
      if (!call || !role) return null;
      const seat = seatOf(call, role)!;
      clock.clear(seat.hold);
      seat.here = true;
      if (call.friend?.here && call.caller.here) {
        call.met = true;
        call.quietSince ??= clock.now();
      }
      onChange(id);
      return role;
    },

    /** The receipt of a call that just ended, for a phone that held a seat in it. */
    receipt(id: string, key: unknown) {
      const record = finished.get(id);
      const seated = record?.keys && (record.keys.caller === key || record.keys.friend === key);
      return seated ? record.receipt : undefined;
    },

    /** The phone in this seat lost its connection. A ringing call keeps ringing. */
    away(id: string, role: Role) {
      const call = open.get(id);
      const seat = call && seatOf(call, role);
      if (!call || !seat) return;
      seat.here = false;
      if (call.friend) {
        seat.awayAt = clock.now();
        // Time spent reconnecting isn't a pause.
        breakQuiet(call, seat.awayAt);
        call.quietSince = null;
        holdSeat(call, seat, HOLD_MS);
      }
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

    /** Keeps a line from a live call. False if there is no such call to pass it on in. */
    line(id: string, role: Role, line: LineState, tally: Tally) {
      const call = open.get(id);
      const seat = call?.friend && seatOf(call, role);
      if (!call || !seat) return false;
      const before = seat.line;
      seat.line = line;
      // Totals only go up, so a reloaded page can't wind them back.
      seat.tally = {
        typed: Math.max(seat.tally.typed, tally.typed),
        takenBack: Math.max(seat.tally.takenBack, tally.takenBack),
      };
      // A line sent again after a reconnect isn't typing.
      if (before.n === line.n && before.current === line.current) return true;

      const now = clock.now();
      breakQuiet(call, now);
      const them = seatOf(call, role === "caller" ? "friend" : "caller")!;
      // At once means they typed in the middle of your typing. A quick reply doesn't.
      if (seat.typedAt < them.typedAt && now - seat.typedAt < TYPING_MS) {
        if (now >= call.togetherUntil) call.together++;
        call.togetherUntil = now + TYPING_MS;
      }
      seat.typedAt = now;
      return true;
    },

    lines(id: string, role: Role): Lines {
      const call = open.get(id);
      const seat = (whose: Role) => call && seatOf(call, whose);
      return {
        mine: seat(role)?.line ?? emptyLine,
        theirs: seat(role === "caller" ? "friend" : "caller")?.line ?? emptyLine,
        tally: seat(role)?.tally ?? emptyTally,
      };
    },

    view(id: string, role: Role): SeatView {
      const call = open.get(id);
      if (!call) {
        const record = finished.get(id);
        const phase = record?.outcome ?? "ended";
        return { phase, myName: "", theirName: "", theyAreHere: false, elapsed: 0, receipt: record?.receipt };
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
