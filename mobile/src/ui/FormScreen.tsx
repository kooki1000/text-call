import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView, useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "../theme";
import { useKeyboardCovers } from "./AboveKeyboard";
import { Hero } from "./Hero";
import { Txt, titleLine } from "./Txt";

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
  const covered = useKeyboardCovers();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar style="light" />
      {/* Outside what scrolls, so the title can't slide under the clock. With the keyboard open the
          block is only as tall as its title, so the button stays in view. */}
      <Hero back style={typing && styles.tight} onTap={Keyboard.dismiss}>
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
      <KeyboardAwareScrollView
        style={!typing && styles.fields}
        keyboardShouldPersistTaps="handled"
        bottomOffset={16}
        bounces={false}
        // The other mode wraps the scroll view in a view that stretches, and `fields` wouldn't reach it.
        mode="layout"
      >
        <View style={[styles.form, { paddingBottom: covered ? 12 : Math.max(insets.bottom, 20) }]}>{children}</View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Only as tall as the fields, which leaves the blue block the rest.
  fields: { flexGrow: 0 },
  tight: { flexGrow: 0, gap: 4, paddingBottom: 16 },
  words: { gap: 12 },
  title: { lineHeight: titleLine(40), letterSpacing: -1.2 },
  form: { gap: 12, paddingHorizontal: 20, paddingTop: 20 },
});
