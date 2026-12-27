/** After ringing a friend didn't get anywhere. */

import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import * as stylex from "@stylexjs/stylex";
import { useEffect, type ReactNode } from "react";
import type { Person } from "../../../shared/protocol";
import { holdBack } from "../route";
import { PhoneIcon, ShareIcon } from "../ui/icons";
import { PersonScreen } from "../ui/PersonScreen";

interface Props {
  friend: Person;
  /** Starts a call with a link to send them instead. */
  onLink: () => void;
  onDone: () => void;
}

export function NoAnswer({ friend, onAgain, onLink, onDone }: Props & { onAgain: () => void }) {
  return (
    <PersonScreen name={friend.name} title="No answer" text={`${friend.name} didn’t pick up.`}>
      <Actions onDone={onDone}>
        <Button
          label="Call again"
          variant="primary"
          size="lg"
          width="100%"
          icon={<Icon icon={PhoneIcon} xstyle={styles.glyph} />}
          onClick={onAgain}
        />
        <SendLink variant="secondary" onClick={onLink} />
      </Actions>
    </PersonScreen>
  );
}

export function Offline({ friend, onLink, onDone }: Props) {
  // Back returns to the list it was opened from.
  useEffect(() => holdBack(onDone), [onDone]);

  return (
    <PersonScreen
      name={friend.name}
      title={`${friend.name} is offline`}
      text="Ringtype has to be open for a call to ring. You can send a link instead."
    >
      <Actions onDone={onDone}>
        <SendLink variant="primary" onClick={onLink} />
      </Actions>
    </PersonScreen>
  );
}

function SendLink({ variant, onClick }: { variant: "primary" | "secondary"; onClick: () => void }) {
  return (
    <Button
      label="Send a link"
      variant={variant}
      size="lg"
      width="100%"
      icon={<Icon icon={ShareIcon} />}
      onClick={onClick}
    />
  );
}

function Actions({ children, onDone }: { children: ReactNode; onDone: () => void }) {
  return (
    <div {...stylex.props(styles.actions)}>
      {children}
      <Button label="Done" variant="ghost" size="lg" width="100%" onClick={onDone} xstyle={styles.done} />
    </div>
  );
}

const styles = stylex.create({
  actions: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: 12,
    paddingInline: 20,
    paddingBottom: "max(env(safe-area-inset-bottom, 0px), 20px)",
  },
  done: {
    color: "var(--color-text-accent)",
  },
  glyph: { width: 18, height: 18 },
});
