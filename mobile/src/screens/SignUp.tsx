import { router } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, type TextInputInstance } from "react-native";
import { MAX_USERNAME, MIN_PASSWORD, cleanUsername } from "../../../shared/account";
import { signUp } from "../lib/account";
import { signUpProblem } from "../lib/authMessage";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { FormScreen } from "../ui/FormScreen";
import { PasswordField } from "../ui/PasswordField";
import { Txt } from "../ui/Txt";

export function SignUp() {
  const colors = useColors();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const usernameRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = () => {
    if (busy) return;
    const details = { email: email.trim(), username: username.trim(), password };
    const wrong = signUpProblem(details);
    setProblem(wrong ?? "");
    if (wrong) return;
    setBusy(true);
    signUp(details)
      .then(() => router.dismissTo("/"))
      .catch((error: Error) => setProblem(error.message))
      .finally(() => setBusy(false));
  };

  return (
    <FormScreen title="Create account" lede="Friends add you by your username. They don’t see your email.">
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => usernameRef.current?.focus()}
      />
      <Field
        label="Username"
        // Or an iPhone may open it on the keyboard last used, such as Japanese.
        keyboardType="ascii-capable"
        inputRef={usernameRef}
        value={username}
        onChangeText={(text) => setUsername(cleanUsername(text))}
        maxLength={MAX_USERNAME}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <PasswordField
        inputRef={passwordRef}
        value={password}
        onChangeText={setPassword}
        autoComplete="new-password"
        onSubmitEditing={submit}
      />
      <Txt size={13} color={colors.secondary} style={styles.hint}>
        At least {MIN_PASSWORD} characters. A few words work well. It can’t be reset, so keep it somewhere safe.
      </Txt>
      {problem ? (
        <Txt color={colors.cancel} accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      <Button label="Create account" busy={busy} onPress={submit} />
      <Button label="I have an account" variant="ghost" onPress={() => router.replace("/sign-in")} />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  hint: { marginTop: -4, paddingHorizontal: 16 },
});
