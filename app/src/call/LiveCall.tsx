import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { Timer } from "@astryxdesign/core/Timer";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { CallKeys } from "../../../shared/exchange";
import { emptyLine, type LineState, type Lines, type SeatView } from "../../../shared/protocol";
import { emptyTally, type Tally } from "../../../shared/receipt";
import type { Lock } from "../../../shared/seal";
import { sendLine, socket, useConnected } from "../socket";
import { AddPersonIcon, HangUpIcon } from "../ui/icons";
import { RoundButton } from "../ui/RoundButton";
import { AddPeople } from "./AddPeople";
import { BuzzButton } from "./BuzzButton";
import { CallScreen } from "./CallScreen";
import { Encryption } from "./Encryption";
import { useArrivals } from "./useArrivals";
import { useBuzz } from "./useBuzz";
import { lockFor } from "./lock";
import { useMyLine, useTheirLines } from "./useLines";

interface Props {
  id: string;
  view: SeatView;
  /** What locks the words, once this phone has it. */
  keys?: CallKeys;
  link: string;
  startedAt: number;
  lines?: Lines;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onHangUp: () => void;
  onRename: (name: string) => void;
}

/** A call that has been answered. */
export function LiveCall({ id, view, keys, link, startedAt, lines, inputRef, onHangUp, onRename }: Props) {
  const { others, room, seat: mySeat } = view;
  const group = others.length > 1;
  const connected = useConnected();
  const secret = keys?.state === "ready" ? keys.secret : undefined;
  const lock = useMemo(() => (secret ? lockFor(id, secret) : undefined), [id, secret]);

  // A line typed before the lock is here, or the seat is known, goes once they are.
  const sealer = useRef<{ lock: Lock; seat: number }>(undefined);
  useEffect(() => {
    sealer.current = lock && mySeat !== undefined ? { lock, seat: mySeat } : undefined;
  }, [lock, mySeat]);
  const [send] = useState(() => (line: LineState, tally: Tally, seq: number) => {
    const at = sealer.current;
    if (at) sendLine(at.lock.seal(at.seat, seq, line, tally));
  });

  const { lineOf, typing, unreadable, receive, restore: restoreTheirs } = useTheirLines(lock);
  const mine = useMyLine(send);
  const { restore: restoreMine } = mine;
  const { buzzers, shaking, sent, buzz } = useBuzz(others);
  const { news, joined } = useArrivals(others);

  const [explaining, setExplaining] = useState(false);
  const stopExplaining = useCallback(() => setExplaining(false), []);
  // The two phones that agreed on the secret are the caller's, in seat 0, and the friend's, who answered next.
  const emoji = keys?.state === "ready" ? keys.emoji : undefined;
  const partner = others.find((other) => other.seat === (mySeat === 0 ? 1 : 0));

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
    if (!lock || mySeat === undefined) return;
    const saved = lines.mine && lock.open(mySeat, lines.mine);
    restoreMine(saved?.line ?? emptyLine, saved?.tally ?? emptyTally, lines.mine?.seq ?? 0);
  }, [lines, lock, mySeat, restoreTheirs, restoreMine]);

  const friends = others.map(({ seat, name, here }) => {
    let status;
    if (!here) status = "Reconnecting…";
    else if (unreadable.has(seat)) status = "Can’t unlock their words";
    else if (buzzers.has(seat)) status = "Buzzed you!";
    else if (group && joined.has(seat)) status = "Just joined";
    return { seat, name, here, status, line: lineOf(seat), typing: typing.has(seat) };
  });

  // Without the secret nothing can be sent. A friend's phone waits for the caller's half of it.
  const caller = others.find((other) => other.seat === 0);
  let trouble;
  if (keys?.state === "answering") trouble = caller && !caller.here ? `Waiting for ${caller.name}’s phone…` : undefined;
  else if (!secret) trouble = "Can’t lock this call";

  // In a group each friend's row has its own status, and this is the call's.
  const words = connected
    ? trouble || news || (group ? undefined : friends[0]?.status)
    : "You're offline. Reconnecting…";

  return (
    <>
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
        onLock={secret ? () => setExplaining(true) : undefined}
        action={
          <>
            {room > 0 && secret && (
              <RoundButton
                label="Add people"
                size={44}
                tone="grey"
                icon={<Icon icon={AddPersonIcon} size="md" />}
                onClick={() => setAdding(true)}
              />
            )}
            <RoundButton
              label={group ? "Leave call" : "End call"}
              size={44}
              tone="red"
              icon={<Icon icon={HangUpIcon} size="md" />}
              onClick={onHangUp}
            />
          </>
        }
        myAction={
          <BuzzButton sent={sent} unreachable={!connected || others.every((person) => !person.here)} onClick={buzz} />
        }
        shaking={shaking}
        inputRef={inputRef}
      />
      {/* Outside the call screen, which keeps taps from moving focus. */}
      <AddPeople link={link} room={room} isOpen={adding} onClose={stopAdding} />
      <Encryption
        check={emoji && partner && { emoji, name: partner.name }}
        isOpen={explaining}
        onClose={stopExplaining}
      />
    </>
  );
}
