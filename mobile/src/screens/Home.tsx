import { router, useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions, type TextInputInstance } from "react-native";
import { useKeyboardState } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { APP_NAME } from "../../../shared/app";
import { cleanName } from "../../../shared/protocol";
import { socket, useConnected } from "../lib/socket";
import { loadName, saveName, saveSeat } from "../lib/storage";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Caret } from "../ui/Caret";
import { NameField } from "../ui/Field";
import { PhoneIcon } from "../ui/icons";
import { Screen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

export function Home() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const typing = useKeyboardState((state) => state.isVisible);
  const connected = useConnected();
  const [name, setName] = useState(loadName);
  const [calling, setCalling] = useState(false);
  const nameRef = useRef<TextInputInstance>(null);
  const saved = useRef(name);
  const inView = useRef(true);
  // Smaller with the keyboard open, to leave room for the form.
  const titleSize = typing ? 32 : width < 380 ? 36 : 40;

  // Home stays open under a call, where the name can change.
  useFocusEffect(
    useCallback(() => {
      inView.current = true;
      return () => void (inView.current = false);
    }, []),
  );

  useFocusEffect(
    useCallback(() => {
      const latest = loadName();
      if (latest === saved.current) return;
      saved.current = latest;
      setName(latest);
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
      <View
        style={[styles.hero, { paddingTop: insets.top + 12, backgroundColor: colors.accent }, typing && styles.tight]}
      >
        {!typing && (
          <Txt weight="semibold" color={colors.onAccent} style={styles.brand}>
            {APP_NAME}
          </Txt>
        )}
        <View style={styles.pitch}>
          <Txt
            accessibilityRole="header"
            size={titleSize}
            weight="semibold"
            color={colors.onAccent}
            style={{ lineHeight: titleSize * 1.1, letterSpacing: titleSize * -0.03 }}
          >
            {"A phone call,\nmade of typing"}
            <Caret color={colors.onAccent} size={titleSize} />
          </Txt>
          {!typing && (
            <Txt color={colors.onAccentQuiet} style={styles.lede}>
              Send a friend the link and watch each other type. Nothing is saved.
            </Txt>
          )}
        </View>
      </View>
      <View style={[styles.form, { paddingBottom: typing ? 12 : Math.max(insets.bottom, 20) }]}>
        <NameField
          inputRef={nameRef}
          value={name}
          onChangeText={setName}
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
  hero: {
    flexGrow: 1,
    flexShrink: 1,
    justifyContent: "space-between",
    gap: 20,
    overflow: "hidden",
    paddingHorizontal: 20,
    paddingBottom: 28,
  },
  tight: { justifyContent: "flex-end", paddingBottom: 16 },
  brand: { lineHeight: 44 },
  pitch: { gap: 16 },
  lede: { maxWidth: 310 },
  form: { gap: 12, paddingHorizontal: 20, paddingTop: 20 },
  status: { textAlign: "center" },
});
