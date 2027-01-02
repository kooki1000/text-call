/** The page's side of the demo: a call, what the server has seen of it, and the Wi-Fi switches. */

import { useCallback, useEffect, useRef, useState } from "react";
import { randomBytes } from "../../app/src/storage";
import { lineLength, type LineState } from "../../shared/protocol";
import { createLock, newSecret, type Lock } from "../../shared/seal";
import { NAMES, PHONES, SEATS } from "../shared";
import type { Snapshot, Started, Who } from "../shared";

/** What the two have already typed when the page opens, in the order they typed it. */
const OPENING: [Who, LineState][] = [
  ["mia", { n: 0, previous: "", current: "are you on the" }],
  ["mia", { n: 0, previous: "", current: "are you on the train?" }],
  ["sam", { n: 0, previous: "", current: "yes, fin" }],
  ["sam", { n: 0, previous: "", current: "yes, finally" }],
  ["mia", { n: 1, previous: "are you on the train?", current: "i’ll get us" }],
  ["sam", { n: 1, previous: "yes, finally", current: "running five" }],
  ["mia", { n: 1, previous: "are you on the train?", current: "i’ll get us coffee" }],
  ["sam", { n: 1, previous: "yes, finally", current: "running five late" }],
];

/** Locked here, as a phone would, so the program passing them on can't read them. */
const lockOpening = (lock: Lock) =>
  OPENING.map(([who, line], index) => {
    const tally = { typed: lineLength(line.previous) + lineLength(line.current), takenBack: 0 };
    return { who, line: lock.seal(SEATS[who], index + 1, NAMES[who], line, tally) };
  });

async function post(path: string, body?: unknown) {
  const response = await fetch(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return response;
}

/** Each phone's way into the call, on its own port, so the browser keeps the two apart. */
function phoneLinks({ id, phones }: Started, secret: string) {
  const link = (who: Who) => {
    const { port, key } = phones[who];
    const given = new URLSearchParams({ call: id, key, name: NAMES[who], secret });
    return `${location.protocol}//${location.hostname}:${port}/demo-seat.html#${given}`;
  };
  return Object.fromEntries(PHONES.map((who) => [who, link(who)])) as Record<Who, string>;
}

export interface Call {
  id: string;
  /** Each phone's address. */
  phones: Record<Who, string>;
  /** The website's own main page. */
  site: string;
}

export function useDemo() {
  const [call, setCall] = useState<Call>();
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [problem, setProblem] = useState<"start" | "gone">();
  const busy = useRef(false);

  const begin = useCallback(async () => {
    // A second one before the first is done would leave the phones in different calls.
    if (busy.current) return;
    busy.current = true;
    try {
      const started = (await (await post("/api/call")).json()) as Started;
      const secret = newSecret(randomBytes);
      const lock = createLock(started.id, secret, randomBytes);
      await post("/api/lines", { id: started.id, lines: lockOpening(lock) });
      setCall({
        id: started.id,
        phones: phoneLinks(started, secret),
        site: `${location.protocol}//${location.hostname}:${started.site}/`,
      });
    } catch (error) {
      console.error(error);
      setProblem("start");
    } finally {
      busy.current = false;
    }
  }, []);

  // The first call starts once the page can hear about it.
  useEffect(() => {
    const live = new WebSocket(`ws://${location.host}/live`);
    const first = () => void begin();
    const gone = () => setProblem("gone");
    live.addEventListener("open", first);
    live.addEventListener("message", (event) => setSnapshot(JSON.parse(event.data as string) as Snapshot));
    live.addEventListener("close", gone);
    return () => {
      live.removeEventListener("open", first);
      live.removeEventListener("close", gone);
      live.close();
    };
  }, [begin]);

  const start = useCallback(() => {
    if (busy.current) return;
    setCall(undefined);
    setProblem(undefined);
    void begin();
  }, [begin]);

  const setWifi = useCallback((who: Who, on: boolean) => {
    post("/api/wifi", { who, on }).catch((error: unknown) => console.error(error));
  }, []);

  return {
    call,
    // The one for this page's call. Another tab may have started one since.
    snapshot: call && snapshot?.id === call.id ? snapshot : undefined,
    replaced: !!call && !!snapshot && snapshot.id !== call.id,
    problem,
    start,
    setWifi,
  };
}
