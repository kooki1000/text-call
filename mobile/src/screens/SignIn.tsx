import { router } from "expo-router";
import { useRef, useState } from "react";
import type { TextInputInstance } from "react-native";
import { signIn } from "../lib/account";
import { useColors } from "../theme";
import { Button } from "../ui/Button";
import { Field } from "../ui/Field";
import { FormScreen } from "../ui/FormScreen";
import { PasswordField } from "../ui/PasswordField";
import { Txt } from "../ui/Txt";

export function SignIn() {
  const colors = useColors();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = () => {
    if (busy) return;
    if (!username.trim() || !password) return setProblem("Enter your username and password.");
    setProblem("");
    setBusy(true);
    signIn(username.trim(), password)
      .then(() => router.dismissTo("/"))
      .catch((error: Error) => setProblem(error.message))
      .finally(() => setBusy(false));
  };

  return (
    <FormScreen title="Sign in" lede="Welcome back.">
      <Field
        label="Username"
        // Or an iPhone may open it on the keyboard last used, such as Japanese.
        keyboardType="ascii-capable"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <PasswordField
        inputRef={passwordRef}
        value={password}
        onChangeText={setPassword}
        autoComplete="current-password"
        onSubmitEditing={submit}
      />
      {problem ? (
        <Txt color={colors.cancel} accessibilityLiveRegion="polite">
          {problem}
        </Txt>
      ) : null}
      <Button label="Sign in" busy={busy} onPress={submit} />
      <Button label="Create an account" variant="ghost" onPress={() => router.replace("/sign-up")} />
    </FormScreen>
  );
}
