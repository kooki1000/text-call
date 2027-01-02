import { expect, test } from "bun:test";
import { MAX_PEOPLE, type SeatNumber } from "../shared/protocol";
import { CALLER_RETURN_MS, FRIEND_RING_MS, HOLD_MS, MAX_SEATS, RECEIPT_MS, RING_MS, createCalls } from "./calls";

function setup() {
  let time = 0;
  const timers = new Set<{ run: () => void; at: number }>();
  const changes: string[] = [];
  const rung: string[] = [];
  const clock = {
    now: () => time,
    set(run: () => void, wait: number) {
      const timer = { run, at: time + wait };
      timers.add(timer);
      return timer;
    },
    clear: (timer: unknown) => timers.delete(timer as { run: () => void; at: number }),
  };
  const calls = createCalls(
    (id) => changes.push(id),
    clock,
    (username) => rung.push(username),
  );
  const pass = (ms: number) => {
    time += ms;
    for (const timer of timers) {
      if (timer.at <= time) {
        timers.delete(timer);
        timer.run();
      }
    }
  };
  return { calls, pass, changes, rung };
}

const friendKey = "f".repeat(32);
// Seats go in the order people join.
const caller = 0;
const friend = 1;

/** A call that has been answered. */
function live() {
  const parts = setup();
  const { id, key } = parts.calls.create("Koki")!;
  parts.calls.answer(id, "Sam", friendKey);
  return { ...parts, id, key };
}

test("a call needs a name, rings and can be answered", () => {
  const { calls } = setup();
  expect(calls.create("   ")).toBeNull();
  const { id } = calls.create("  Koki  ")!;
  expect(calls.linkState(id)).toEqual({
    kind: "ringing",
    people: [{ seat: caller, name: "Koki", here: true }],
  });
  // With no friend yet, no key must not pass for theirs.
  expect(calls.seatOf(id, undefined)).toBeNull();
  expect(calls.answer(id, "", "not a key")).toBeNull();
  expect(calls.answer(id, "", friendKey)).toBe(friend);
  // Asking twice doesn't take a second seat.
  expect(calls.answer(id, "", friendKey)).toBe(friend);
  expect(calls.seatOf(id, friendKey)).toBe(friend);
  expect(calls.view(id, caller)).toMatchObject({
    phase: "live",
    myName: "Koki",
    others: [{ seat: friend, name: "Friend", here: true }],
  });
});

test("an unanswered call is missed, and a declined one keeps ringing", () => {
  const { calls, pass } = setup();
  const first = calls.create("Koki")!;
  pass(RING_MS);
  expect(calls.linkState(first.id)).toEqual({ kind: "missed" });
  expect(calls.answer(first.id, "Sam", friendKey)).toBeNull();

  const second = calls.create("Koki")!;
  calls.decline(second.id, "Sam");
  expect(calls.view(second.id, caller)).toMatchObject({ phase: "ringing", declinedBy: "Sam" });
  expect(calls.answer(second.id, "Mia", friendKey)).toBe(friend);
  // Too late to change anything.
  calls.decline(second.id, "Jun");
  expect(calls.view(second.id, caller)).toMatchObject({ phase: "live", declinedBy: undefined });
});

test("cancelling leaves a missed call and hanging up ends one", () => {
  const { calls, id, pass } = live();
  pass(5000);
  expect(calls.view(id, friend).elapsed).toBe(5000);
  calls.hangUp(id, friend);
  expect(calls.linkState(id)).toEqual({ kind: "ended" });

  const unanswered = calls.create("Koki")!;
  calls.hangUp(unanswered.id, caller);
  expect(calls.linkState(unanswered.id)).toEqual({ kind: "missed" });
});

test("a dropped phone has its seat held, then the call ends", () => {
  const { calls, pass, id } = live();
  calls.away(id, friend);
  expect(calls.view(id, caller).others[0]!.here).toBe(false);
  pass(HOLD_MS - 1);
  expect(calls.rejoin(id, "wrong")).toBeNull();
  expect(calls.rejoin(id, friendKey)).toBe(friend);
  pass(HOLD_MS);
  expect(calls.view(id, caller).phase).toBe("live");
  calls.away(id, friend);
  pass(HOLD_MS);
  expect(calls.view(id, caller).phase).toBe("ended");
});

// The server can't read a line, so any text stands in for the locked one.
const typing = (seq: number) => ({ seq, box: `line ${seq}`, totals: `totals ${seq}` });
const totals = (seq: number) => ({ seq, box: `totals ${seq}` });

