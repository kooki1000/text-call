import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";

const HOLD_MS = 500;
/** A finger that moves this far is scrolling, not holding. */
const SLACK = 10;

/** Runs `run` on a press and hold, or a right click. Safari on an iPhone has no event of its own for it. */
export function useLongPress(run: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const from = useRef({ x: 0, y: 0 });
  // Set once held, so letting go doesn't also count as a tap.
  const held = useRef(false);
  const cancel = () => clearTimeout(timer.current);
  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    onPointerDown(event: PointerEvent) {
      held.current = false;
      cancel();
      if (event.pointerType === "mouse") return;
      from.current = { x: event.clientX, y: event.clientY };
      timer.current = setTimeout(() => {
        held.current = true;
        run();
      }, HOLD_MS);
    },
    onPointerMove(event: PointerEvent) {
      if (Math.hypot(event.clientX - from.current.x, event.clientY - from.current.y) > SLACK) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    // A right click, the menu key, and what Android does on a long press.
    onContextMenu(event: MouseEvent) {
      event.preventDefault();
      cancel();
      run();
    },
    onKeyDown() {
      held.current = false;
    },
    onClickCapture(event: MouseEvent) {
      if (!held.current) return;
      held.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
