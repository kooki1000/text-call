import { expect, test } from "bun:test";
import { createThrottle } from "./throttle";

function fakeTimers() {
  let time = 0;
  let waiting: { at: number; run: () => void } | undefined;
  return {
    now: () => time,
    set: (run: () => void, wait: number) => (waiting = { at: time + wait, run }),
    clear: () => (waiting = undefined),
    advance(ms: number) {
      time += ms;
      if (waiting && waiting.at <= time) {
        const { run } = waiting;
        waiting = undefined;
        run();
      }
    },
  };
}

test("sends the first value at once, then the latest after the interval", () => {
  const timers = fakeTimers();
  const sent: string[] = [];
  const throttle = createThrottle<string>((value) => sent.push(value), 100, timers);

  throttle.push("h");
  throttle.push("he");
  throttle.push("hel");
  expect(sent).toEqual(["h"]);

  timers.advance(100);
  expect(sent).toEqual(["h", "hel"]);

  timers.advance(500);
  throttle.push("hell");
  expect(sent).toEqual(["h", "hel", "hell"]);
});

test("flush sends what is waiting, once", () => {
  const timers = fakeTimers();
  const sent: string[] = [];
  const throttle = createThrottle<string>((value) => sent.push(value), 100, timers);

  throttle.push("a");
  throttle.push("ab");
  throttle.flush();
  throttle.flush();
  timers.advance(100);
  expect(sent).toEqual(["a", "ab"]);
});