test("lines are kept for a phone that comes back, and only while the call lasts", () => {
  const { calls, id } = live();
  expect(calls.lines(id, caller).mine).toBeUndefined();
  expect(calls.line(id, caller, typing(1))).toBe(true);
  expect(calls.lines(id, friend).others[0]!.line).toEqual(typing(1));
  expect(calls.lines(id, caller).mine).toEqual(typing(1));
  calls.hangUp(id, caller);
  expect(calls.line(id, caller, typing(2))).toBe(false);
  expect(calls.lines(id, friend).others).toEqual([]);
});

test("a ringing call waits for its caller, who gets longer if answered while away", () => {
  const { calls, pass } = setup();
  const { id, key } = calls.create("Koki")!;
  calls.away(id, caller);
  pass(HOLD_MS * 3);
  expect(calls.linkState(id).kind).toBe("ringing");
  calls.answer(id, "Sam", friendKey);
  expect(calls.view(id, friend).others[0]!.here).toBe(false);
  pass(CALLER_RETURN_MS - 1);
  expect(calls.rejoin(id, key)).toBe(caller);
  pass(RING_MS);
  expect(calls.view(id, friend).phase).toBe("live");
});

test("a new name reaches the other phone, but a blank one doesn't", () => {
  const { calls, id, changes } = live();
  const before = changes.length;
  calls.rename(id, friend, " ");
  expect(changes.length).toBe(before);
  calls.rename(id, friend, "Samantha the very long named one");
  expect(calls.view(id, caller).others[0]!.name).toBe("Samantha the very long n");
});

test("times the call, its longest pause and the typing done at once", () => {
  const { calls, pass, id } = live();
  let seq = 0;
  const type = (seat: SeatNumber) => calls.line(id, seat, typing(++seq));
  pass(7000);
  type(caller);
  pass(200);
  type(friend);
  pass(200);
  type(caller);
  pass(5000);
  type(caller);
  pass(100);
  type(friend);
  pass(100);
  type(caller);
  pass(3000);
  calls.hangUp(id, caller);
  expect(calls.view(id, friend).receipt).toMatchObject({
    length: 15_600,
    longestPause: 7000,
    together: 2,
    // Each person's letter totals go with it, locked, for the phones to add up.
    people: [
      { seat: caller, name: "Koki", totals: totals(6) },
      { seat: friend, name: "Sam", totals: totals(5) },
    ],
  });
});

test("taking quick turns isn't typing at once", () => {
  const { calls, pass, id } = live();
  let seq = 0;
  const burst = (seat: SeatNumber, text: string) => {
    for (let end = 1; end <= text.length; end++) {
      calls.line(id, seat, typing(++seq));
      pass(100);
    }
    pass(400);
  };
  burst(caller, "hey");
  burst(friend, "hi");
  burst(caller, "lunch");
  burst(friend, "yes");
  calls.hangUp(id, caller);
  expect(calls.view(id, friend).receipt?.together).toBe(0);
});

test("time spent reconnecting isn't a pause, and a lost phone ends the call where it dropped", () => {
  const { calls, pass, id } = live();
  pass(2000);
  calls.line(id, caller, typing(1));
  pass(1000);
  calls.away(id, friend);
  pass(HOLD_MS);
  expect(calls.view(id, caller).receipt).toMatchObject({ length: 3000, longestPause: 2000 });
});

test("a line sent again after a reconnect isn't typing", () => {
  const { calls, pass, id } = live();
  calls.line(id, caller, typing(1));
  pass(4000);
  calls.line(id, caller, typing(1));
  pass(4000);
  calls.hangUp(id, caller);
  expect(calls.view(id, friend).receipt!.longestPause).toBe(8000);
});

test("the receipt waits a while for a phone that held a seat, then is forgotten", () => {
  const { calls, pass, id, key } = live();
  calls.hangUp(id, caller);
  expect(calls.receipt(id, friendKey)).toBeDefined();
  expect(calls.receipt(id, "someone else")).toBeUndefined();
  pass(RECEIPT_MS);
  expect(calls.receipt(id, key)).toBeUndefined();
  expect(calls.linkState(id)).toEqual({ kind: "ended" });
});

test("a call that never had both phones in it has no receipt", () => {
  const { calls, pass } = setup();
  const { id } = calls.create("Koki")!;
  calls.away(id, caller);
  calls.answer(id, "Sam", friendKey);
  pass(CALLER_RETURN_MS);
  expect(calls.view(id, friend)).toMatchObject({ phase: "ended", receipt: undefined });
});

const keys = ["a", "b", "c", "d"].map((letter) => letter.repeat(32));

/** A call with the caller, Sam, Mia and Jun in it. */
function group() {
  const parts = live();
  parts.calls.answer(parts.id, "Mia", keys[0]);
  parts.calls.answer(parts.id, "Jun", keys[1]);
  return parts;
}

