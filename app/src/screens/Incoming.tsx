import { Avatar } from "@astryxdesign/core/Avatar";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useState } from "react";
import type { Someone } from "../../../shared/protocol";
import { joinNames } from "../../../shared/names";
import { startRinging } from "../sound";
import { loadName } from "../storage";
import { HangUpIcon, PhoneIcon } from "../ui/icons";
import { NameField } from "../ui/NameField";
import { RoundButton } from "../ui/RoundButton";
import { Screen } from "../ui/Screen";

interface Props {
  /** Live once someone else has answered, so this phone would join them. */
  kind: "ringing" | "live";
  /** Who is in the call. The caller is first, unless they have left. */
  people: Someone[];
  onAnswer: (name: string) => void;
  onDecline: (name: string) => void;
  /** A friend calling. You're signed in, so there is no name to ask for. */
  known?: boolean;
}

/** What a friend sees on opening the link of a call, or when you ring them. */
export function Incoming({ kind, people, onAnswer, onDecline, known }: Props) {
  const [name, setName] = useState(loadName);
  const ringing = kind === "ringing";
  const answerLabel = ringing ? "Answer" : "Join";
  useEffect(() => (ringing ? startRinging() : undefined), [ringing]);

  return (
    <Screen>
      <div {...stylex.props(styles.caller)}>
        {people.length === 1 ? (
          <Avatar name={people[0]!.name} size={128} tooltip={false} xstyle={styles.avatar} />
        ) : (
          <div {...stylex.props(styles.faces)}>
            {people.map(({ seat, name: friend }) => (
              <Avatar
                key={seat}
                name={friend}
                size={96}
                tooltip={false}
                xstyle={[styles.face, seat === 0 && styles.callerFace]}
              />
            ))}
          </div>
        )}
        <Heading level={2} accessibilityLevel={1} justify="center">
          {joinNames(people)}
        </Heading>
        <Text color="secondary">{ringing ? "Incoming text call" : "Text call in progress"}</Text>
      </div>
      {!known && (
        <div {...stylex.props(styles.name)}>
          <NameField value={name} onChange={setName} onEnter={() => onAnswer(name)} placeholder="Friend" />
        </div>
      )}
      <div {...stylex.props(styles.buttons)}>
        <div {...stylex.props(styles.choice)}>
          <RoundButton
            label="Decline"
            size={72}
            tone="red"
            icon={<Icon icon={HangUpIcon} size="lg" xstyle={styles.glyph} />}
            onClick={() => onDecline(name)}
          />
          <Text type="supporting" color="secondary">
            Decline
          </Text>
        </div>
        <div {...stylex.props(styles.choice)}>
          <RoundButton
            label={answerLabel}
            size={72}
            tone="green"
            icon={<Icon icon={PhoneIcon} size="lg" xstyle={styles.glyph} />}
            onClick={() => onAnswer(name)}
          />
          <Text type="supporting" color="secondary">
            {answerLabel}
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
  // As tall as the single avatar, so the names sit at the same height.
  faces: {
    display: "flex",
    alignItems: "center",
    height: 120,
    marginBottom: 20,
  },
  // Overlapping, each cut out of the one before by a ring in the page's color.
  face: {
    width: 104,
    height: 104,
    borderWidth: 4,
    borderStyle: "solid",
    borderColor: colorVars["--color-background-body"],
    marginInlineStart: { default: -24, ":first-child": 0 },
  },
  callerFace: {
    "--avatar-fill": "var(--color-accent)",
    "--avatar-letter": "var(--color-on-accent)",
    marginInlineStart: 0,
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
