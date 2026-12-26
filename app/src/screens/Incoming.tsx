import { Avatar } from "@astryxdesign/core/Avatar";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useState } from "react";
import { startRinging } from "../sound";
import { loadName } from "../storage";
import { HangUpIcon, PhoneIcon } from "../ui/icons";
import { NameField } from "../ui/NameField";
import { RoundButton } from "../ui/RoundButton";
import { Screen } from "../ui/Screen";

interface Props {
  callerName: string;
  onAnswer: (name: string) => void;
  onDecline: () => void;
}

/** What a friend sees on opening the link of a ringing call. */
export function Incoming({ callerName, onAnswer, onDecline }: Props) {
  const [name, setName] = useState(loadName);
  useEffect(() => startRinging(), []);

  return (
    <Screen>
      <div {...stylex.props(styles.caller)}>
        <Avatar name={callerName} size={128} tooltip={false} xstyle={styles.avatar} />
        <Heading level={2} accessibilityLevel={1} justify="center">
          {callerName}
        </Heading>
        <Text color="secondary">Incoming text call</Text>
      </div>
      <div {...stylex.props(styles.name)}>
        <NameField value={name} onChange={setName} onEnter={() => onAnswer(name)} placeholder="Friend" />
      </div>
      <div {...stylex.props(styles.buttons)}>
        <div {...stylex.props(styles.choice)}>
          <RoundButton
            label="Decline"
            size={72}
            tone="red"
            icon={<Icon icon={HangUpIcon} size="lg" xstyle={styles.glyph} />}
            onClick={onDecline}
          />
          <Text type="supporting" color="secondary">
            Decline
          </Text>
        </div>
        <div {...stylex.props(styles.choice)}>
          <RoundButton
            label="Answer"
            size={72}
            tone="green"
            icon={<Icon icon={PhoneIcon} size="lg" xstyle={styles.glyph} />}
            onClick={() => onAnswer(name)}
          />
          <Text type="supporting" color="secondary">
            Answer
          </Text>
        </div>
      </div>
    </Screen>
  );
}

const styles = stylex.create({
  caller: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    flexGrow: 1,
    padding: 20,
    paddingTop: "calc(env(safe-area-inset-top, 0px) + min(84px, 10vh))",
    textAlign: "center",
    overflowWrap: "anywhere",
  },
  // The theme draws the initial from these two. The caller's is blue.
  avatar: {
    "--avatar-fill": "var(--color-accent)",
    "--avatar-letter": "var(--color-on-accent)",
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  glyph: { width: 30, height: 30 },
  name: {
    flexShrink: 0,
    paddingInline: 20,
  },
  buttons: {
    display: "flex",
    justifyContent: "space-between",
    flexShrink: 0,
    paddingTop: 40,
    paddingInline: 48,
    paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 30px)",
  },
  choice: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    width: 72,
  },
});
