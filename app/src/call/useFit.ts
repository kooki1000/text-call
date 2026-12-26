import { useLayoutEffect, useState, type RefObject } from "react";

/**
 * How many steps smaller, from 0 to `steps`, the first child of `box` has to be
 * to fit in its height. It starts from 0 again when `words` or the box change.
 */
export function useFit(box: RefObject<HTMLElement | null>, words: string, steps: number) {
  const [size, setSize] = useState("");
  const key = `${size}\n${words}`;
  const [fit, setFit] = useState({ key, step: 0 });
  const step = fit.key === key ? fit.step : 0;

  // Runs before the screen is painted, so a size that doesn't fit is never seen.
  useLayoutEffect(() => {
    const room = box.current;
    const content = room?.firstElementChild;
    if (room && content instanceof HTMLElement && step < steps && content.offsetHeight > room.clientHeight) {
      // The size can only be checked once it has been rendered, so this renders again.
      // oxlint-disable-next-line react/set-state-in-effect
      setFit({ key, step: step + 1 });
    }
  }, [box, key, step, steps]);

  // The keyboard opening or the phone turning changes the room.
  useLayoutEffect(() => {
    const room = box.current;
    if (!room) return;
    const observer = new ResizeObserver(() => setSize(`${room.clientWidth}x${room.clientHeight}`));
    observer.observe(room);
    return () => observer.disconnect();
  }, [box]);

  return step;
}
