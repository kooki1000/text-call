import { useLocation } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { advance, startAnswering, withLink, type CallKeys } from "../../../shared/exchange";
import { cleanName, isSecret } from "../../../shared/protocol";
import type {
  Lines,
  LinkState,
  Outcome,
  Person,
  Ring,
  SeatView,
  SealedReceipt,
  Seated,
  Someone,
} from "../../../shared/protocol";
import type { Receipt } from "../../../shared/receipt";
import { holdBack } from "../route";
import { socket } from "../socket";
import { playHangUp } from "../sound";
import {
  clearSeat,
  loadCallName,
  loadKeys,
  loadLeaving,
  loadReceipt,
  loadSeat,
  newSeatKey,
  randomBytes,
  saveCallName,
  saveKeys,
  saveName,
  saveReceipt,
  saveSeat,
} from "../storage";
import { leaveCall, onLeft } from "./leaving";
import { readReceipt } from "./lock";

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

  // The ref is for the server's messages, which can come faster than renders.
  const [keys, setKeys] = useState(() => loadKeys(id));
  const held = useRef(keys);
  const keep = useCallback(
    (next: CallKeys | undefined) => {
      held.current = next;
      saveKeys(id, next);
      setKeys(next);
    },
    [id],
  );

  // A call link carries the secret after its #, which never reaches the server.
  const hash = useLocation({ select: (location) => location.hash });
  useEffect(() => {
    if (!isSecret(hash) || loadReceipt(id)) return;
    const next = withLink(held.current, hash);
    if (next !== held.current) keep(next);
  }, [id, hash, keep]);

  const finish = useCallback(
    (reason: Outcome | "full" | "unknown") => {
      clearSeat(id);
      saveKeys(id, undefined);
      if (reason === "missed" && rang.current) return setState({ screen: "unanswered", friend: rang.current });
      setState({ screen: "over", reason });
    },
    [id],
  );

  const showReceipt = useCallback(
    (receipt: Receipt) => {
      clearSeat(id);
      saveKeys(id, undefined);
      saveReceipt(id, receipt);
      setState({ screen: "receipt", receipt });
    },
    [id],
  );

  const unseal = useCallback((receipt: SealedReceipt) => showReceipt(readReceipt(id, receipt)), [id, showReceipt]);

  const showView = useCallback(
    (view: SeatView, link?: string, lines?: Lines) => {
      // Once you've hung up, only the answer to that counts.
      if (loadLeaving(id)) return;
      if (view.calling) rang.current = view.calling;
      if (view.phase !== "ringing" && view.phase !== "live") {
        return view.receipt ? unseal(view.receipt) : finish(view.phase);
      }
      // A call to a friend: take in the other phone's half, and send ours.
      if (view.exchange && held.current) {
        const next = advance(held.current, id, view.exchange, randomBytes);
        if (next.keys !== held.current) keep(next.keys);
        if (next.reveal) socket.emit("reveal", id, loadSeat(id) ?? "", next.reveal);
      }
      setState((previous) => {
        const seat = previous.screen === "seat" ? previous : undefined;
        return {
          screen: "seat",
          // Your name as this phone has it, whatever the server says.
          view: { ...view, myName: loadCallName(id) ?? view.myName },
          link: link ?? seat?.link ?? "",
          startedAt: Date.now() - view.elapsed,
          lines: lines ?? seat?.lines,
        };
      });
    },
    [id, finish, unseal, keep],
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
        if (seat && "receipt" in seat) return unseal(seat.receipt);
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
  }, [id, showView, takeSeat, showLink, unseal]);

  return {
    state,
    keys,
    /**
     * Shows the call straight away, so the keyboard can open within the same tap.
     * `ring` is set when a friend is ringing, and starts this phone's half of agreeing on a secret.
     */
    answer(name: string, ring?: Ring) {
      if (state.screen !== "incoming") return;
      let publicKey: string | null = null;
      const mine = ring ? startAnswering(ring.commit, randomBytes, held.current, ring.from.name) : null;
      if (mine) {
        keep(mine.keys);
        publicKey = mine.publicKey;
      }
      if (name.trim()) saveName(name.trim());
      // The same as the server will make of it.
      const myName = cleanName(name) || "Friend";
      const view: SeatView = {
        phase: "live",
        myName,
        others: state.people,
        // The server's answer has the real number.
        room: 0,
        elapsed: 0,
      };
      // Saved before sending, so this phone can take its seat back if the reply is lost.
      const key = newSeatKey();
      saveSeat(id, key);
      saveCallName(id, myName);
      showView(view, location.origin + location.pathname);
      socket.emit("answer", id, name, key, publicKey, (seated) => {
        if (seated) return takeSeat(seated);
        clearSeat(id);
        if (publicKey) keep(undefined);
        socket.emit("open", id, showLink);
      });
    },
    decline: (name: string) => socket.emit("decline", id, name),
    hangUp,
    rename(name: string) {
      saveName(name);
      saveCallName(id, name);
      socket.emit("name", id, loadSeat(id) ?? "", name);
      // Yours changes at once, and goes out with your line, even while offline.
      setState((previous) =>
        previous.screen === "seat" ? { ...previous, view: { ...previous.view, myName: name } } : previous,
      );
    },
    /** Done with the receipt. */
    dismiss: () => saveReceipt(id, null),
  };
}
