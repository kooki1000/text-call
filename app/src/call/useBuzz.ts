import { useAnnounce } from "@astryxdesign/core/hooks";
import { useEffect } from "react";
import { BUZZ_INTERVAL_MS } from "../../../shared/protocol";
import { useBriefly } from "../lib/useBriefly";
import { sendBuzz, socket } from "../socket";
import { playBuzz } from "../sound";

/** How long your screen says you were buzzed. Shorter than the gap between buzzes. */
const BUZZED_MS = 2000;

/** Buzzing your friend, and being buzzed by them. */
export function useBuzz(friendName: string) {
  const [buzzed, showBuzzed] = useBriefly(BUZZED_MS);
  const [sent, showSent] = useBriefly(BUZZ_INTERVAL_MS);
  const announce = useAnnounce();

  useEffect(() => {
    const onBuzz = () => {
      showBuzzed();
      playBuzz();
      // iPhones don't let a web page vibrate.
      navigator.vibrate?.([200, 80, 200]);
      announce(`${friendName} buzzed you`);
    };
    socket.on("buzz", onBuzz);
    return () => void socket.off("buzz", onBuzz);
  }, [friendName, showBuzzed, announce]);

  return {
    /** Your friend has just buzzed you. */
    buzzed,
    /** You have just buzzed them, and can't again yet. */
    sent,
    buzz() {
      sendBuzz();
      showSent();
    },
  };
}
