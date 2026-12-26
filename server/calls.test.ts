import { expect, test } from "bun:test";
import { emptyTally } from "../shared/receipt";
import { CALLER_RETURN_MS, HOLD_MS, RECEIPT_MS, RING_MS, createCalls } from "./calls";

function setup() {
  let time = 0;
  const timers = new Set<{ run: () => void; at: number }>();
  const changes: string[] = [];
  const calls = createCalls((id) => changes.push(id), {
    now: () => time,
    set(run, wait) {
      const timer = { run, at: time + wait };
      timers.add(timer);
      return timer;
    },
    clear: (timer) => timers.delete(timer as { run: () => void; at: number }),
  });
  const pass = (ms: number) => {
    time += ms;
    for (const timer of timers) {
      if (timer.at <= time) {
        timers.delete(timer);
        timer.run();
      }
    }
  };
  return { calls, pass, changes };
}

const friendKey = "f".repeat(32);

/** A call that has been answered. */
function live() {
  const parts = setup();
  const { id, key } = parts.calls.create("Koki")!;
  parts.calls.answer(id, "Sam", friendKey);
  return { ...parts, id, key };
}

test("a call needs a name, rings and can be answered once", () => {
  const { calls } = setup();
  expect(calls.create("   ")).toBeNull();
  const { id } = calls.create("  Koki  ")!;
  expect(calls.linkState(id)).toEqual({ kind: "ringing", callerName: "Koki" });
  // With no friend yet, no key must not pass for theirs.
  expect(calls.roleOf(id, undefined)).toBeNull();
  expect(calls.answer(id, "", "not a key")).toBe(false);
  expect(calls.answer(id, "", friendKey)).toBe(true);
  expect(calls.roleOf(id, friendKey)).toBe("friend");
  expect(calls.view(id, "caller")).toMatchObject({ phase: "live", myName: "Koki", theirName: "Friend" });
  expect(calls.answer(id, "Third", "a".repeat(32))).toBe(false);
  expect(calls.linkState(id)).toEqual({ kind: "full" });
});

test("an unanswered call is missed, and a declined one says so", () => {
  const { calls, pass } = setup();
  const first = calls.create("Koki")!;
  pass(RING_MS);
  expect(calls.linkState(first.id)).toEqual({ kind: "missed" });
  expect(calls.answer(first.id, "Sam", friendKey)).toBe(false);

  const second = calls.create("Koki")!;
  calls.decline(second.id);
  expect(calls.view(second.id, "caller").phase).toBe("declined");
});

test("cancelling leaves a missed call and hanging up ends one", () => {
  const { calls, id, pass } = live();
  pass(5000);
  expect(calls.view(id, "friend").elapsed).toBe(5000);
  calls.hangUp(id, "friend");
  expect(calls.linkState(id)).toEqual({ kind: "ended" });

  const unanswered = calls.create("Koki")!;
  calls.hangUp(unanswered.id, "caller");
  expect(calls.linkState(unanswered.id)).toEqual({ kind: "missed" });
});

test("a dropped phone has its seat held, then the call ends", () => {
  const { calls, pass, id } = live();
  calls.away(id, "friend");
  expect(calls.view(id, "caller").theyAreHere).toBe(false);
  pass(HOLD_MS - 1);
  expect(calls.rejoin(id, "wrong")).toBeNull();
  expect(calls.rejoin(id, friendKey)).toBe("friend");
  pass(HOLD_MS);
  expect(calls.view(id, "caller").phase).toBe("live");
  calls.away(id, "friend");
  pass(HOLD_MS);
  expect(calls.view(id, "caller").phase).toBe("ended");
});

test("lines are kept for a phone that comes back, and only while the call lasts", () => {
  const { calls, id } = live();
  const line = { n: 1, previous: "hi", current: "there" };
  expect(calls.line(id, "caller", line, emptyTally)).toBe(true);
  expect(calls.lines(id, "friend").theirs).toEqual(line);
  expect(calls.lines(id, "caller").mine).toEqual(line);
  calls.hangUp(id, "caller");
  expect(calls.line(id, "caller", line, emptyTally)).toBe(false);
  expect(calls.lines(id, "friend").theirs.current).toBe("");
});

