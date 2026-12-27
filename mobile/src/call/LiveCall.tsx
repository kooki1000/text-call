import { useCallback, useEffect, useState } from "react";
import type { Lines, SeatView } from "../../../shared/protocol";
import { sendLine, socket, useConnected } from "../lib/socket";
import { useColors } from "../theme";
import { AddPersonIcon, HangUpIcon } from "../ui/icons";
import { RoundButton } from "../ui/RoundButton";
import { AddPeople } from "./AddPeople";
import { BuzzButton } from "./BuzzButton";
import { CallScreen } from "./CallScreen";
import { useArrivals } from "./useArrivals";
import { useBuzz } from "./useBuzz";
import { useClock } from "./useClock";
import { useMyLine, useTheirLines } from "./useLines";

interface Props {
  view: SeatView;
  link: string;
  startedAt: number;
  lines?: Lines;
  onHangUp: () => void;
  onRename: (name: string) => void;
}

/** A call that has been answered. */
export function LiveCall({ view, link, startedAt, lines, onHangUp, onRename }: Props) {
  const { others, room } = view;
  const colors = useColors();
  const group = others.length > 1;
  const connected = useConnected();
  const clock = useClock(startedAt);
  const { lineOf, typing, receive, restore: restoreTheirs } = useTheirLines();
  const mine = useMyLine(sendLine);
  const { restore: restoreMine } = mine;
  const { buzzers, shaking, sent, buzz } = useBuzz(others);
  const { news, joined } = useArrivals(others);

  const [adding, setAdding] = useState(false);
  const stopAdding = useCallback(() => setAdding(false), []);
  // Closed for good once the last place goes, so it doesn't come back when someone leaves.
  if (adding && room <= 0) setAdding(false);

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
    <>
      <CallScreen
        friends={friends}
        mine={mine}
        myName={view.myName}
        onRename={onRename}
        status={words || clock}
        action={
          <>
            {room > 0 && (
              <RoundButton
                label="Add people"
                size={44}
                tone="grey"
                icon={<AddPersonIcon color={colors.text} />}
                onPress={() => setAdding(true)}
              />
            )}
            <RoundButton
              label={group ? "Leave call" : "End call"}
              size={44}
              tone="red"
              icon={<HangUpIcon color="#FFFFFF" size={20} />}
              onPress={onHangUp}
            />
          </>
        }
        myAction={
          <BuzzButton sent={sent} unreachable={!connected || others.every((person) => !person.here)} onPress={buzz} />
        }
        shaking={shaking}
      />
      <AddPeople link={link} room={room} isOpen={adding} onClose={stopAdding} />
    </>
  );
}
