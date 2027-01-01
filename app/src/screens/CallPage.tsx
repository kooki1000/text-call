import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LiveCall } from "../call/LiveCall";
import { useStartCall } from "../call/start";
import { useCall } from "../call/useCall";
import { useRingingScreen } from "../call/useRingingScreen";
import { useRinging } from "../socket";
import { loadName } from "../storage";
import { Screen } from "../ui/Screen";
import { Calling } from "./Calling";
import { Incoming } from "./Incoming";
import { Over } from "./Over";
import { ReceiptScreen } from "./ReceiptScreen";
import { NoAnswer, Offline } from "./Unanswered";
import { Waiting } from "./Waiting";

/** Whatever a call link shows this phone right now. */
export function CallPage({ id }: { id: string }) {
  const navigate = useNavigate();
  const { state, keys, answer, decline, hangUp, rename, dismiss } = useCall(id);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const { history } = useRouter();
  // A friend's call that covered a receipt goes back to it instead of home.
  const [overReceipt] = useState(() => history.location.state.overReceipt === true);
  const home = () => (overReceipt ? history.back() : void navigate({ to: "/call" }));
  const { startLink, startFriend } = useStartCall();
  const [offline, setOffline] = useState(false);

  // Whether this call is a friend ringing you, which stays so once it stops.
  const ring = useRinging().find((each) => each.id === id);
  const ringing = ring !== undefined;
  const [friendRang, setFriendRang] = useState(ringing);
  if (ringing && !friendRang) setFriendRang(true);
  const secret = keys?.state === "ready" ? keys.secret : undefined;
  // A link whose end was cut off on the way. Nothing in the call could be read or sent.
  const incomplete = state.screen === "incoming" && !secret && !friendRang;
  // It stopped while still on the screen to answer it: answered on another of your devices, or given up.
  const stopped = friendRang && !ringing && state.screen === "incoming";
  useEffect(() => {
    if (!stopped) return;
    if (overReceipt) history.back();
    else void navigate({ to: "/call", replace: true });
  }, [stopped, overReceipt, history, navigate]);

  // Once this call is over, a friend's can take the screen. Before then it's busy.
  const done =
    incomplete ||
    state.screen === "unanswered" ||
    state.screen === "receipt" ||
    (state.screen === "over" && state.reason !== "leaving");
  useRingingScreen(!done, id, state.screen === "receipt");

  if (state.screen === "loading") return <Screen />;
  if (state.screen === "unanswered") {
    const { friend } = state;
    const link = () => startLink(loadName() || "Friend");
    if (offline) return <Offline friend={friend} onLink={link} onDone={home} />;
    return (
      <NoAnswer
        friend={friend}
        onAgain={() =>
          void startFriend(friend.username).then((why) => {
            if (why === "offline") setOffline(true);
            // Not friends any more, or no connection. The list says which.
            if (why === "failed") home();
          })
        }
        onLink={link}
        onDone={home}
      />
    );
  }
  if (state.screen === "over") return <Over reason={state.reason} onHome={home} />;
  if (state.screen === "receipt") {
    return (
      <ReceiptScreen
        receipt={state.receipt}
        onDone={() => {
          dismiss();
          home();
        }}
      />
    );
  }
  if (state.screen === "incoming") {
    if (incomplete) return <Over reason="incomplete" onHome={home} />;
    return (
      <Incoming
        known={friendRang}
        kind={state.kind}
        people={state.people}
        onAnswer={(name) => {
          // An iPhone only opens the keyboard if the field takes focus within the tap.
          flushSync(() => answer(name, ring?.commit));
          textarea.current?.focus();
        }}
        onDecline={(name) => {
          decline(name);
          home();
        }}
      />
    );
  }
  // The server's link ends before the secret, which only the phones have.
  const link = secret ? `${state.link}#${secret}` : state.link;
  if (state.view.phase === "ringing") {
    const cancel = () => {
      hangUp();
      home();
    };
    if (state.view.calling) return <Calling friend={state.view.calling} onCancel={cancel} />;
    return <Waiting link={link} declinedBy={state.view.declinedBy} onCancel={cancel} />;
  }
  return (
    <LiveCall
      id={id}
      view={state.view}
      keys={keys}
      link={link}
      startedAt={state.startedAt}
      lines={state.lines}
      inputRef={textarea}
      onHangUp={hangUp}
      onRename={rename}
    />
  );
}