test("a ringing call waits for its caller, who gets longer if answered while away", () => {
  const { calls, pass } = setup();
  const { id, key } = calls.create("Koki")!;
  calls.away(id, "caller");
  pass(HOLD_MS * 3);
  expect(calls.linkState(id).kind).toBe("ringing");
  calls.answer(id, "Sam", friendKey);
  expect(calls.view(id, "friend").theyAreHere).toBe(false);
  pass(CALLER_RETURN_MS - 1);
  expect(calls.rejoin(id, key)).toBe("caller");
  pass(RING_MS);
  expect(calls.view(id, "friend").phase).toBe("live");
});

test("a new name reaches the other phone, but a blank one doesn't", () => {
  const { calls, id, changes } = live();
  const before = changes.length;
  calls.rename(id, "friend", " ");
  expect(changes.length).toBe(before);
  calls.rename(id, "friend", "Samantha the very long named one");
  expect(calls.view(id, "caller").theirName).toBe("Samantha the very long n");
});

const typing = (current: string) => ({ n: 0, previous: "", current });

test("times the call, its longest pause and the typing done at once", () => {
  const { calls, pass, id } = live();
  const type = (role: "caller" | "friend", text: string) =>
    calls.line(id, role, typing(text), { typed: text.length, takenBack: 0 });
  pass(7000);
  type("caller", "a");
  pass(200);
  type("friend", "b");
  pass(200);
  type("caller", "ab");
  pass(5000);
  type("caller", "abc");
  pass(100);
  type("friend", "bc");
  pass(100);
  type("caller", "abcd");
  pass(3000);
  calls.hangUp(id, "caller");
  expect(calls.view(id, "friend").receipt).toMatchObject({
    length: 15_600,
    longestPause: 7000,
    together: 2,
    people: [
      { name: "Koki", typed: 4, takenBack: 0 },
      { name: "Sam", typed: 2, takenBack: 0 },
    ],
  });
});

test("taking quick turns isn't typing at once", () => {
  const { calls, pass, id } = live();
  const burst = (role: "caller" | "friend", text: string) => {
    for (let end = 1; end <= text.length; end++) {
      calls.line(id, role, typing(text.slice(0, end)), { typed: end, takenBack: 0 });
      pass(100);
    }
    pass(400);
  };
  burst("caller", "hey");
  burst("friend", "hi");
  burst("caller", "lunch");
  burst("friend", "yes");
  calls.hangUp(id, "caller");
  expect(calls.view(id, "friend").receipt?.together).toBe(0);
});

test("time spent reconnecting isn't a pause, and a lost phone ends the call where it dropped", () => {
  const { calls, pass, id } = live();
  pass(2000);
  calls.line(id, "caller", typing("hi"), { typed: 2, takenBack: 0 });
  pass(1000);
  calls.away(id, "friend");
  pass(HOLD_MS);
  expect(calls.view(id, "caller").receipt).toMatchObject({ length: 3000, longestPause: 2000 });
});

test("totals never go down", () => {
  const { calls, id } = live();
  calls.line(id, "caller", typing("hello"), { typed: 5, takenBack: 2 });
  calls.line(id, "caller", typing("h"), { typed: 1, takenBack: 0 });
  expect(calls.lines(id, "caller").tally).toEqual({ typed: 5, takenBack: 2 });
});

test("the receipt waits a while for a phone that held a seat, then is forgotten", () => {
  const { calls, pass, id, key } = live();
  calls.hangUp(id, "caller");
  expect(calls.receipt(id, friendKey)).toBeDefined();
  expect(calls.receipt(id, "someone else")).toBeUndefined();
  pass(RECEIPT_MS);
  expect(calls.receipt(id, key)).toBeUndefined();
  expect(calls.linkState(id)).toEqual({ kind: "ended" });
});

test("a call that never had both phones in it has no receipt", () => {
  const { calls, pass } = setup();
  const { id } = calls.create("Koki")!;
  calls.away(id, "caller");
  calls.answer(id, "Sam", friendKey);
  pass(CALLER_RETURN_MS);
  expect(calls.view(id, "friend")).toMatchObject({ phase: "ended", receipt: undefined });
});
