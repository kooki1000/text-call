import { useRef } from "react";
import { Modal, Pressable, StyleSheet, View, useWindowDimensions, type ViewInstance } from "react-native";
import { useColors } from "../theme";
import { CloseIcon } from "../ui/icons";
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
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={[styles.dialog, { backgroundColor: colors.dialog }]} accessibilityViewIsModal>
          <View style={styles.header}>
            <Txt weight="semibold" accessibilityRole="header">
              Add people
            </Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={onClose}>
              <CloseIcon color={colors.text} />
            </Pressable>
          </View>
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
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  dialog: { width: "100%", maxWidth: 350, gap: 12, padding: 20, borderRadius: 14 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  code: { alignSelf: "center", marginVertical: 8, borderRadius: 14, overflow: "hidden" },
  divider: { height: 1, marginVertical: 8 },
});
