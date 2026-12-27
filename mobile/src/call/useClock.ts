import { useEffect, useState } from "react";

const two = (value: number) => String(value).padStart(2, "0");

/** How long ago `start` was, as 02:14, counting up. */
export function useClock(start: number) {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = Math.max(0, Math.floor((now - start) / 1000));
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const clock = `${two(minutes % 60)}:${two(seconds % 60)}`;
  return hours ? `${hours}:${clock}` : clock;
}
