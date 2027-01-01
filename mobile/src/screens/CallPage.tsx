import { router } from "expo-router";
import { useEffect, useEffectEvent, useState } from "react";
import { BackHandler } from "react-native";
import { LiveCall } from "../call/LiveCall";
import { useCall } from "../call/useCall";
import { useCallOver } from "../call/useRingingScreen";
import { useStartCall } from "../call/useStartCall";
import { useRings } from "../lib/friends";
import { loadName } from "../lib/storage";
import { Screen } from "../ui/Screen";
import { Calling } from "./Calling";
import { Incoming } from "./Incoming";
import { Over } from "./Over";
import { ReceiptScreen } from "./ReceiptScreen";
import { NoAnswer, Offline } from "./Unanswered";
import { Waiting } from "./Waiting";

/** Back to the screen the call came from, or Home if a link opened the app. */
const home = () => (router.canDismiss() ? router.dismiss() : router.replace("/"));

/** Whatever a call link shows this phone right now. */
export function CallPage({ id }: { id: string }) {
  const { state, keys, answer, decline, hangUp, rename, dismiss } = useCall(id);
  const { calling, byLink, friend: ring } = useStartCall();
  /** Calling again found them gone. */
  const [offline, setOffline] = useState(false);

  // Whether this call is a friend ringing you, which stays so once it stops.
  const incoming = useRings().find((each) => each.id === id);
  const rings = incoming !== undefined;
  const [friendRang, setFriendRang] = useState(rings);
  if (rings && !friendRang) setFriendRang(true);
  const secret = keys?.state === "ready" ? keys.secret : undefined;
  // A link whose end was cut off on the way. Nothing in the call could be read or sent.
  const incomplete = state.screen === "incoming" && !secret && !friendRang;
  // It stopped while still on the screen to answer it, as when you answer on another of your devices.
  const stopped = friendRang && !rings && state.screen === "incoming";
  useEffect(() => {
    if (stopped) home();
  }, [stopped]);

  // A friend can ring through a finished call. The receipt is kept to come back to,
  // so after a hang-up they wait until it has arrived.
  const nothingLeft =
    incomplete || state.screen === "unanswered" || (state.screen === "over" && state.reason !== "leaving");
  useCallOver(state.screen === "receipt" ? "push" : nothingLeft ? "replace" : undefined);

  const done = () => {
    dismiss();
    home();
  };
  const cancel = () => {
    hangUp();
    home();
  };

  // Android's Back hangs up, as the browser's does on the website.
  const onBack = useEffectEvent(() => {
    if (state.screen === "receipt") done();
    else if (state.screen !== "seat") home();
    else if (state.view.phase === "ringing") cancel();
    else hangUp();
    return true;
  });
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => onBack());
    return () => listener.remove();
  }, []);

  if (state.screen === "loading") return <Screen />;
  if (state.screen === "unanswered") {
    const { friend } = state;
    const link = () => byLink(loadName() || "Friend", true);
    if (offline) return <Offline friend={friend} busy={calling} onLink={link} onDone={home} />;
    return (
      <NoAnswer
        friend={friend}
        busy={calling}
        onAgain={() =>
          void ring(friend.username, true).then((why) => {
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
  if (state.screen === "receipt") return <ReceiptScreen receipt={state.receipt} onDone={done} />;
  if (state.screen === "incoming") {
    if (incomplete) return <Over reason="incomplete" onHome={home} />;
    return (
      <Incoming
        known={friendRang}
        kind={state.kind}
        people={state.people}
        onAnswer={(name) => answer(name, incoming?.commit)}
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
      onHangUp={hangUp}
      onRename={rename}
    />
  );
}
