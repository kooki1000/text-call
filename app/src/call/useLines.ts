import { useCallback, useEffect, useRef, useState } from "react";
import { SEND_INTERVAL_MS, clampLine, emptyLine, type LineState } from "../../../shared/protocol";
import { createThrottle } from "../lib/throttle";
import { enterLine, typeLine } from "./line";

/** True while someone is typing: the caret holds still, then blinks when they stop. */
function useTypingFlag() {
  const [typing, setTyping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const touch = useCallback(() => {
    setTyping(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setTyping(false), 900);
  }, []);
  return [typing, touch] as const;
}

/** Your line, sent to the other phone as it changes. `send` must not change between renders. */
export function useMyLine(send: (line: LineState) => void) {
  const [line, setLine] = useState(emptyLine);
  const latest = useRef(emptyLine);
  const [typing, touch] = useTypingFlag();
  const [throttle] = useState(() => createThrottle(send, SEND_INTERVAL_MS));

  const change = useCallback(
    (next: LineState) => {
      latest.current = next;
      setLine(next);
      touch();
      throttle.push({ ...next, current: clampLine(next.current) });
    },
    [throttle, touch],
  );

  // Send the last change before the phone suspends the page.
  useEffect(() => {
    document.addEventListener("visibilitychange", throttle.flush);
    return () => document.removeEventListener("visibilitychange", throttle.flush);
  }, [throttle]);

  return {
    line,
    typing,
    /** While an input method is composing a word, cutting it would break it. */
    type: (text: string, composing = false) =>
      change(composing ? { ...latest.current, current: text } : typeLine(latest.current, text)),
    enter: (text = latest.current.current) => change(enterLine(typeLine(latest.current, text))),
    /**
     * After the seat is taken back. A reloaded page takes the server's copy,
     * and one that has typed since keeps its own and sends it again.
     */
    restore: useCallback(
      (saved: LineState) => {
        if (latest.current === emptyLine) {
          latest.current = saved;
          setLine(saved);
        } else {
          throttle.push({ ...latest.current, current: clampLine(latest.current.current) });
        }
      },
      [throttle],
    ),
  };
}

export type MyLine = ReturnType<typeof useMyLine>;

export function useTheirLine() {
  const [line, setLine] = useState(emptyLine);
  const [typing, touch] = useTypingFlag();
  const receive = useCallback(
    (next: LineState) => {
      setLine(next);
      touch();
    },
    [touch],
  );
  return { line, typing, receive, restore: setLine };
}
