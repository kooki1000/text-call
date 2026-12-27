import { useNavigate } from "@tanstack/react-router";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { LiveCall } from "../call/LiveCall";
import { useCall } from "../call/useCall";
import { Screen } from "../ui/Screen";
import { Incoming } from "./Incoming";
import { Over } from "./Over";
import { ReceiptScreen } from "./ReceiptScreen";
import { Waiting } from "./Waiting";

/** Whatever a call link shows this phone right now. */
export function CallPage({ id }: { id: string }) {
  const navigate = useNavigate();
  const { state, answer, decline, hangUp, rename, dismiss } = useCall(id);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const home = () => void navigate({ to: "/call" });

  if (state.screen === "loading") return <Screen />;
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
    return (
      <Incoming
        kind={state.kind}
        people={state.people}
        onAnswer={(name) => {
          // An iPhone only opens the keyboard if the field takes focus within the tap.
          flushSync(() => answer(name));
          textarea.current?.focus();
        }}
        onDecline={(name) => {
          decline(name);
          home();
        }}
      />
    );
  }
  if (state.view.phase === "ringing") {
    return (
      <Waiting
        link={state.link}
        declinedBy={state.view.declinedBy}
        onCancel={() => {
          hangUp();
          home();
        }}
      />
    );
  }
  return (
    <LiveCall
      view={state.view}
      link={state.link}
      startedAt={state.startedAt}
      lines={state.lines}
      inputRef={textarea}
      onHangUp={hangUp}
      onRename={rename}
    />
  );
}
