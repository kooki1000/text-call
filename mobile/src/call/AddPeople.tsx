import { useRef } from "react";
import { StyleSheet, View, useWindowDimensions, type ViewInstance } from "react-native";
import { useColors } from "../theme";
import { Dialog } from "../ui/Dialog";
import { QrCode } from "../ui/QrCode";
import { LinkRow, ShareCode, ShareLink } from "../ui/Sharing";
import { Txt } from "../ui/Txt";

interface Props {
  link: string;
  /** How many more people the call can take. */
  room: number;
  isOpen: boolean;
  onClose: () => void;
}

/** The call's QR code and link, for bringing in more people. */
export function AddPeople({ link, room, isOpen, onClose }: Props) {
  const colors = useColors();
  const code = useRef<ViewInstance>(null);
  // Shrinks on a short screen, so the buttons stay in view.
  const size = Math.max(128, Math.min(200, useWindowDimensions().height - 480));

  return (
    <Dialog title="Add people" isOpen={isOpen} onClose={onClose}>
      <Txt color={colors.secondary}>
        {room} more {room === 1 ? "person" : "people"} can join
      </Txt>
      <View ref={code} collapsable={false} style={styles.code}>
        <QrCode link={link} size={size} />
      </View>
      <ShareCode code={code} fill={colors.dialogField} />
      <View style={[styles.divider, { backgroundColor: colors.dialogBorder }]} />
      <LinkRow link={link} fill={colors.dialogField} />
      <ShareLink link={link} onShared={onClose} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  code: { alignSelf: "center", marginVertical: 8, borderRadius: 14, overflow: "hidden" },
  divider: { height: 1, marginVertical: 8 },
});
