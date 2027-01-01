import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { SEND_INTERVAL_MS, clampLine, emptyLine } from "../../../shared/protocol";
import type { LineState, Lines, SeatNumber } from "../../../shared/protocol";
import { addChange, emptyTally, type Tally } from "../../../shared/receipt";
import { createThrottle } from "../../../shared/throttle";
import { createKeptLine } from "./keptLine";
import { useBriefly, useBrieflyEach } from "./useBriefly";
import { enterLine, typeLine } from "../../../shared/line";

/** How long after a change someone still counts as typing: the caret holds still, then blinks. */
const TYPING_CARET_MS = 900;

/**
 * Your line, sent to the others as it changes, along with your letter totals
 * for the receipt. `send` must not change between renders.
 */
export function useMyLine(send: (line: LineState, tally: Tally) => void) {
  const [line, setLine] = useState(emptyLine);
  const latest = useRef(emptyLine);
  const tally = useRef(emptyTally);
  const [typing, touch] = useBriefly(TYPING_CARET_MS);
  const [kept] = useState(createKeptLine);
  const [throttle] = useState(() => createThrottle((update: [LineState, Tally]) => send(...update), SEND_INTERVAL_MS));

  const push = useCallback(
    (next: LineState) => throttle.push([{ ...next, current: clampLine(next.current) }, tally.current]),
    [throttle],
  );

  const change = useCallback(
    (next: LineState) => {
      const before = latest.current;
      // A new line keeps the finished one as `previous`, so that's what the old one became.
      const became = next.n === before.n ? next.current : next.previous;
      tally.current = addChange(tally.current, before.current, became);
      latest.current = next;
      setLine(next);
      touch();
      push(next);
    },
    [push, touch],
  );

  // Send the last change before the phone suspends the app.
  useEffect(() => {
    const listener = AppState.addEventListener("change", throttle.flush);
    return () => listener.remove();
  }, [throttle]);

  return {
    line,
    typing,
    /** A key, which comes before the text it changes. */
    press: (key: string) => kept.pressed(key),
    type: (text: string) => change(typeLine(latest.current, kept.typed(text))),
    clear: () => {
      kept.cleared(latest.current.current);
      change(typeLine(latest.current, ""));
    },
    enter: () => {
      kept.returned(latest.current.current);
      change(enterLine(latest.current));
    },
    /**
     * After the seat is taken back. A reopened app takes the server's copy,
     * and one that has typed since keeps its own and sends it again.
     */
    restore: useCallback(
      (saved: LineState, counted: Tally) => {
        tally.current = {
          typed: Math.max(tally.current.typed, counted.typed),
          takenBack: Math.max(tally.current.takenBack, counted.takenBack),
        };
        if (latest.current === emptyLine) {
          latest.current = saved;
          setLine(saved);
        } else push(latest.current);
      },
      [push],
    ),
  };
}

export type MyLine = ReturnType<typeof useMyLine>;

/** Everyone else's lines, by their seats. */
export function useTheirLines() {
  const [lines, setLines] = useState<ReadonlyMap<SeatNumber, LineState>>(new Map());
  const [typing, touch] = useBrieflyEach(TYPING_CARET_MS);
  return {
    lineOf: (seat: SeatNumber) => lines.get(seat) ?? emptyLine,
    typing,
    receive: useCallback(
      (seat: SeatNumber, line: LineState) => {
        setLines((before) => new Map(before).set(seat, line));
        touch(seat);
      },
      [touch],
    ),
    restore: useCallback(
      (saved: Lines["others"]) => setLines(new Map(saved.map(({ seat, line }) => [seat, line]))),
      [],
    ),
  };
}