const names = (people: { name: string }[]) => people.map((person) => person.name);

test("a live call can be joined until it's full, and again once someone leaves", () => {
  const { calls, id } = live();
  const link = calls.linkState(id);
  expect(link).toMatchObject({ kind: "live", people: [{ name: "Koki" }, { name: "Sam" }] });
  expect(calls.view(id, caller).room).toBe(2);
  expect(calls.answer(id, "Mia", keys[0])).toBe(2);
  expect(calls.answer(id, "Jun", keys[1])).toBe(3);
  expect(names(calls.view(id, 2).others)).toEqual(["Koki", "Sam", "Jun"]);
  expect(calls.view(id, 2).others).toHaveLength(MAX_PEOPLE - 1);
  expect(calls.linkState(id)).toEqual({ kind: "full" });
  expect(calls.answer(id, "Fifth", keys[2])).toBeNull();
  calls.hangUp(id, friend);
  // A seat number is never used twice, so old lines can't end up under a new name.
  expect(calls.answer(id, "Fifth", keys[2])).toBe(4);
  expect(names(calls.view(id, caller).others)).toEqual(["Mia", "Jun", "Fifth"]);
});

test("someone who joins later never gets the words of someone who left", () => {
  const { calls, id } = live();
  calls.answer(id, "Mia", keys[0]);
  calls.line(id, friend, typing(1));
  calls.hangUp(id, friend);
  calls.answer(id, "Jun", keys[1]);
  expect(JSON.stringify(calls.lines(id, 3))).not.toContain("line 1");
  calls.hangUp(id, caller);
  calls.hangUp(id, 2);
  const receipt = calls.receipt(id, keys[1])!;
  expect(receipt.people.find((person) => person.name === "Sam")!.totals).toEqual(totals(1));
  expect(JSON.stringify(receipt)).not.toContain("line 1");
});

test("a group call goes on without someone who leaves, even the caller, until one is left", () => {
  const { calls, pass, id, key } = group();
  calls.line(id, caller, typing(1));
  pass(5000);
  calls.hangUp(id, caller);
  expect(calls.view(id, friend).phase).toBe("live");
  expect(calls.seatOf(id, key)).toBeNull();
  expect(calls.rejoin(id, key)).toBeNull();
  pass(5000);
  calls.hangUp(id, 2);
  calls.hangUp(id, 3);
  expect(calls.view(id, friend).phase).toBe("ended");
  // Who left early has a receipt up to then. The full one counts them, but not Mia, who never typed.
  expect(calls.receipt(id, key)).toMatchObject({ length: 5000 });
  expect(names(calls.receipt(id, key)!.people)).toEqual(["Koki", "Sam", "Mia", "Jun"]);
  expect(calls.receipt(id, friendKey)).toMatchObject({ length: 10_000 });
  expect(names(calls.receipt(id, friendKey)!.people)).toEqual(["Koki", "Sam", "Jun"]);
});

test("a phone that drops out of a group has its seat held, then counts as leaving when it dropped", () => {
  const { calls, pass, id } = group();
  pass(4000);
  calls.away(id, 2);
  pass(HOLD_MS - 1);
  expect(calls.view(id, caller).others[1]).toEqual({ seat: 2, name: "Mia", here: false });
  expect(calls.linkState(id)).toEqual({ kind: "full" });
  pass(1);
  expect(names(calls.view(id, caller).others)).toEqual(["Sam", "Jun"]);
  expect(calls.receipt(id, keys[0])).toMatchObject({ length: 4000 });
  // The others were here all along, so the quiet since the start is one pause.
  calls.hangUp(id, 3);
  calls.hangUp(id, friend);
  expect(calls.receipt(id, friendKey)).toMatchObject({ length: 4000 + HOLD_MS, longestPause: 4000 + HOLD_MS });
});

test("when everyone else drops, the call ends where the last of them did", () => {
  const { calls, pass, id, key } = live();
  calls.answer(id, "Mia", keys[0]);
  pass(1000);
  calls.away(id, friend);
  pass(1000);
  calls.away(id, 2);
  pass(HOLD_MS - 1000);
  expect(calls.view(id, caller).phase).toBe("live");
  pass(1000);
  expect(calls.view(id, caller).phase).toBe("ended");
  expect(calls.receipt(id, key)).toMatchObject({ length: 2000 });
});

test("any two people typing at once count", () => {
  const { calls, pass, id } = group();
  for (const [seq, seat] of [2, 3, 2].entries()) {
    calls.line(id, seat, typing(seq));
    pass(200);
  }
  calls.hangUp(id, 2);
  expect(calls.receipt(id, keys[0])!.together).toBe(1);
});

