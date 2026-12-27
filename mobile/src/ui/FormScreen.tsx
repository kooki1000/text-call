import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView, useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../theme";
import { Hero } from "./Hero";
import { Txt } from "./Txt";

interface Props {
  title: string;
  lede?: string;
  children: ReactNode;
}

/** A screen with a blue title over its fields, which scroll to stay above the keyboard. */
export function FormScreen({ title, lede, children }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const typing = useKeyboardState((state) => state.isVisible);
  return (
    <KeyboardAwareScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      bottomOffset={16}
      bounces={false}
    >
      <StatusBar style="light" />
      {/* With the keyboard open the block is only as tall as its title, so the button stays in view. */}
      <Hero back style={typing && styles.tight}>
        <View style={styles.words}>
          <Txt
            size={40}
            weight="semibold"
            color={colors.onAccent}
            accessibilityRole="header"
            maxFontSizeMultiplier={1.1}
            style={styles.title}
          >
            {title}
          </Txt>
          {!typing && lede ? <Txt color={colors.onAccentQuiet}>{lede}</Txt> : null}
        </View>
      </Hero>
      <View style={[styles.form, { paddingBottom: typing ? 12 : Math.max(insets.bottom, 20) }]}>{children}</View>
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  tight: { flexGrow: 0, gap: 4, paddingBottom: 16 },
  words: { gap: 12 },
  title: { lineHeight: 44, letterSpacing: -1.2 },
  form: { gap: 12, paddingHorizontal: 20, paddingTop: 20 },
});
