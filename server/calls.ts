/** Who is in each call and what state it is in. Nothing here is written to disk. */

import { MAX_PEOPLE, cleanName, isPublicKey, isSeatKey } from "../shared/protocol";
import type {
  Exchange,
  Lines,
  LinkState,
  Outcome,
  Person,
  Reveal,
  Ring,
  SealedLine,
  SealedReceipt,
  SeatNumber,
  SeatView,
  Someone,
} from "../shared/protocol";
import { TYPING_MS } from "../shared/receipt";

/** How long an unanswered call rings. */
export const RING_MS = 5 * 60_000;
/** A call to a friend rings their open app, so it gives up sooner. */
export const FRIEND_RING_MS = 45_000;
/** How long a live call waits for a dropped phone. */
export const HOLD_MS = 30_000;
/** A caller who was away sending the link when the friend answered gets longer. */
export const CALLER_RETURN_MS = 2 * 60_000;
/** How long after a call ends a phone that had a seat in it can still fetch its receipt. */
export const RECEIPT_MS = 10 * 60_000;

/** Caps on what a server keeps, far above what one Wi-Fi network needs. */
const MAX_OPEN = 500;
const MAX_FINISHED = 5000;
/** Seats one call hands out, counting people who left, so its receipt can't grow without end. */
export const MAX_SEATS = 12;

interface Seat {
  number: SeatNumber;
  key: string;
  name: string;
  /** From the server's own check of who is signed in, never from what a phone sends. */
  username?: string;
  here: boolean;
  /** Set once this person has left for good. Their letters still count. */
  left: boolean;
  /**
   * The last line, locked. Kept while the call is, so a phone that comes back can
   * show it again. Only its letter totals go on to the receipt.
   */
  line?: SealedLine;
  typedAt: number;
  /** What this person gets if they leave while the call goes on. */
  receipt?: SealedReceipt;
  hold?: unknown;
}

interface Call {
  id: string;
  /** Everyone who has been in the call, in the order they joined. The caller is first. */
  seats: Seat[];
  live: boolean;
  declinedBy?: string;
  /** Set on a call to a friend. Their account is rung until the call is answered. */
  ring?: { from: string; to: Person; commit: string };
  /** What the friend's phone and the caller's send each other to agree on a secret. */
  exchange: Exchange & { friendSeat?: SeatNumber };
  answeredAt: number;
  answeredOn: number;
  ringing?: unknown;
  /** Set once two phones have been here together, so there is a call to report. */
  met: boolean;
  /** When fewer than two phones were left here, or null while there are two. */
  aloneSince: number | null;
  /** When the current pause began, or null while there aren't two phones here. */
  quietSince: number | null;
  longestPause: number;
  together: number;
  togetherUntil: number;
}

