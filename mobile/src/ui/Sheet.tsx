import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../theme";
import { AboveKeyboard, useKeyboardCovers } from "./AboveKeyboard";
import { CloseIcon } from "./icons";
import { Txt } from "./Txt";

interface Props {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  /** Once it is on screen, when a field in it can take the keyboard. */
  onShow?: () => void;
  children: ReactNode;
}

/** A panel that comes up from the bottom, over the keyboard if there is one. */
export function Sheet({ title, isOpen, onClose, onShow, children }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const keyboardCovers = useKeyboardCovers();
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onShow={onShow}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <AboveKeyboard style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.dialog, paddingBottom: keyboardCovers ? 20 : Math.max(insets.bottom, 20) },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <Txt weight="semibold" accessibilityRole="header" numberOfLines={1} style={styles.title}>
              {title}
            </Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" hitSlop={12} onPress={onClose}>
              <CloseIcon color={colors.secondary} />
            </Pressable>
          </View>
          {children}
        </View>
      </AboveKeyboard>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(1,18,40,0.4)" },
  sheet: { gap: 12, paddingHorizontal: 20, paddingTop: 12, borderTopLeftRadius: 14, borderTopRightRadius: 14 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, height: 44 },
  title: { flex: 1 },
});
