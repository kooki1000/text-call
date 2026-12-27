import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useState } from "react";
import type { Person } from "../../../shared/protocol";
import type { Account } from "../account/client";
import { AccountNav } from "../account/nav";
import { useStartCall } from "../call/start";
import { AddFriend, RemoveFriend } from "../friends/dialogs";
import { FriendList } from "../friends/rows";
import { useNote } from "../lib/useBriefly";
import { useConnected, useFriends } from "../socket";
import { AddPersonIcon, LinkIcon } from "../ui/icons";
import { Split } from "../ui/Split";
import { Offline } from "./Unanswered";

/** The start screen of someone who is signed in. */
export function Friends({ account }: { account: Account }) {
  const navigate = useNavigate();
  const list = useFriends();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Person>();
  const [offline, setOffline] = useState<Person>();
  const [failed, say] = useNote(4000);
  // Until it's back, the list shows who was here before.
  const note = useConnected() || !list ? failed : "You’re offline. Reconnecting…";
  const { startLink, startFriend } = useStartCall();
  const closeAdd = useCallback(() => setAdding(false), []);
  const closeRemove = useCallback(() => setRemoving(undefined), []);
  const closeOffline = useCallback(() => setOffline(undefined), []);

  const call = async (friend: Person) => {
    const why = await startFriend(friend.username);
    if (why === "offline") setOffline(friend);
    if (why === "failed") say("Couldn’t start the call. Try again.");
  };

  if (offline) {
    return <Offline friend={offline} onLink={() => startLink(account.name)} onDone={closeOffline} />;
  }

  const none = list && !list.friends.length && !list.requests.length && !list.sent.length;
  const add = () => setAdding(true);

  return (
    <Split
      fill="body"
      nav={<AccountNav current="friends" />}
      phone={
        <div {...stylex.props(styles.bar)}>
          <Heading level={1} color="inherit" xstyle={styles.title}>
            Friends
          </Heading>
          <IconButton
            label="Add a friend"
            variant="ghost"
            icon={<Icon icon={AddPersonIcon} />}
            onClick={add}
            xstyle={[styles.round, styles.add]}
          />
          <IconButton
            label="Your account"
            variant="ghost"
            icon={<span aria-hidden="true">{[...account.name][0]?.toUpperCase()}</span>}
            onClick={() => void navigate({ to: "/account" })}
            xstyle={[styles.round, styles.me]}
          />
        </div>
      }
    >
      <div {...stylex.props(styles.wideBar)}>
        <Heading level={2} accessibilityLevel={1} xstyle={styles.wideTitle}>
          Friends
        </Heading>
        {/* With no friends yet, the button under the list says it. */}
        {!none && (
          <Button
            label="Add a friend"
            variant="ghost"
            icon={<Icon icon={AddPersonIcon} />}
            onClick={add}
            xstyle={styles.wideAdd}
          />
        )}
      </div>
      <div {...stylex.props(styles.scroll)}>
        {none && (
          <div {...stylex.props(styles.empty)}>
            <Heading level={2} justify="center">
              No friends yet
            </Heading>
            <p {...stylex.props(styles.emptyText)}>
              Add someone by their username, or give them yours. You’re @{account.username}.
            </p>
          </div>
        )}
        {list && !none && <FriendList list={list} onCall={(friend) => void call(friend)} onRemove={setRemoving} />}
      </div>
      <div {...stylex.props(styles.actions)}>
        <p aria-live="polite" {...stylex.props(styles.note, !note && styles.gone)}>
          {note}
        </p>
        {none && (
          <Button
            label="Add a friend"
            variant="primary"
            size="lg"
            width="100%"
            icon={<Icon icon={AddPersonIcon} />}
            onClick={add}
          />
        )}
        <Button
          label="Call with a link"
          variant="secondary"
          size="lg"
          width="100%"
          icon={<Icon icon={LinkIcon} />}
          onClick={() => startLink(account.name)}
        />
      </div>
      <AddFriend username={account.username} isOpen={adding} onClose={closeAdd} />
      <RemoveFriend friend={removing} onClose={closeRemove} />
    </Split>
  );
}

const wide = "@media (min-width: 901px)";

const styles = stylex.create({
  bar: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    paddingTop: 8,
  },
  title: {
    flexGrow: 1,
    letterSpacing: "-0.03em",
  },
  round: {
    flexShrink: 0,
    width: 44,
    height: 44,
    borderRadius: "50%",
  },
  add: {
    backgroundColor: "rgb(0 0 0 / 0.2)",
    color: "#FFFFFF",
  },
  me: {
    backgroundColor: "#FFFFFF",
    color: "#174FB5",
    fontWeight: 600,
  },
  wideBar: {
    display: { default: "none", [wide]: "flex" },
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  wideTitle: {
    letterSpacing: "-0.02em",
  },
  wideAdd: {
    color: colorVars["--color-text-accent"],
    fontWeight: 500,
    paddingInline: 0,
  },
  scroll: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    // On a computer it is only as tall as the list, and the button follows it.
    flexShrink: 1,
    flexBasis: { default: 0, [wide]: "auto" },
    minHeight: 0,
    overflowY: "auto",
    scrollbarWidth: "none",
  },
  empty: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    flexGrow: 1,
    padding: 20,
    textAlign: "center",
  },
  emptyText: {
    maxWidth: 300,
    margin: 0,
    textWrap: "balance",
    color: colorVars["--color-text-secondary"],
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: 12,
    paddingInline: { default: 20, [wide]: 0 },
    paddingTop: { default: 12, [wide]: 24 },
    paddingBottom: { default: "max(env(safe-area-inset-bottom, 0px), 20px)", [wide]: 0 },
  },
  note: {
    margin: 0,
    textAlign: "center",
    fontSize: 13,
    color: "light-dark(#c22d31, #ff7a7d)",
  },
  // Stays in the page, so that what it says next is read out.
  gone: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
  },
});
