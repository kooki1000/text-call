import { setStringAsync } from "expo-clipboard";
import { router } from "expo-router";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { cleanName } from "../../../shared/protocol";
import { useBriefly } from "../call/useBriefly";
import { renameAccount, signOut, useAccount, type Account as Who } from "../lib/account";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Field, NameField } from "../ui/Field";
import { FormScreen } from "../ui/FormScreen";
import { Txt } from "../ui/Txt";

export function Account() {
  const account = useAccount();
  // Signing out leaves this screen before there's nothing to show on it.
  return account ? <Details account={account} /> : null;
}

function Details({ account }: { account: Who }) {
  const colors = useColors();
  const [name, setName] = useState(account.name);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, showCopied] = useBriefly(1600);
  /** The last name sent to the server, so leaving the field twice doesn't send it twice. */
  const sent = useRef(account.name);

  const failed = (error: Error) => setProblem(error.message);

  const saveName = () => {
    const clean = cleanName(name);
    // Clearing the field keeps the old name.
    setName(clean || account.name);
    if (!clean || clean === sent.current) return;
    sent.current = clean;
    setProblem("");
    void renameAccount(clean).catch((error: Error) => {
      sent.current = account.name;
      setName(account.name);
      failed(error);
    });
  };

  // Android's Back can leave the screen with the field still in use.
  const saveOnLeave = useEffectEvent(saveName);
  useEffect(() => () => saveOnLeave(), []);

  const leave = () => {
    setProblem("");
    setBusy(true);
    signOut()
      .then(() => router.dismissTo("/"))
      .catch(failed)
      .finally(() => setBusy(false));
  };

  return (
    <FormScreen title="Account">
      <Detail hint="What friends see in a call.">
        <NameField value={name} onChangeText={setName} onSubmitEditing={saveName} onBlur={saveName} />
      </Detail>
      <Detail hint="What friends type to add you. It can’t be changed.">
        <Field
          label="Username"
          value={`@${account.username}`}
          editable={false}
          trailing={
            <Pressable
              accessibilityRole="button"
              hitSlop={12}
              onPress={() => void setStringAsync(account.username).then(() => showCopied())}
            >
              <Txt weight="medium" color={colors.link}>
                {copied ? "Copied" : "Copy"}
              </Txt>
            </Pressable>
          }
        />
      </Detail>
      <Detail hint="Only you can see this.">
        <Field label="Email" value={account.email} editable={false} />
      </Detail>
      {problem ? (
        <Txt color={colors.cancel} accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      <View style={styles.space} />
      <Button label="Sign out" variant="secondary" color={colors.cancel} busy={busy} onPress={leave} />
    </FormScreen>
  );
}

/** A field with what it is for under it. */
function Detail({ hint, children }: { hint: string; children: ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.detail}>
      {children}
      <Txt size={13} color={colors.secondary} style={styles.hint}>
        {hint}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  // Enough under a hint that the next label isn't read with it.
  detail: { gap: 8, marginBottom: 8 },
  hint: { paddingHorizontal: 16 },
  space: { height: 24 },
});
