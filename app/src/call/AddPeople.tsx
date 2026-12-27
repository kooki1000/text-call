import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Divider } from "@astryxdesign/core/Divider";
import { Text } from "@astryxdesign/core/Text";
import * as stylex from "@stylexjs/stylex";
import { useEffect } from "react";
import { holdBack } from "../route";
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
  // Back closes this instead of hanging up.
  useEffect(() => (isOpen ? holdBack(onClose) : undefined), [isOpen, onClose]);

  return (
    <Dialog isOpen={isOpen} onOpenChange={onClose} width={350} maxHeight="calc(100dvh - 32px)" xstyle={styles.dialog}>
      <DialogHeader title={<span {...stylex.props(styles.title)}>Add people</span>} onOpenChange={onClose} />
      <div {...stylex.props(styles.content)}>
        <Text color="secondary">
          {room} more {room === 1 ? "person" : "people"} can join
        </Text>
        <QrCode link={link} xstyle={styles.code} />
        <ShareCode link={link} onShared={onClose} />
        <Divider xstyle={styles.divider} />
        <LinkRow link={link} />
        <ShareLink link={link} onShared={onClose} />
      </div>
    </Dialog>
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
