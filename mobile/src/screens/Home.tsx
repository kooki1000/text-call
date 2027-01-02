import { router } from "expo-router";
import { useRef, useState } from "react";
import { Keyboard, StyleSheet, type TextInputInstance, View } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cleanName } from "../../../shared/protocol";
import { useStartCall } from "../call/useStartCall";
import { useConnected } from "../lib/socket";
import { saveName, useSavedName } from "../lib/storage";
import { useColors } from "../theme";
import { useKeyboardCovers } from "../ui/AboveKeyboard";
import { Button } from "../ui/Button";
import { NameField } from "../ui/Field";
import { Hero } from "../ui/Hero";
import { PhoneIcon } from "../ui/icons";
import { Pitch } from "../ui/Pitch";
import { Screen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

/** Starts or joins a call by link, without an account. */
export function Home() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const typing = useKeyboardState((state) => state.isVisible);
  const covered = useKeyboardCovers();
  const connected = useConnected();
  const savedName = useSavedName();
  /** What has been typed, and the saved name it was typed over. A newer saved name replaces it. */
  const [typed, setTyped] = useState({ over: savedName, name: savedName });
  const name = typed.over === savedName ? typed.name : savedName;
  const { calling, byLink } = useStartCall();
  const nameRef = useRef<TextInputInstance>(null);

  const newCall = () => {
    const clean = cleanName(name);
    if (!clean) return nameRef.current?.focus();
    saveName(clean);
    byLink(clean);
  };

  return (
    <Screen blueTop>
      {/* Back goes to Welcome, where you can sign in. */}
      <Hero back style={[styles.hero, typing && styles.tight]} onTap={Keyboard.dismiss}>
        <Pitch lede="Send a friend the link and watch each other type. What you type is never saved." small={typing} />
      </Hero>
      <View style={[styles.form, { paddingBottom: covered ? 12 : Math.max(insets.bottom, 20) }]}>
        <NameField
          inputRef={nameRef}
          value={name}
          onChangeText={(text) => setTyped({ over: savedName, name: text })}
          returnKeyType="go"
          onSubmitEditing={newCall}
        />
        <Button label="New call" icon={PhoneIcon} busy={calling} onPress={newCall} />
        {calling && !connected && (
          <Txt color={colors.secondary} accessibilityLiveRegion="polite" style={styles.status}>
            Can’t reach the server yet. Trying again…
          </Txt>
        )}
        <Button label="Join with a link" variant="ghost" onPress={() => router.push("/join")} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexShrink: 1, overflow: "hidden" },
  tight: { gap: 0, paddingBottom: 16 },
  form: { gap: 12, paddingHorizontal: 20, paddingTop: 20 },
  status: { textAlign: "center" },
});
