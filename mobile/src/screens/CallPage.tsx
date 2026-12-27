import { router } from "expo-router";
import { useEffect, useEffectEvent } from "react";
import { BackHandler } from "react-native";
import { LiveCall } from "../call/LiveCall";
import { useCall } from "../call/useCall";
import { Screen } from "../ui/Screen";
import { Incoming } from "./Incoming";
import { Over } from "./Over";
import { ReceiptScreen } from "./ReceiptScreen";
import { Waiting } from "./Waiting";

/** Back to the screen the call came from, or Home if a link opened the app. */
const home = () => (router.canDismiss() ? router.dismiss() : router.replace("/"));

/** Whatever a call link shows this phone right now. */
export function CallPage({ id }: { id: string }) {
  const { state, answer, decline, hangUp, rename, dismiss } = useCall(id);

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
  if (state.screen === "over") return <Over reason={state.reason} onHome={home} />;
  if (state.screen === "receipt") return <ReceiptScreen receipt={state.receipt} onDone={done} />;
  if (state.screen === "incoming") {
    return (
      <Incoming
        kind={state.kind}
        people={state.people}
        onAnswer={answer}
        onDecline={(name) => {
          decline(name);
          home();
        }}
      />
    );
  }
  if (state.view.phase === "ringing") {
    return <Waiting link={state.link} declinedBy={state.view.declinedBy} onCancel={cancel} />;
  }
  return (
    <LiveCall
      view={state.view}
      link={state.link}
      startedAt={state.startedAt}
      lines={state.lines}
      onHangUp={hangUp}
      onRename={rename}
    />
  );
}
