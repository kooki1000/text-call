import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import * as stylex from "@stylexjs/stylex";
import type { Person } from "../../../shared/protocol";
import { HangUpIcon } from "../ui/icons";
import { PersonScreen } from "../ui/PersonScreen";
import { RoundButton } from "../ui/RoundButton";

/** The caller's screen while a friend's phone rings. */
export function Calling({ friend, onCancel }: { friend: Person; onCancel: () => void }) {
  return (
    <PersonScreen name={friend.name} title={friend.name} text="Calling…" pulsing>
      <div {...stylex.props(styles.bottom)}>
        <div {...stylex.props(styles.choice)}>
          <RoundButton
            label="Cancel"
            size={72}
            tone="red"
            icon={<Icon icon={HangUpIcon} size="lg" xstyle={styles.glyph} />}
            onClick={onCancel}
          />
          <Text type="supporting" color="secondary">
            Cancel
          </Text>
        </div>
      </div>
    </PersonScreen>
  );
}

const styles = stylex.create({
  bottom: {
    display: "flex",
    justifyContent: "center",
    flexShrink: 0,
    paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 30px)",
  },
  choice: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    width: 72,
  },
  glyph: { width: 30, height: 30 },
});
