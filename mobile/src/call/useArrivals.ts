import { useEffect, useRef } from "react";
import { AccessibilityInfo } from "react-native";
import type { Someone } from "../../../shared/protocol";
import { useBrieflyEach, useNote } from "./useBriefly";

/** How long the call says who came or went. */
const NEWS_MS = 2500;

/** Notices people joining and leaving a call that's under way. */
export function useArrivals(others: Someone[]) {
  const [news, say] = useNote(NEWS_MS);
  const [joined, showJoined] = useBrieflyEach(NEWS_MS);
  const before = useRef(others);

  useEffect(() => {
    const missingFrom = (list: Someone[]) => (person: Someone) => list.every((each) => each.seat !== person.seat);
    const came = others.filter(missingFrom(before.current));
    const went = before.current.filter(missingFrom(others));
    before.current = others;
    came.forEach((person) => showJoined(person.seat));
    for (const words of [...went.map(({ name }) => `${name} left`), ...came.map(({ name }) => `${name} joined`)]) {
      say(words);
      AccessibilityInfo.announceForAccessibility(words);
    }
  }, [others, say, showJoined]);

  return { news, joined };
}
