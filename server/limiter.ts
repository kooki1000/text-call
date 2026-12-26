/** A token bucket: allows a burst, then a steady rate. */
export function createLimiter(burst: number, perSecond: number, now = () => performance.now()) {
  let tokens = burst;
  let last = now();
  return () => {
    const time = now();
    tokens = Math.min(burst, tokens + ((time - last) / 1000) * perSecond);
    last = time;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}