/** A finished call keeps only its link and how it ended, apart from short-lived receipts. */
interface Finished {
  outcome: Outcome;
  receipt?: SealedReceipt;
  /** By seat key. Someone who left early has their own. */
  receipts?: Map<string, SealedReceipt>;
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

const newSeat = (number: SeatNumber, name: string, key: string, username?: string): Seat => ({
  number,
  key,
  name,
  username,
  here: true,
  left: false,
  typedAt: -Infinity,
});

const present = (call: Call) => call.seats.filter((seat) => !seat.left);
/** How many more people a call can take. */
const roomIn = (call: Call) => Math.min(MAX_PEOPLE - present(call).length, MAX_SEATS - call.seats.length);
const someone = ({ number, name, here }: Seat): Someone => ({ seat: number, name, here });
/** Only the people in a call are told who is signed in, not everyone who has its link. */
const inCall = (seat: Seat): Someone => ({ ...someone(seat), ...(seat.username && { username: seat.username }) });

/**
 * `onChange` runs whenever what a phone should see may have changed, and
 * `onRing` whenever the calls ringing an account have.
 */
export function createCalls(
  onChange: (id: string) => void,
  clock = realClock,
  onRing: (username: string) => void = () => {},
) {
  const open = new Map<string, Call>();
  const finished = new Map<string, Finished>();

  const seatIn = (call: Call | undefined, number: SeatNumber) =>
    call?.seats.find((seat) => seat.number === number && !seat.left);

  /** Counts the silence up to now, if there are two phones here to hear it. */
  function breakQuiet(call: Call, at: number) {
    if (call.quietSince === null) return;
    call.longestPause = Math.max(call.longestPause, at - call.quietSince);
    call.quietSince = at;
  }

  /** Runs after someone comes or goes. Time with only one phone here isn't a pause. */
  function checkCompany(call: Call, at: number) {
    if (present(call).filter((seat) => seat.here).length >= 2) {
      call.met = true;
      call.aloneSince = null;
      call.quietSince ??= at;
    } else {
      call.aloneSince ??= at;
      breakQuiet(call, at);
      call.quietSince = null;
    }
  }

  function receiptOf(call: Call, endedAt: number): SealedReceipt | undefined {
    if (!call.met) return;
    // Only read, since the others may still be in the middle of this pause.
    const pause = call.quietSince === null ? 0 : endedAt - call.quietSince;
    return {
      answeredOn: call.answeredOn,
      length: Math.round(endedAt - call.answeredAt),
      longestPause: Math.round(Math.max(call.longestPause, pause)),
      together: call.together,
      people: call.seats
        // Someone who came and went without a line has no letters to count.
        .filter((seat) => !seat.left || seat.line)
        // Never the words, which someone who joined later must not get hold of.
        .map(({ number, name, left, line }) => ({
          seat: number,
          name,
          left,
          totals: line && { seq: line.seq, box: line.totals },
        })),
    };
  }

  function finish(call: Call, outcome: Outcome, endedAt = clock.now()) {
    for (const timer of [call.ringing, ...call.seats.map((seat) => seat.hold)]) clock.clear(timer);
    open.delete(call.id);
    const record: Finished = { outcome };
    const receipt = receiptOf(call, endedAt);
    if (receipt) {
      record.receipt = receipt;
      record.receipts = new Map(call.seats.map((seat) => [seat.key, (seat.left && seat.receipt) || receipt]));
      // The names and numbers go once every phone has had time to fetch them.
      clock.set(() => finished.has(call.id) && finished.set(call.id, { outcome }), RECEIPT_MS);
    }
    finished.set(call.id, record);
    if (finished.size > MAX_FINISHED) finished.delete(finished.keys().next().value!);
    onChange(call.id);
    if (call.ring && !call.live) onRing(call.ring.to.username);
  }

  /** Someone goes for good. The call goes on while there are two people left. */
  function leave(call: Call, seat: Seat, endedAt?: number) {
    if (present(call).length <= 2) return finish(call, "ended", endedAt);
    // A phone that never came back already has its receipt, from when it dropped.
    if (seat.here) seat.receipt = receiptOf(call, clock.now());
    clock.clear(seat.hold);
    seat.here = false;
    seat.left = true;
    checkCompany(call, clock.now());
    onChange(call.id);
  }

  function holdSeat(call: Call, seat: Seat, wait: number) {
    clock.clear(seat.hold);
    // If that ends the call, it ended, in effect, when only one phone was left.
    seat.hold = clock.set(() => leave(call, seat, call.aloneSince ?? undefined), wait);
  }

  /** Whose seat in an open call the key opens. */
  function seatOf(id: string, key: unknown): SeatNumber | null {
    const seat = open.get(id)?.seats.find((each) => each.key === key && !each.left);
    return seat ? seat.number : null;
  }

  /** Gives up on calls still ringing a friend that `which` picks. */
  function stopRinging(which: (ring: NonNullable<Call["ring"]>) => boolean) {
    for (const call of open.values()) if (!call.live && call.ring && which(call.ring)) finish(call, "missed");
  }

  return {
    seatOf,

    /**
     * `friend` makes it a call to that friend, from the account `username`, with
     * the fingerprint of the caller's public key.
     */
    create(name: unknown, username?: string, friend?: { to: Person; commit: unknown }) {
      const clean = cleanName(name);
      if (!clean || (friend && !isPublicKey(friend.commit))) return null;
      // One friend at a time, like a phone, so nobody can be rung by a pile of calls.
      if (friend) stopRinging((ring) => ring.from === username);
      if (open.size >= MAX_OPEN) return null;
      const key = randomKey();
      const call: Call = {
        id: randomId(),
        seats: [newSeat(0, clean, key, username)],
        live: false,
        answeredAt: 0,
        answeredOn: 0,
        met: false,
        aloneSince: null,
        quietSince: null,
        longestPause: 0,
        together: 0,
        togetherUntil: 0,
        ring: friend && username ? { from: username, to: friend.to, commit: friend.commit as string } : undefined,
        exchange: {},
      };
      call.ringing = clock.set(() => finish(call, "missed"), call.ring ? FRIEND_RING_MS : RING_MS);
      open.set(call.id, call);
      if (call.ring) onRing(call.ring.to.username);
      return { id: call.id, key };
    },

    /** The friends' calls ringing this account. */
    ringsFor: (username: string): Ring[] =>
      [...open.values()].flatMap((call) =>
        !call.live && call.ring?.to.username === username
          ? [{ id: call.id, from: { username: call.ring.from, name: call.seats[0]!.name }, commit: call.ring.commit }]
          : [],
      ),

    /** For two people who stop being friends while one is ringing the other. */
    stopRingingBetween(a: string, b: string) {
      stopRinging(({ from, to }) => (from === a && to.username === b) || (from === b && to.username === a));
    },

    linkState(id: string): LinkState {
      const call = open.get(id);
      if (!call) return { kind: finished.get(id)?.outcome ?? "unknown" };
      if (roomIn(call) <= 0) return { kind: "full" };
      return { kind: call.live ? "live" : "ringing", people: present(call).map(someone) };
    },

    /**
     * Seats a friend who holds `key`, in a call that is ringing or live. Null if
     * there's no room. The friend being rung sends their public key.
     */
    answer(id: string, name: unknown, key: unknown, username?: string, publicKey?: unknown): SeatNumber | null {
      const call = open.get(id);
      if (!call || !isSeatKey(key)) return null;
      // The same phone asking twice keeps the seat it has.
      if (call.seats.some((seat) => seat.key === key)) return seatOf(id, key);
      if (roomIn(call) <= 0) return null;
      const rung = call.ring !== undefined && username === call.ring.to.username && isPublicKey(publicKey);
      // The secret goes to one phone. Another of the friend's answering the same ring is too late.
      if (rung && seatIn(call, call.exchange.friendSeat ?? -1)) return null;
      const seat = newSeat(call.seats.length, cleanName(name) || "Friend", key, username);
      call.seats.push(seat);
      if (rung && !call.exchange.friendKey) {
        call.exchange = { friendKey: publicKey as string, friendSeat: seat.number };
      }
      const now = clock.now();
      if (!call.live) {
        clock.clear(call.ringing);
        call.live = true;
        call.declinedBy = undefined;
        call.answeredAt = now;
        call.answeredOn = Date.now();
        const caller = call.seats[0]!;
        if (!caller.here) holdSeat(call, caller, CALLER_RETURN_MS);
        if (call.ring) onRing(call.ring.to.username);
      }
      checkCompany(call, now);
      onChange(id);
      return seat.number;
    },

    /** The caller's half of the exchange with the friend's phone. It is sent once. */
    reveal(id: string, number: SeatNumber, { callerKey, secret }: Reveal) {
      const call = open.get(id);
      if (number !== 0 || !call?.exchange.friendKey || call.exchange.reveal) return;
      call.exchange.reveal = { callerKey, secret };
      onChange(id);
    },

    /**
     * Someone turned the call down. It keeps ringing, since others may have the
     * link, unless it was the friend being called: then it's over, unanswered.
     */
    decline(id: string, name: unknown, username?: string) {
      const call = open.get(id);
      if (!call || call.live) return;
      if (username && call.ring?.to.username === username) return finish(call, "missed");
      call.declinedBy = cleanName(name) || "Your friend";
      onChange(id);
    },

    /** Returns whose seat the key opens, or null if that seat or the call is gone. */
    rejoin(id: string, key: unknown, username?: string): SeatNumber | null {
      const call = open.get(id);
      const number = seatOf(id, key);
      if (!call || number === null) return null;
      const seat = seatIn(call, number)!;
      clock.clear(seat.hold);
      seat.here = true;
      // They may have signed in or out since.
      seat.username = username;
      if (call.live) checkCompany(call, clock.now());
      onChange(id);
      return number;
    },

    /** The receipt for a phone that has left, or whose call has ended. */
    receipt(id: string, key: unknown) {
      if (typeof key !== "string") return;
      const left = open.get(id)?.seats.find((seat) => seat.key === key && seat.left);
      return left ? left.receipt : finished.get(id)?.receipts?.get(key);
    },

    /** The phone in this seat lost its connection. A ringing call keeps ringing. */
    away(id: string, number: SeatNumber) {
      const call = open.get(id);
      const seat = seatIn(call, number);
      if (!call || !seat) return;
      if (call.live) {
        const now = clock.now();
        seat.receipt = receiptOf(call, now);
        seat.here = false;
        checkCompany(call, now);
        holdSeat(call, seat, HOLD_MS);
      }
      seat.here = false;
      onChange(id);
    },

    hangUp(id: string, number: SeatNumber) {
      const call = open.get(id);
      const seat = seatIn(call, number);
      if (!call || !seat) return;
      if (call.live) leave(call, seat);
      else finish(call, "missed");
    },

    rename(id: string, number: SeatNumber, name: unknown) {
      const seat = seatIn(open.get(id), number);
      const clean = cleanName(name);
      if (!seat || !clean) return;
      seat.name = clean;
      onChange(id);
    },

    /** Keeps a line from a live call. False if there is no such call to pass it on in. */
    line(id: string, number: SeatNumber, line: SealedLine) {
      const call = open.get(id);
      const seat = seatIn(call, number);
      if (!call?.live || !seat) return false;
      const before = seat.line;
      seat.line = line;
      // A line sent again after a reconnect isn't typing.
      if (before?.seq === line.seq) return true;

      const now = clock.now();
      breakQuiet(call, now);
      // At once means someone typed in the middle of your typing. A quick reply doesn't.
      const interrupted = present(call).some((other) => other !== seat && seat.typedAt < other.typedAt);
      if (interrupted && now - seat.typedAt < TYPING_MS) {
        if (now >= call.togetherUntil) call.together++;
        call.togetherUntil = now + TYPING_MS;
      }
      seat.typedAt = now;
      return true;
    },

    lines(id: string, number: SeatNumber): Lines {
      const call = open.get(id);
      const mine = seatIn(call, number);
      const others = call ? present(call).filter((seat) => seat !== mine) : [];
      return {
        mine: mine?.line,
        others: others.map((seat) => ({ seat: seat.number, line: seat.line })),
      };
    },

    view(id: string, number: SeatNumber): SeatView {
      const call = open.get(id);
      if (!call) {
        const record = finished.get(id);
        return {
          phase: record?.outcome ?? "ended",
          seat: number,
          myName: "",
          others: [],
          room: 0,
          elapsed: 0,
          receipt: record?.receipt,
        };
      }
      const mine = seatIn(call, number);
      const { friendKey, reveal, friendSeat } = call.exchange;
      return {
        phase: call.live ? "live" : "ringing",
        seat: number,
        // Only the two phones agreeing on a secret have any use for these.
        ...(friendKey && (number === 0 || number === friendSeat) && { exchange: { friendKey, reveal } }),
        myName: mine?.name ?? "",
        others: present(call)
          .filter((seat) => seat !== mine)
          .map(inCall),
        room: roomIn(call),
        declinedBy: call.declinedBy,
        ...(!call.live && call.ring && { calling: call.ring.to }),
        elapsed: call.live ? Math.round(clock.now() - call.answeredAt) : 0,
      };
    },
  };
}
