import { useAnnounce } from "@astryxdesign/core/hooks";
import { useEffect, useEffectEvent, useRef } from "react";
import { BUZZ_INTERVAL_MS, type SeatNumber, type Someone } from "../../../shared/protocol";
import { useBriefly, useBrieflyEach } from "../lib/useBriefly";
import { sendBuzz, socket } from "../socket";
import { playBuzz } from "../sound";

/** How long your screen says you were buzzed. Shorter than the gap between buzzes. */
const BUZZED_MS = 2000;

/** Buzzing everyone else in the call, and being buzzed by them. */
export function useBuzz(others: Someone[]) {
  const [buzzers, showBuzzer] = useBrieflyEach(BUZZED_MS);
  const [shaking, shake] = useBriefly(BUZZED_MS);
  const [sent, showSent] = useBriefly(BUZZ_INTERVAL_MS);
  const shookAt = useRef(-Infinity);
  const announce = useAnnounce();

  const onBuzz = useEffectEvent((seat: SeatNumber) => {
    showBuzzer(seat);
    announce(`${others.find((each) => each.seat === seat)?.name ?? "Your friend"} buzzed you`);
    // Three friends buzzing in turn shouldn't shake a phone without a break.
    if (performance.now() - shookAt.current < BUZZ_INTERVAL_MS - 500) return;
    shookAt.current = performance.now();
    shake();
    playBuzz();
    // iPhones don't let a web page vibrate.
    navigator.vibrate?.([200, 80, 200]);
  });

  useEffect(() => {
    const listener = (seat: SeatNumber) => onBuzz(seat);
    socket.on("buzz", listener);
    return () => void socket.off("buzz", listener);
  }, []);

  return {
    /** Who has just buzzed you. */
    buzzers,
    /** Your screen shakes once each time this turns on. */
    shaking,
    /** You have just buzzed them, and can't again yet. */
    sent,
    buzz() {
      sendBuzz();
      showSent();
    },
  };
}
