import { Divider } from "@astryxdesign/core/Divider";
import { Text } from "@astryxdesign/core/Text";
import * as stylex from "@stylexjs/stylex";
import { CallDialog } from "../ui/CallDialog";
import { QrCode } from "../ui/QrCode";
import { LinkRow, ShareCode, ShareLink } from "../ui/Sharing";

interface Props {
  link: string;
  /** How many more people the call can take. */
  room: number;
  isOpen: boolean;
  onClose: () => void;
}

/** The call's QR code and link, for bringing in more people. */
export function AddPeople({ link, room, isOpen, onClose }: Props) {
  return (
    <CallDialog title="Add people" isOpen={isOpen} onClose={onClose}>
      <Text color="secondary">
        {room} more {room === 1 ? "person" : "people"} can join
      </Text>
      <QrCode link={link} xstyle={styles.code} />
      <ShareCode link={link} onShared={onClose} />
      <Divider xstyle={styles.divider} />
      <LinkRow link={link} />
      <ShareLink link={link} onShared={onClose} />
    </CallDialog>
  );
}

const styles = stylex.create({
  // Shrinks on a short screen, so the buttons stay in view.
  code: {
    alignSelf: "center",
    height: "clamp(128px, 100dvh - 416px, 200px)",
    marginBlock: 8,
  },
  divider: {
    marginBlock: 8,
  },
});
