export interface Timers {
  now: () => number;
  set: (run: () => void, wait: number) => unknown;
  clear: (timer: unknown) => void;
}

const browserTimers: Timers = {
  now: () => performance.now(),
  set: (run, wait) => setTimeout(run, wait),
  clear: (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
};

/** Sends at most once per interval, and always ends with the latest value. */
export function createThrottle<T>(send: (value: T) => void, interval: number, timers = browserTimers) {
  let sentAt = -Infinity;
  let pending: { value: T } | undefined;
  let timer: unknown;

  const flush = () => {
    if (timer !== undefined) timers.clear(timer);
    timer = undefined;
    if (!pending) return;
    const { value } = pending;
    pending = undefined;
    sentAt = timers.now();
    send(value);
  };

  return {
    push(value: T) {
      pending = { value };
      if (timer !== undefined) return;
      const wait = sentAt + interval - timers.now();
      if (wait <= 0) flush();
      else timer = timers.set(flush, wait);
    },
    /** Sends anything waiting straight away. */
    flush,
  };
}
