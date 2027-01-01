import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import * as stylex from "@stylexjs/stylex";
import type { CallState } from "../call/useCall";
import { Screen } from "../ui/Screen";

type Reason = Extract<CallState, { screen: "over" }>["reason"] | "incomplete";

const messages: Record<Reason, [title: string, text: string]> = {
  ended: ["Call ended", "What you typed wasn’t saved."],
  leaving: ["Call ended", "Getting your receipt…"],
  missed: ["Missed call", "The call stopped ringing before anyone answered."],
  full: ["Call in progress", "There is no room for anyone else."],
  unknown: ["No call here", "This link doesn't lead to a call. The server may have restarted."],
  incomplete: ["This link is incomplete", "Ask for it again."],
};

/** A link with no call to join any more. */
export function Over({ reason, onHome }: { reason: Reason; onHome: () => void }) {
  const [title, description] = messages[reason];
  return (
    <Screen xstyle={styles.screen}>
      <EmptyState
        title={title}
        description={description}
        headingLevel={1}
        actions={<Button label="Home" variant="primary" size="lg" onClick={onHome} />}
      />
    </Screen>
  );
}

const styles = stylex.create({
  screen: {
    justifyContent: "center",
  },
});