test("a call stops taking people who come and go", () => {
  const { calls, id } = live();
  calls.answer(id, "Mia", keys[0]);
  for (let seat = 3; seat < MAX_SEATS; seat++) {
    expect(calls.answer(id, "Jun", seat.toString(16).padStart(32, "0"))).toBe(seat);
    calls.hangUp(id, seat);
  }
  expect(calls.linkState(id)).toEqual({ kind: "full" });
  expect(calls.answer(id, "Jun", keys[3])).toBeNull();
  expect(calls.view(id, caller).room).toBe(0);
});

const commit = "c".repeat(43);
const sam = { to: { username: "sam", name: "Sam" }, commit };
const mia = { to: { username: "mia", name: "Mia" }, commit };
const friendPublicKey = "p".repeat(43);
const reveal = { callerKey: "k".repeat(43), secret: "s".repeat(75) };

test("a call to a friend rings them until it gives up, sooner than a link does", () => {
  const { calls, pass, rung } = setup();
  const { id } = calls.create("Koki", "koki", sam)!;
  expect(calls.ringsFor("sam")).toEqual([{ id, from: { username: "koki", name: "Koki" }, commit }]);
  expect(calls.ringsFor("koki")).toEqual([]);
  expect(calls.view(id, caller)).toMatchObject({ phase: "ringing", calling: sam.to });

  pass(FRIEND_RING_MS);
  expect(calls.linkState(id)).toEqual({ kind: "missed" });
  expect(calls.ringsFor("sam")).toEqual([]);
  expect(rung).toEqual(["sam", "sam"]);
});

test("the friend being rung ends the call by declining, and stops being rung by answering", () => {
  const { calls, pass, rung } = setup();
  const first = calls.create("Koki", "koki", sam)!;
  // Someone else with the link turning it down is like any call.
  calls.decline(first.id, "Mia", "mia");
  expect(calls.view(first.id, caller)).toMatchObject({ phase: "ringing", declinedBy: "Mia" });
  calls.decline(first.id, "Sam", "sam");
  expect(calls.linkState(first.id)).toEqual({ kind: "missed" });

  const second = calls.create("Koki", "koki", sam)!;
  rung.length = 0;
  calls.answer(second.id, "Sam", friendKey, "sam");
  expect(rung).toEqual(["sam"]);
  expect(calls.ringsFor("sam")).toEqual([]);
  expect(calls.view(second.id, caller)).not.toHaveProperty("calling");
  // The ring's time limit is gone with it.
  pass(FRIEND_RING_MS);
  expect(calls.view(second.id, caller).phase).toBe("live");
});

test("one account rings one friend at a time, and not one it has stopped being friends with", () => {
  const { calls } = setup();
  const link = calls.create("Koki", "koki")!;
  const first = calls.create("Koki", "koki", sam)!;
  const second = calls.create("Koki", "koki", mia)!;
  expect(calls.linkState(first.id)).toEqual({ kind: "missed" });
  expect(calls.ringsFor("sam")).toEqual([]);
  // A call by link isn't one of them.
  expect(calls.linkState(link.id).kind).toBe("ringing");

  calls.stopRingingBetween("sam", "koki");
  expect(calls.linkState(second.id).kind).toBe("ringing");
  calls.stopRingingBetween("mia", "koki");
  expect(calls.linkState(second.id)).toEqual({ kind: "missed" });
});

test("a call to a friend needs the caller's fingerprint", () => {
  const { calls } = setup();
  expect(calls.create("Koki", "koki", { to: sam.to, commit: "short" })).toBeNull();
});

test("only the caller and the friend rung are sent each other's halves of the exchange", () => {
  const { calls } = setup();
  const { id } = calls.create("Koki", "koki", sam)!;
  // Nothing to reveal to before the friend has answered.
  calls.reveal(id, caller, reveal);
  calls.answer(id, "Sam", friendKey, "sam", friendPublicKey);
  expect(calls.view(id, caller).exchange).toEqual({ friendKey: friendPublicKey });
  calls.reveal(id, friend, reveal);
  expect(calls.view(id, friend).exchange?.reveal).toBeUndefined();
  calls.reveal(id, caller, reveal);
  // The first one stays.
  calls.reveal(id, caller, { ...reveal, callerKey: "x".repeat(43) });
  expect(calls.view(id, friend).exchange).toEqual({ friendKey: friendPublicKey, reveal });

  calls.answer(id, "Mia", keys[0], "mia", friendPublicKey);
  expect(calls.view(id, 2).exchange).toBeUndefined();
  // Another of the friend's phones answering the same ring is too late.
  expect(calls.answer(id, "Sam", keys[1], "sam", friendPublicKey)).toBeNull();
});
