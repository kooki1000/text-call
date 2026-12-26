import { Icon } from "@astryxdesign/core/Icon";
import { Timer } from "@astryxdesign/core/Timer";
import { useEffect, type RefObject } from "react";
import type { SeatView } from "../../../shared/protocol";
import { sendLine, socket } from "../socket";
import { saveName } from "../storage";
import { HangUpIcon } from "../ui/icons";
import { RoundButton } from "../ui/RoundButton";
import { CallScreen } from "./CallScreen";
import { useMyLine, useTheirLine } from "./useLines";

interface Props {
  view: SeatView;
  startedAt: number;
  joins: number;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onHangUp: () => void;
}

/** A call that has been answered. */
export function LiveCall({ view, startedAt, joins, inputRef, onHangUp }: Props) {
  const theirs = useTheirLine();
  const mine = useMyLine(sendLine);
  const { receive } = theirs;
  const { resend } = mine;

  useEffect(() => {
    socket.on("line", receive);
    return () => void socket.off("line", receive);
  }, [receive]);

  // A line typed while this phone was disconnected still has to arrive.
  useEffect(() => {
    if (joins > 0) resend();
  }, [joins, resend]);

  return (
    <CallScreen
      friend={{ name: view.theirName, line: theirs.line, typing: theirs.typing }}
      mine={mine}
      myName={view.myName}
      onRename={(name) => {
        saveName(name);
        socket.emit("name", name);
      }}
      status={<Timer format="clock" startTime={startedAt} />}
      action={
        <RoundButton label="End call" size={44} tone="red" icon={<Icon icon={HangUpIcon} />} onClick={onHangUp} />
      }
      inputRef={inputRef}
    />
  );
}
