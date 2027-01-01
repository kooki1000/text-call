import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { MAX_USERNAME } from "../../../shared/account";
import type { AddResult } from "../../../shared/protocol";
import { useBriefly } from "../call/useBriefly";
import { addFriend } from "../lib/friends";
import { useConnected } from "../lib/socket";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { Sheet } from "../ui/Sheet";
import { Txt } from "../ui/Txt";

const problems = (username: string): Record<Exclude<AddResult, "sent" | "friends" | null>, string> => ({
  unknown: `There’s no one called @${username}.`,
  self: "That’s you.",
  tooMany: "Too many requests. Wait a little and try again.",
});

interface Props {
  /** Your own username, to give to a friend. */
  you: string;
  isOpen: boolean;
  onClose: () => void;
}

/** Asks someone to be friends by their username. */
export function AddFriend({ you, isOpen, onClose }: Props) {
  const colors = useColors();
  const connected = useConnected();
  const [username, setUsername] = useState("");
  const [problem, setProblem] = useState("");
  const [copied, showCopied] = useBriefly(1600);

  const close = () => {
    setUsername("");
    setProblem("");
    onClose();
  };

  const send = () => {
    if (username.length < 3) return setProblem("Type a username first.");
    if (!connected) return setProblem("Can’t reach the server.");
    void addFriend(username).then((result) => {
      if (result === "sent" || result === "friends") return close();
      setProblem(result ? problems(username)[result] : "You’re signed out. Sign in again.");
    });
  };

  return (
    <Sheet title="Add a friend" isOpen={isOpen} onClose={close}>
      <Txt color={colors.secondary}>You can call each other once they accept.</Txt>
      <Field
        label="Username"
        fill={colors.dialogField}
        // Or an iPhone may open it on the keyboard last used, such as Japanese.
        keyboardType="ascii-capable"
        autoFocus
        value={username}
        onChangeText={(text) => {
          setUsername(text.toLowerCase().replace(/[^a-z0-9_]/g, ""));
          setProblem("");
        }}
        maxLength={MAX_USERNAME}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={send}
      />
      {problem ? (
        <Txt color={colors.cancel} accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      <Button label="Send request" onPress={send} />
      <View style={[styles.divider, { backgroundColor: colors.dialogBorder }]} />
      <View style={[styles.you, { backgroundColor: colors.dialogField }]}>
        <Txt color={colors.secondary} numberOfLines={1} style={styles.name}>
          You’re <Txt weight="medium">@{you}</Txt>
        </Txt>
        <Pressable
          accessibilityRole="button"
          hitSlop={12}
          onPress={() => void setStringAsync(you).then(() => showCopied())}
        >
          <Txt weight="medium" color={colors.link}>
            {copied ? "Copied" : "Copy"}
          </Txt>
        </Pressable>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  divider: { height: 1, marginVertical: 8 },
  you: { flexDirection: "row", alignItems: "center", gap: 12, height: 52, paddingHorizontal: 16, borderRadius: 14 },
  name: { flex: 1 },
});
