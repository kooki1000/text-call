import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Pressable, StyleSheet, View, type TextInputInstance } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { APP_NAME } from "../../../shared/app";
import { cleanName } from "../../../shared/protocol";
import type { Account } from "../lib/account";
import { socket, useConnected } from "../lib/socket";
import { saveName, saveSeat, useSavedName } from "../lib/storage";
import { useColors } from "../theme";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { NameField } from "../ui/Field";
import { Hero } from "../ui/Hero";
import { PhoneIcon } from "../ui/icons";
import { Pitch } from "../ui/Pitch";
import { Screen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

/** Starts or joins a call by link. `account` is who is signed in, if anyone. */
export function Home({ account }: { account?: Account }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const typing = useKeyboardState((state) => state.isVisible);
  const connected = useConnected();
  const savedName = useSavedName();
  /** What has been typed, and the saved name it was typed over. A newer saved name replaces it. */
  const [typed, setTyped] = useState({ over: savedName, name: savedName });
  const name = typed.over === savedName ? typed.name : savedName;
  const [calling, setCalling] = useState(false);
  const nameRef = useRef<TextInputInstance>(null);
  const inView = useRef(true);

  useFocusEffect(
    useCallback(() => {
      inView.current = true;
      return () => void (inView.current = false);
    }, []),
  );

  const newCall = () => {
    const clean = cleanName(name);
    if (!clean) return nameRef.current?.focus();
    if (calling) return;
    saveName(clean);
    setCalling(true);
    socket.emit("create", clean, (call) => {
      setCalling(false);
      if (!call) return;
      // The answer can be late. Once this screen has been left, the call isn't wanted.
      if (!inView.current) return void socket.emit("hangUp", call.id, call.key, () => {});
      saveSeat(call.id, call.key);
      router.push(`/c/${call.id}`);
    });
  };

  return (
    <Screen blueTop>
      <Hero
        // A guest came here from Welcome.
        back={!account}
        top={
          account && (
            <Txt weight="semibold" color={colors.onAccent}>
              {APP_NAME}
            </Txt>
          )
        }
        action={
          account && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Your account"
              hitSlop={8}
              onPress={() => router.push("/account")}
            >
              <Avatar name={account.name} size={44} onBlue />
            </Pressable>
          )
        }
        style={[styles.hero, typing && styles.tight]}
      >
        <Pitch lede="Send a friend the link and watch each other type. Nothing is saved." small={typing} />
      </Hero>
      <View style={[styles.form, { paddingBottom: typing ? 12 : Math.max(insets.bottom, 20) }]}>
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
