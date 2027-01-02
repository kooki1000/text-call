import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SEND_INTERVAL_MS, clampLine, emptyLine } from "../../../shared/protocol";
import type { LineState, Lines, SealedLine, SeatNumber } from "../../../shared/protocol";
import type { Lock } from "../../../shared/seal";
import { addChange, emptyTally, type Tally } from "../../../shared/receipt";
import { createThrottle } from "../../../shared/throttle";
import { useBriefly, useBrieflyEach } from "../lib/useBriefly";
import { enterLine, typeLine } from "../../../shared/line";

/** How long after a change someone still counts as typing: the caret holds still, then blinks. */
const TYPING_CARET_MS = 900;

/**
 * Your line, sent to the others as it changes, along with your letter totals
 * for the receipt. `send` must not change between renders. `seq` goes up with
 * each change, so the others can tell a new line from one sent again.
 */
export function useMyLine(send: (line: LineState, tally: Tally, seq: number) => void) {
  const [line, setLine] = useState(emptyLine);
  const latest = useRef(emptyLine);
  const tally = useRef(emptyTally);
  const seq = useRef(0);
  const [typing, touch] = useBriefly(TYPING_CARET_MS);
  const [throttle] = useState(() =>
    createThrottle((update: [LineState, Tally, number]) => send(...update), SEND_INTERVAL_MS),
  );

  const push = useCallback(
    (next: LineState) => throttle.push([{ ...next, current: clampLine(next.current) }, tally.current, seq.current]),
    [throttle],
  );

  const change = useCallback(
    (next: LineState) => {
      const before = latest.current;
      // A new line keeps the finished one as `previous`, so that's what the old one became.
      const became = next.n === before.n ? next.current : next.previous;
      tally.current = addChange(tally.current, before.current, became);
      // The clock keeps it going up after a reload, before the last one is back.
      if (next.n !== before.n || next.current !== before.current) seq.current = Math.max(seq.current + 1, Date.now());
      latest.current = next;
      setLine(next);
      touch();
      push(next);
    },
    [push, touch],
  );

  // Send the last change before the phone suspends the page.
  useEffect(() => {
    document.addEventListener("visibilitychange", throttle.flush);
    return () => document.removeEventListener("visibilitychange", throttle.flush);
  }, [throttle]);

  /** Sends the line again as it stands, for a new name to go with it. It isn't typing, so `seq` stays. */
  const resend = useCallback(() => {
    if (seq.current) push(latest.current);
  }, [push]);

  return {
    line,
    typing,
    resend,
    /** While an input method is composing a word, cutting it would break it. */
    type: (text: string, composing = false) =>
      change(composing ? { ...latest.current, current: text } : typeLine(latest.current, text)),
    enter: (text = latest.current.current) => change(enterLine(typeLine(latest.current, text))),
    /**
     * After the seat is taken back. A reloaded page takes the server's copy,
     * and one that has typed since keeps its own and sends it again.
     */
    restore: useCallback(
      (saved: LineState, counted: Tally, savedSeq: number) => {
        tally.current = {
          typed: Math.max(tally.current.typed, counted.typed),
          takenBack: Math.max(tally.current.takenBack, counted.takenBack),
        };
        if (latest.current === emptyLine) {
          latest.current = saved;
          seq.current = Math.max(seq.current, savedSeq);
          setLine(saved);
        } else {
          // A clock set back since would leave a newer line looking like an old one.
          const changed = latest.current.n !== saved.n || latest.current.current !== saved.current;
          if (changed && seq.current <= savedSeq) seq.current = savedSeq + 1;
          push(latest.current);
        }
      },
      [push],
    ),
  };
}

export type MyLine = ReturnType<typeof useMyLine>;

/**
 * An older line never replaces a newer one, so a server can't put one back while
 * this page is open. The same one sent again may, with a new name.
 */
function keep(before: ReadonlyMap<SeatNumber, SealedLine>, seat: SeatNumber, sealed: SealedLine) {
  const had = before.get(seat);
  return had && sealed.seq < had.seq ? before : new Map(before).set(seat, sealed);
}

/**
 * Everyone else's lines, by their seats. They are kept locked and opened here,
 * so one that arrives just ahead of the secret isn't lost.
 */
export function useTheirLines(lock: Lock | undefined) {
  const [held, setHeld] = useState<ReadonlyMap<SeatNumber, SealedLine>>(new Map());
  // Whose last line wouldn't open.
  const [unreadable, setUnreadable] = useState<ReadonlySet<SeatNumber>>(new Set());
  const [typing, touch] = useBrieflyEach(TYPING_CARET_MS);

  const lines = useMemo(
    () => new Map(Array.from(held, ([seat, sealed]) => [seat, lock?.open(seat, sealed)])),
    [held, lock],
  );

  return {
    lineOf: (seat: SeatNumber) => lines.get(seat)?.line ?? emptyLine,
    /** What they called themselves, once a line of theirs is here. */
    nameOf: (seat: SeatNumber) => lines.get(seat)?.name,
    typing,
    unreadable,
    receive: useCallback(
      (seat: SeatNumber, sealed: SealedLine) => {
        // One that doesn't open must not take the place of one that did.
        const opens = !lock || lock.open(seat, sealed) !== null;
        setUnreadable((before) => {
          // Already marked as it should be.
          if (before.has(seat) === !opens) return before;
          const next = new Set(before);
          if (opens) next.delete(seat);
          else next.add(seat);
          return next;
        });
        if (!opens) return;
        setHeld((before) => keep(before, seat, sealed));
        touch(seat);
      },
      [lock, touch],
    ),
    restore: useCallback(
      (saved: Lines["others"]) =>
        setHeld((before) => saved.reduce((kept, { seat, line }) => (line ? keep(kept, seat, line) : kept), before)),
      [],
    ),
  };
}
