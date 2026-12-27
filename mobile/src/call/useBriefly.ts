import { useCallback, useEffect, useRef, useState } from "react";

const none: ReadonlySet<number> = new Set();

/** The numbers that were set off in the last `ms`, each with its own time. */
export function useBrieflyEach(ms: number) {
  const [on, setOn] = useState(none);
  const [timers] = useState(() => new Map<number, ReturnType<typeof setTimeout>>());
  useEffect(() => () => timers.forEach(clearTimeout), [timers]);
  const start = useCallback(
    (key: number) => {
      setOn((before) => (before.has(key) ? before : new Set([...before, key])));
      clearTimeout(timers.get(key));
      const end = () => setOn((before) => new Set([...before].filter((each) => each !== key)));
      timers.set(key, setTimeout(end, ms));
    },
    [ms, timers],
  );
  return [on, start] as const;
}

/** A flag that stays on for `ms` after it was last set off. */
export function useBriefly(ms: number) {
  const [on, start] = useBrieflyEach(ms);
  return [on.has(0), useCallback(() => start(0), [start])] as const;
}

/** What was last said, for `ms` after that. */
export function useNote(ms: number) {
  const [note, setNote] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const say = useCallback(
    (words: string) => {
      setNote(words);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setNote(""), ms);
    },
    [ms],
  );
  return [note, say] as const;
}
