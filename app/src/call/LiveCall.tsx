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
import { useArrivals } from "./useArrivals";
import { useBuzz } from "./useBuzz";
import { useMyLine, useTheirLines } from "./useLines";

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
  const { others } = view;
  const group = others.length > 1;
  const connected = useConnected();
  const { lineOf, typing, receive, restore: restoreTheirs } = useTheirLines();
  const mine = useMyLine(sendLine);
  const { restore: restoreMine } = mine;
  const { buzzers, shaking, sent, buzz } = useBuzz(others);
  const { news, joined } = useArrivals(others);

  useEffect(() => {
    socket.on("line", receive);
    return () => void socket.off("line", receive);
  }, [receive]);

  useEffect(() => {
    if (!lines) return;
    restoreTheirs(lines.others);
    restoreMine(lines.mine, lines.tally);
  }, [lines, restoreTheirs, restoreMine]);

  const friends = others.map(({ seat, name, here }) => {
    let status;
    if (!here) status = "Reconnecting…";
    else if (buzzers.has(seat)) status = "Buzzed you!";
    else if (group && joined.has(seat)) status = "Just joined";
    return { seat, name, here, status, line: lineOf(seat), typing: typing.has(seat) };
  });

  // In a group each friend's row has its own status, and this is the call's.
  const words = connected ? news || (group ? undefined : friends[0]?.status) : "You're offline. Reconnecting…";

  return (
    <CallScreen
      friends={friends}
      mine={mine}
      myName={view.myName}
      onRename={onRename}
      status={
        words ? (
          <Text type="supporting" maxLines={1}>
            {words}
          </Text>
        ) : (
          <Timer format="clock" startTime={startedAt} />
        )
      }
      action={
        <RoundButton
          label={group ? "Leave call" : "End call"}
          size={44}
          tone="red"
          icon={<Icon icon={HangUpIcon} size="md" />}
          onClick={onHangUp}
        />
      }
      myAction={
        <BuzzButton sent={sent} unreachable={!connected || others.every((person) => !person.here)} onClick={buzz} />
      }
      shaking={shaking}
      inputRef={inputRef}
    />
  );
}
