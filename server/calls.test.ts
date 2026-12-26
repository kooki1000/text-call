import { expect, test } from "bun:test";
import { CALLER_RETURN_MS, HOLD_MS, RING_MS, createCalls } from "./calls";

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
  expect(calls.line(id, "caller", line)).toBe(true);
  expect(calls.lines(id, "friend").theirs).toEqual(line);
  expect(calls.lines(id, "caller").mine).toEqual(line);
  calls.hangUp(id, "caller");
  expect(calls.line(id, "caller", line)).toBe(false);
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
