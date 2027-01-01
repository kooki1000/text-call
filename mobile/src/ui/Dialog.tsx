import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useColors } from "../theme";
import { CloseIcon } from "./icons";
import { Txt } from "./Txt";

interface Props {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A panel in the middle of the screen, over a live call. */
export function Dialog({ title, isOpen, onClose, children }: Props) {
  const colors = useColors();
  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={[styles.dialog, { backgroundColor: colors.dialog }]} accessibilityViewIsModal>
          <View style={styles.header}>
            <Txt weight="semibold" accessibilityRole="header">
              {title}
            </Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={onClose}>
              <CloseIcon color={colors.text} />
            </Pressable>
          </View>
          {children}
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
});
