import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import type { Friends, Person } from "../../../shared/protocol";
import { useLongPress } from "../lib/useLongPress";
import { socket } from "../socket";
import { CloseIcon, PhoneIcon } from "../ui/icons";

type Friend = Friends["friends"][number];

interface Props {
  list: Friends;
  onCall: (friend: Friend) => void;
  onRemove: (friend: Person) => void;
}

/** Requests to answer, friends by whether they're here, and requests you've sent. */
export function FriendList({ list, onCall, onRemove }: Props) {
  const online = list.friends.filter((friend) => friend.online);
  const offline = list.friends.filter((friend) => !friend.online);
  const rows = (friends: Friend[]) =>
    friends.map((friend) => <FriendRow key={friend.username} friend={friend} onCall={onCall} onRemove={onRemove} />);

  return (
    <>
      {list.requests.length > 0 && (
        <Group label="Friend requests">
          {list.requests.map((person) => (
            <ListItem
              key={person.username}
              xstyle={styles.row}
              startContent={<Face name={person.name} />}
              label={<Name>{person.name}</Name>}
              description={<Under>@{person.username}</Under>}
              endContent={
                <div {...stylex.props(styles.answers)}>
                  <IconButton
                    label={`Decline ${person.name}`}
                    variant="secondary"
                    icon={<Icon icon={CloseIcon} />}
                    onClick={() => socket.emit("removeFriend", person.username)}
                    xstyle={styles.decline}
                  />
                  <Button
                    label="Accept"
                    aria-label={`Accept ${person.name}`}
                    variant="primary"
                    onClick={() => socket.emit("acceptFriend", person.username)}
                    xstyle={styles.accept}
                  />
                </div>
              }
            />
          ))}
        </Group>
      )}
      {online.length > 0 && <Group label="Online">{rows(online)}</Group>}
      {offline.length > 0 && <Group label="Offline">{rows(offline)}</Group>}
      {list.sent.length > 0 && (
        <Group label="Sent requests">
          {list.sent.map((username) => (
            <ListItem
              key={username}
              xstyle={styles.row}
              startContent={<Face name={username} />}
              label={<Name>@{username}</Name>}
              description={<Under>Waiting for them to accept</Under>}
              endContent={
                <Button
                  label="Cancel"
                  aria-label={`Cancel the request to ${username}`}
                  variant="ghost"
                  onClick={() => socket.emit("removeFriend", username)}
                  xstyle={styles.cancel}
                />
              }
            />
          ))}
        </Group>
      )}
    </>
  );
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section>
      <h2 {...stylex.props(styles.group)}>{label}</h2>
      <List hasDividers>{children}</List>
    </section>
  );
}

/** A tap calls them, and a press and hold offers to remove them. */
function FriendRow({ friend, onCall, onRemove }: { friend: Friend } & Pick<Props, "onCall" | "onRemove">) {
  const hold = useLongPress(() => onRemove(friend));
  return (
    <ListItem
      {...hold}
      xstyle={[styles.row, styles.pressable]}
      onClick={() => onCall(friend)}
      startContent={<Face name={friend.name} />}
      label={<Name>{friend.name}</Name>}
      description={<Under>@{friend.username}</Under>}
      endContent={
        <span aria-hidden="true" {...stylex.props(styles.call, friend.online ? styles.ready : styles.away)}>
          <Icon icon={PhoneIcon} xstyle={styles.glyph} />
        </span>
      }
    />
  );
}

const Face = ({ name }: { name: string }) => <Avatar name={name} size={48} tooltip={false} xstyle={styles.face} />;

const Name = ({ children }: { children: ReactNode }) => (
  <span {...stylex.props(styles.line, styles.name)}>{children}</span>
);

const Under = ({ children }: { children: ReactNode }) => (
  <span {...stylex.props(styles.line, styles.under)}>{children}</span>
);

const styles = stylex.create({
  group: {
    margin: 0,
    paddingTop: 20,
    paddingBottom: 4,
    paddingInline: { default: 20, "@media (min-width: 901px)": 0 },
    fontSize: 13,
    lineHeight: 1.35,
    fontWeight: 500,
    color: colorVars["--color-text-secondary"],
  },
  row: {
    minHeight: 64,
    paddingInline: { default: 20, "@media (min-width: 901px)": 0 },
    borderRadius: 0,
  },
  // Or holding a finger on the row would select its words.
  pressable: {
    userSelect: "none",
  },
  line: {
    display: "block",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  name: {
    fontWeight: 600,
  },
  under: {
    fontSize: 13,
    color: colorVars["--color-text-secondary"],
  },
  face: {
    width: 44,
    height: 44,
  },
  call: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    borderRadius: "50%",
  },
  ready: {
    backgroundColor: colorVars["--color-background-muted"],
    color: colorVars["--color-text-accent"],
  },
  away: {
    color: colorVars["--color-text-secondary"],
  },
  glyph: { width: 18, height: 18 },
  answers: {
    display: "flex",
    gap: 12,
  },
  decline: {
    width: 44,
    height: 44,
    borderRadius: "50%",
  },
  accept: {
    height: 44,
    fontWeight: 600,
  },
  // The row would otherwise squeeze it to "Ca…".
  cancel: {
    flexShrink: 0,
    minWidth: "max-content",
    height: 44,
    marginInlineEnd: -12,
    color: colorVars["--color-text-accent"],
  },
});
