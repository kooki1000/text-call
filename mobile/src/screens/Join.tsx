import { getStringAsync } from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { readLink } from "../lib/link";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { BackIcon } from "../ui/icons";
import { Screen } from "../ui/Screen";
import { Txt } from "../ui/Txt";

/** Opens a call from the link a friend sent. */
export function Join() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [link, setLink] = useState("");
  const [wrong, setWrong] = useState(false);

  const change = (text: string) => {
    setLink(text);
    setWrong(false);
  };

  const join = (text: string) => {
    const call = readLink(text);
    if (!call) return setWrong(true);
    // Replaces this screen, so leaving the call goes Home.
    router.replace(call.secret ? `/c/${call.id}#${call.secret}` : `/c/${call.id}`);
  };

  return (
    <Screen>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={styles.back}
        >
          <BackIcon color={colors.text} />
        </Pressable>
      </View>
      <View style={styles.body}>
        <Txt size={28} weight="semibold" accessibilityRole="header">
          Join a call
        </Txt>
        <Txt color={colors.secondary}>Paste the link your friend sent you.</Txt>
        <View style={styles.field}>
          <Field
            label="Link"
            autoFocus
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            keyboardType="url"
            returnKeyType="go"
            value={link}
            onChangeText={change}
            onSubmitEditing={() => join(link)}
            trailing={
              <Pressable
                accessibilityRole="button"
                hitSlop={12}
                onPress={() =>
                  void getStringAsync().then((text) => {
                    change(text.trim());
                    // A pasted call link needs no second tap.
                    if (readLink(text)) join(text);
                  })
                }
              >
                <Txt weight="medium" color={colors.link}>
                  Paste
                </Txt>
              </Pressable>
            }
          />
        </View>
        {wrong && (
          <Txt color={colors.cancel} accessibilityLiveRegion="polite">
            That isn’t a call link.
          </Txt>
        )}
      </View>
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <Button label="Join" onPress={() => join(link)} disabled={!link.trim()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 8 },
  back: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  body: { flex: 1, gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  field: { marginTop: 16 },
  actions: { paddingHorizontal: 20, paddingTop: 12 },
});
