import { useCallback, useEffect, useRef, useState } from "react";
import type { Lines, LinkState, Outcome, Person, SeatView, Seated, Someone } from "../../../shared/protocol";
import type { Receipt } from "../../../shared/receipt";
import { holdBack } from "../route";
import { socket } from "../socket";
import { playHangUp } from "../sound";
import { clearSeat, loadLeaving, loadReceipt, loadSeat, newSeatKey, saveName, saveReceipt, saveSeat } from "../storage";
import { leaveCall, onLeft } from "./leaving";

export type CallState =
  | { screen: "loading" }
  /** Someone's call that this phone can answer, or join once others are talking. */
  | { screen: "incoming"; kind: "ringing" | "live"; people: Someone[] }
  /** `lines` is new each time the server gives this phone its seat again. */
  | { screen: "seat"; view: SeatView; link: string; startedAt: number; lines?: Lines }
  /** "leaving" is after your own hang-up, while the server hasn't answered. */
  | { screen: "over"; reason: Outcome | "full" | "unknown" | "leaving" }
  /** A friend you rang didn't pick up. */
  | { screen: "unanswered"; friend: Person }
  | { screen: "receipt"; receipt: Receipt };

/** This phone's side of one call, kept up to date by the server. */
export function useCall(id: string) {
  const [state, setState] = useState<CallState>(() => {
    const receipt = loadReceipt(id);
    if (receipt) return { screen: "receipt", receipt };
    return loadLeaving(id) ? { screen: "over", reason: "leaving" } : { screen: "loading" };
  });

  // Who this call rang, if it was a call to a friend.
  const rang = useRef<Person>(undefined);

  const finish = useCallback(
    (reason: Outcome | "full" | "unknown") => {
      clearSeat(id);
      if (reason === "missed" && rang.current) return setState({ screen: "unanswered", friend: rang.current });
      setState({ screen: "over", reason });
    },
    [id],
  );

  const showReceipt = useCallback(
    (receipt: Receipt) => {
      clearSeat(id);
      saveReceipt(id, receipt);
      setState({ screen: "receipt", receipt });
    },
    [id],
  );

  const showView = useCallback(
    (view: SeatView, link?: string, lines?: Lines) => {
      // Once you've hung up, only the answer to that counts.
      if (loadLeaving(id)) return;
      if (view.calling) rang.current = view.calling;
      if (view.phase !== "ringing" && view.phase !== "live") {
        return view.receipt ? showReceipt(view.receipt) : finish(view.phase);
      }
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
    [id, finish, showReceipt],
  );

  const showLink = useCallback(
    (link: LinkState) => {
      if (loadLeaving(id)) return;
      if ("people" in link) setState({ screen: "incoming", kind: link.kind, people: link.people });
      else finish(link.kind);
    },
    [id, finish],
  );

  const live = state.screen === "seat" && state.view.phase === "live";

  // Everyone hears a live call end, and whoever leaves early hears it for themselves.
  const wasLive = useRef(false);
  useEffect(() => {
    if (wasLive.current && !live) playHangUp();
    wasLive.current = live;
  }, [live]);

  const hangUp = useCallback(() => {
    // The call screen goes at once, and the receipt follows.
    if (!leaveCall(id)) return finish("ended");
    setState({ screen: "over", reason: "leaving" });
  }, [id, finish]);

  // Back during a call hangs up like End call, so the receipt still shows.
  useEffect(() => (live ? holdBack(hangUp) : undefined), [live, hangUp]);

  useEffect(() => {
    const stop = onLeft(id, (receipt) => (receipt ? showReceipt(receipt) : finish("ended")));
    // A reload leaves the hang-up still to be sent.
    if (loadLeaving(id)) leaveCall(id);
    return stop;
  }, [id, showReceipt, finish]);

  const takeSeat = useCallback(({ view, link, lines }: Seated) => showView(view, link, lines), [showView]);

  useEffect(() => {
    // Runs again after every reconnect, since the server forgets which phone was which.
    const join = () => {
      // This phone has its receipt, or is still waiting to hear that it hung up.
      if (loadReceipt(id) || loadLeaving(id)) return;
      const key = loadSeat(id);
      if (!key) return socket.emit("open", id, showLink);
      socket.emit("rejoin", id, key, (seat) => {
        if (loadLeaving(id)) return;
        if (seat && "receipt" in seat) return showReceipt(seat.receipt);
        if (seat) return takeSeat(seat);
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
  }, [id, showView, takeSeat, showLink, showReceipt]);

  return {
    state,
    /** Shows the call straight away, so the keyboard can open within the same tap. */
    answer(name: string) {
      if (state.screen !== "incoming") return;
      if (name.trim()) saveName(name.trim());
      const view: SeatView = {
        phase: "live",
        myName: name.trim() || "Friend",
        others: state.people,
        // The server's answer has the real number.
        room: 0,
        elapsed: 0,
      };
      // Saved before sending, so this phone can take its seat back if the reply is lost.
      const key = newSeatKey();
      saveSeat(id, key);
      showView(view, location.href);
      socket.emit("answer", id, name, key, (seated) => {
        if (seated) return takeSeat(seated);
        clearSeat(id);
        socket.emit("open", id, showLink);
      });
    },
    decline: (name: string) => socket.emit("decline", id, name),
    hangUp,
    rename(name: string) {
      saveName(name);
      socket.emit("name", id, loadSeat(id) ?? "", name);
    },
    /** Done with the receipt. */
    dismiss: () => saveReceipt(id, null),
  };
}
