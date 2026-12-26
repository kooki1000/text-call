import { useCallback, useEffect, useState } from "react";
import type { Lines, LinkState, Outcome, SeatView } from "../../../shared/protocol";
import { socket } from "../socket";
import { clearSeat, loadSeat, newSeatKey, saveName, saveSeat } from "../storage";

export type CallState =
  | { screen: "loading" }
  | { screen: "incoming"; callerName: string }
  /** `lines` is new each time the server gives this phone its seat again. */
  | { screen: "seat"; view: SeatView; link: string; startedAt: number; lines?: Lines }
  | { screen: "over"; reason: Outcome | "full" | "unknown" };

/** This phone's side of one call, kept up to date by the server. */
export function useCall(id: string) {
  const [state, setState] = useState<CallState>({ screen: "loading" });

  const finish = useCallback(
    (reason: Outcome | "full" | "unknown") => {
      clearSeat(id);
      setState({ screen: "over", reason });
    },
    [id],
  );

  const showView = useCallback(
    (view: SeatView, link?: string, lines?: Lines) => {
      if (view.phase !== "ringing" && view.phase !== "live") return finish(view.phase);
      setState((previous) => {
        const seat = previous.screen === "seat" ? previous : undefined;
        return {
          screen: "seat",
          view,
          link: link ?? seat?.link ?? "",
          startedAt: Date.now() - view.elapsed,
          lines: lines ?? seat?.lines,
        };
      });
    },
    [finish],
  );

  const showLink = useCallback(
    (link: LinkState) => {
      if (link.kind === "ringing") setState({ screen: "incoming", callerName: link.callerName });
      else finish(link.kind);
    },
    [finish],
  );

  useEffect(() => {
    // Runs again after every reconnect, since the server forgets which phone was which.
    const join = () => {
      const key = loadSeat(id);
      if (!key) return socket.emit("open", id, showLink);
      socket.emit("rejoin", id, key, (seat) => {
        if (seat) return showView(seat.view, seat.link, seat.lines);
        clearSeat(id);
        socket.emit("open", id, showLink);
      });
    };
    const onCall = (view: SeatView) => showView(view);
    // Changes to a link only matter to a phone that has no seat in the call.
    const onLink = (link: LinkState) => {
      if (!loadSeat(id)) showLink(link);
    };
    socket.on("connect", join);
    socket.on("call", onCall);
    socket.on("link", onLink);
    if (socket.connected) join();
    return () => {
      socket.off("connect", join);
      socket.off("call", onCall);
      socket.off("link", onLink);
    };
  }, [id, showView, showLink]);

  return {
    state,
    /** Shows the call straight away, so the keyboard can open within the same tap. */
    answer(name: string) {
      if (state.screen !== "incoming") return;
      if (name.trim()) saveName(name.trim());
      const view: SeatView = {
        phase: "live",
        myName: name.trim() || "Friend",
        theirName: state.callerName,
        theyAreHere: true,
        elapsed: 0,
      };
      // Saved before sending, so this phone can take its seat back if the reply is lost.
      const key = newSeatKey();
      saveSeat(id, key);
      showView(view);
      socket.emit("answer", id, name, key, (answered) => {
        if (answered) return showView(answered);
        clearSeat(id);
        socket.emit("open", id, showLink);
      });
    },
    decline: () => socket.emit("decline", id),
    hangUp() {
      socket.emit("hangUp", id, loadSeat(id) ?? "");
      finish("ended");
    },
    rename(name: string) {
      saveName(name);
      socket.emit("name", id, loadSeat(id) ?? "", name);
    },
  };
}
