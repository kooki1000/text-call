import { useCallback, useEffect, useMemo, useState } from "react";
import { emptyLine, type LineState } from "../../../shared/protocol";
import { enterLine, typeLine } from "../../../shared/line";
import type { MyLine } from "../call/useLines";
import { useBriefly } from "../lib/useBriefly";

/** The same waits as in a real call. See useMyLine, useBuzz and the server. */
const TYPING_MS = 900;
const BUZZED_MS = 2000;
const BUZZ_GAP_MS = 3000;

/** One side of the pretend call, changed the way a real line is. */
function useDemoLine(start: LineState) {
  const [line, setLine] = useState(start);
  const [typing, touch] = useBriefly(TYPING_MS);
  const change = useCallback(
    (next: (before: LineState) => LineState) => {
      setLine(next);
      touch();
    },
    [touch],
  );
  // These stay the same between renders, so the script below can hold on to them.
  const edit = useMemo(
    () => ({
      type: (text: string) => change((before) => typeLine(before, text)),
      add: (letter: string) => change((before) => typeLine(before, before.current + letter)),
      erase: () => change((before) => typeLine(before, before.current.slice(0, -1))),
      enter: (text?: string) => change((before) => enterLine(text === undefined ? before : typeLine(before, text))),
      clear: () => setLine(emptyLine),
      // A real line is restored after a dropped connection, and sent again after a
      // new name. Neither happens here.
      restore: () => {},
      resend: () => {},
    }),
    [change],
  );
  const mine: MyLine = { line, typing, ...edit };
  return [mine, edit] as const;
}

type Step = [wait: number, run: () => void];

const typed = (text: string, add: (letter: string) => void): Step[] =>
  [...text].map((letter, i) => [i ? 60 + (i % 3) * 35 : 500, () => add(letter)]);

const erased = (count: number, erase: () => void): Step[] =>
  Array.from({ length: count }, (_, i) => [i ? 90 : 650, erase]);

/** Runs each step after its wait, then `done`. Returns a way to stop. */
function play(steps: Step[], done: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  let next = 0;
  const wait = () => {
    const step = steps[next++];
    if (!step) return done();
    timer = setTimeout(() => {
      step[1]();
      wait();
    }, step[0]);
  };
  wait();
  return () => clearTimeout(timer);
}

/** "start" is before the page knows whether to move. "taken" is once the visitor has joined in. */
type Mode = "start" | "intro" | "playing" | "paused" | "taken";

/**
 * The call at the top of the main page. It types to itself until the visitor
 * types as Mia, and the headline takes a word back the way a caller would.
 */
export function useDemo() {
  const [mia, miaEdit] = useDemoLine({ n: 0, previous: "you up?", current: "want ramen?" });
  const [sam, samEdit] = useDemoLine({ n: 0, previous: "unfortunately", current: "YES" });
  const [tail, setTail] = useState("typing");
  const [mode, setMode] = useState<Mode>("start");
  const [buzzed, showBuzzed] = useBriefly(BUZZED_MS);
  const [sent, showSent] = useBriefly(BUZZ_GAP_MS);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const first = setTimeout(() => setMode((now) => (now !== "start" ? now : still.matches ? "paused" : "intro")), 0);
    const onChange = () => {
      if (!still.matches) return;
      setTail("typing");
      setMode((now) => (now === "taken" ? now : "paused"));
    };
    still.addEventListener("change", onChange);
    return () => {
      clearTimeout(first);
      still.removeEventListener("change", onChange);
    };
  }, []);

  useEffect(() => {
    if (mode === "intro") {
      const add = (letter: string) => setTail((before) => before + letter);
      const erase = () => setTail((before) => before.slice(0, -1));
      return play([[0, () => setTail("")], ...typed("texting", add), ...erased(6, erase), ...typed("yping", add)], () =>
        setMode("playing"),
      );
    }
    if (mode !== "playing") return;
    const clear = () => {
      miaEdit.clear();
      samEdit.clear();
    };
    const talk: Step[] = [
      [900, clear],
      ...typed("you up?", miaEdit.add),
      ...typed("unfortunately", samEdit.add),
      [700, () => miaEdit.enter()],
      ...typed("want ramne", miaEdit.add),
      ...erased(2, miaEdit.erase),
      ...typed("en?", miaEdit.add),
      [700, () => samEdit.enter()],
      ...typed("no", samEdit.add),
      ...erased(2, samEdit.erase),
      ...typed("YES", samEdit.add),
      // Time to read it.
      [4200, () => {}],
    ];
    let stop: () => void;
    const loop = () => {
      stop = play(talk, loop);
    };
    loop();
    return () => stop();
  }, [mode, miaEdit, samEdit]);

  const takeOver = () => {
    if (mode === "taken") return;
    miaEdit.clear();
    samEdit.clear();
    setTail("typing");
    setMode("taken");
  };

  return {
    mia,
    sam,
    tail,
    /** Sam's screen says so, and shakes. */
    buzzed,
    /** The button waits, as it does in a call. */
    sent,
    /** Null once the visitor is typing, when there is nothing left to pause. */
    paused: mode === "taken" ? null : mode === "paused",
    takeOver,
    togglePause() {
      setTail("typing");
      setMode(mode === "paused" ? "playing" : "paused");
    },
    buzz() {
      takeOver();
      showBuzzed();
      showSent();
    },
  };
}
