import { Button } from "@astryxdesign/core/Button";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { signIn, type Problem } from "../account/client";
import { AuthScreen, ErrorLine, PasswordField, UsernameField } from "../account/parts";

export function SignIn({ onDone }: { onDone: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<Problem>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    if (!username || !password) return setProblem({ message: "Enter your username and password." });
    setBusy(true);
    const failed = await signIn(username, password);
    setBusy(false);
    if (!failed) return onDone();
    setProblem(failed);
  };

  return (
    <AuthScreen title="Sign in" sub="Welcome back.">
      <form
        noValidate
        {...stylex.props(styles.form)}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <UsernameField
          value={username}
          onChange={(value) => {
            setUsername(value);
            setProblem(undefined);
          }}
        />
        <PasswordField
          value={password}
          autoComplete="current-password"
          onChange={(value) => {
            setPassword(value);
            setProblem(undefined);
          }}
        />
        {problem && <ErrorLine>{problem.message}</ErrorLine>}
        <Button type="submit" label="Sign in" variant="primary" size="lg" width="100%" isLoading={busy} />
        <Button label="Create an account" variant="ghost" size="lg" width="100%" href="/signup" xstyle={styles.link} />
      </form>
    </AuthScreen>
  );
}

const styles = stylex.create({
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  link: {
    color: "var(--color-text-accent)",
  },
});
