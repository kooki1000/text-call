import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { AddResult, Person } from "../../../shared/protocol";
import { cleanUsername, ErrorLine } from "../account/parts";
import { copyText } from "../lib/copyText";
import { useBriefly } from "../lib/useBriefly";
import { holdBack } from "../route";
import { socket } from "../socket";
import { Field } from "../ui/Field";

/** A title, a ✕ and what goes under them. The browser's Back button closes it too. */
function FriendDialog({
  title,
  isOpen,
  onClose,
  children,
}: {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => (isOpen ? holdBack(onClose) : undefined), [isOpen, onClose]);

  return (
    <Dialog isOpen={isOpen} onOpenChange={onClose} width={350} maxHeight="calc(100dvh - 32px)" xstyle={styles.dialog}>
      <DialogHeader title={<span {...stylex.props(styles.title)}>{title}</span>} onOpenChange={onClose} />
      <div {...stylex.props(styles.content)}>{children}</div>
    </Dialog>
  );
}

/** Your username in one row, with Copy, to give to someone. */
export function UsernameRow({
  label,
  username,
  atEnd,
}: {
  label: ReactNode;
  username: string;
  /** Against Copy, as the other rows of an account hold theirs. */
  atEnd?: boolean;
}) {
  const [copied, showCopied] = useBriefly(1600);
  const shown = useRef<HTMLSpanElement>(null);

  const copy = () => {
    if (shown.current) void copyText(username, shown.current).then((done) => done && showCopied());
  };

  return (
    <div {...stylex.props(styles.row)}>
      <span {...stylex.props(styles.label)}>{label}</span>
      <span ref={shown} {...stylex.props(styles.username, atEnd && styles.atEnd)}>
        @{username}
      </span>
      <Button label={copied ? "Copied" : "Copy"} variant="ghost" onClick={copy} xstyle={styles.copy} />
    </div>
  );
}

const refusals: Record<Exclude<AddResult, "sent" | "friends" | "unknown" | null>, string> = {
  self: "That’s your own username.",
  tooMany: "Too many requests for now. Try again later.",
};

export function AddFriend({ username, isOpen, onClose }: { username: string; isOpen: boolean; onClose: () => void }) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => {
    setDraft("");
    setError("");
    onClose();
  };

  const send = async () => {
    if (busy) return;
    if (draft.length < 3) return setError("Type a username first.");
    if (!socket.connected) return setError("You’re offline. Try again in a moment.");
    setBusy(true);
    try {
      const result: AddResult = await socket.timeout(8000).emitWithAck("addFriend", draft);
      if (result === "sent" || result === "friends") return close();
      if (result === "unknown") return setError(`There’s no one called @${draft}.`);
      setError(result ? refusals[result] : "Sign in again to add friends.");
    } catch {
      setError("Couldn’t reach the server. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <FriendDialog title="Add a friend" isOpen={isOpen} onClose={close}>
      <p {...stylex.props(styles.text)}>You can call each other once they accept.</p>
      <Field
        label="Username"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="send"
        value={draft}
        onChange={(value) => {
          setDraft(cleanUsername(value));
          setError("");
        }}
        onEnter={() => void send()}
        isError={error !== ""}
      />
      {error && <ErrorLine>{error}</ErrorLine>}
      <Button
        label="Send request"
        variant="primary"
        size="lg"
        width="100%"
        isLoading={busy}
        onClick={() => void send()}
      />
      <Divider xstyle={styles.divider} />
      <UsernameRow label="You’re" username={username} />
    </FriendDialog>
  );
}

export function RemoveFriend({ friend, onClose }: { friend?: Person; onClose: () => void }) {
  // Kept while the dialog closes, so its words don't empty on the way out.
  const [last, setLast] = useState(friend);
  if (friend && friend !== last) setLast(friend);

  return (
    <FriendDialog title={`Remove ${last?.name ?? ""}?`} isOpen={friend !== undefined} onClose={onClose}>
      <p {...stylex.props(styles.text)}>You won’t see each other in Friends anymore. {last?.name} isn’t told.</p>
      <Button
        label="Remove friend"
        variant="secondary"
        size="lg"
        width="100%"
        onClick={() => {
          socket.emit("removeFriend", friend!.username);
          onClose();
        }}
        xstyle={styles.remove}
      />
      <Button label="Keep" variant="ghost" size="lg" width="100%" onClick={onClose} xstyle={styles.keep} />
    </FriendDialog>
  );
}

const styles = stylex.create({
  // In the dark theme a dialog is a step lighter than the page, and so are the fields on it.
  dialog: {
    "--color-background-muted": "light-dark(#f1f2f5, #29313c)",
    "--color-border": "light-dark(#e3e5e9, #343d4a)",
    backgroundColor: "light-dark(#ffffff, #1a2029)",
    borderRadius: 14,
  },
  title: {
    fontSize: 17,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  text: {
    margin: 0,
    marginBottom: 8,
    overflowWrap: "anywhere",
    textWrap: "pretty",
    color: colorVars["--color-text-secondary"],
  },
  divider: {
    marginBlock: 8,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    minHeight: 52,
    paddingLeft: 16,
    paddingRight: 4,
    borderRadius: 14,
    backgroundColor: colorVars["--color-background-muted"],
  },
  label: {
    flexShrink: 0,
    color: colorVars["--color-text-secondary"],
  },
  username: {
    flexGrow: 1,
    minWidth: 0,
    fontWeight: 500,
    userSelect: "all",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  atEnd: {
    textAlign: "right",
  },
  copy: {
    flexShrink: 0,
    color: colorVars["--color-text-accent"],
    fontWeight: 500,
  },
  remove: {
    color: "light-dark(#c22d31, #ff7a7d)",
  },
  keep: {
    color: colorVars["--color-text-accent"],
  },
});
