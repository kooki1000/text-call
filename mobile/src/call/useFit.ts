import { useLayoutEffect, useState, type RefObject } from "react";
import type { ViewInstance } from "react-native";

/**
 * How many steps smaller, from 0 to `steps`, `content` has to be to fit the
 * height of `box`. It starts from 0 again when `words` changes.
 */
export function useFit(
  box: RefObject<ViewInstance | null>,
  content: RefObject<ViewInstance | null>,
  words: string,
  steps: number,
) {
  const [fit, setFit] = useState({ words, step: 0 });
  const step = fit.words === words ? fit.step : 0;

  // Runs before the screen is painted, so a size that doesn't fit is never seen.
  useLayoutEffect(() => {
    if (box.current && content.current && step < steps && content.current.offsetHeight > box.current.offsetHeight) {
      // The size can only be checked once it has been rendered, so this renders again.
      // oxlint-disable-next-line react/set-state-in-effect
      setFit({ words, step: step + 1 });
    }
  }, [box, content, words, step, steps]);

  return step;
}
