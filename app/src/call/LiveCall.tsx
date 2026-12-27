import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { Timer } from "@astryxdesign/core/Timer";
import { useEffect, type RefObject } from "react";
import type { Lines, SeatView } from "../../../shared/protocol";
import { sendLine, socket, useConnected } from "../socket";
import { HangUpIcon } from "../ui/icons";
import { RoundButton } from "../ui/RoundButton";
import { BuzzButton } from "./BuzzButton";
import { CallScreen } from "./CallScreen";
import { useBuzz } from "./useBuzz";
import { useMyLine, useTheirLine } from "./useLines";

interface Props {
  view: SeatView;
  startedAt: number;
  lines?: Lines;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onHangUp: () => void;
  onRename: (name: string) => void;
}

/** A call that has been answered. */
export function LiveCall({ view, startedAt, lines, inputRef, onHangUp, onRename }: Props) {
  const connected = useConnected();
  const theirs = useTheirLine();
  const mine = useMyLine(sendLine);
  const { buzzed, sent, buzz } = useBuzz(view.theirName);
  const { receive, restore: restoreTheirs } = theirs;
  const { restore: restoreMine } = mine;

  useEffect(() => {
    socket.on("line", receive);
    return () => void socket.off("line", receive);
  }, [receive]);

  useEffect(() => {
    if (!lines) return;
    restoreTheirs(lines.theirs);
    restoreMine(lines.mine, lines.tally);
  }, [lines, restoreTheirs, restoreMine]);

  let status = <Timer format="clock" startTime={startedAt} />;
  if (!connected) status = <Text type="supporting">You're offline. Reconnecting…</Text>;
  else if (!view.theyAreHere) status = <Text type="supporting">Reconnecting…</Text>;
  else if (buzzed) status = <Text type="supporting">Buzzed you!</Text>;

  return (
    <CallScreen
      friend={{ name: view.theirName, line: theirs.line, typing: theirs.typing }}
      mine={mine}
      myName={view.myName}
      onRename={onRename}
      status={status}
      action={
        <RoundButton
          label="End call"
          size={44}
          tone="red"
          icon={<Icon icon={HangUpIcon} size="md" />}
          onClick={onHangUp}
        />
      }
      myAction={<BuzzButton sent={sent} unreachable={!connected || !view.theyAreHere} onClick={buzz} />}
      shaking={buzzed}
      inputRef={inputRef}
    />
  );
}
