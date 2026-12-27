import { Button } from "@astryxdesign/core/Button";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { MIN_PASSWORD } from "../../../shared/account";
import { signUp, type Problem } from "../account/client";
import { AuthScreen, ErrorLine, Hint, PasswordField, UsernameField } from "../account/parts";
import { Field } from "../ui/Field";

export function SignUp({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<Problem>();
  const [busy, setBusy] = useState(false);

  const change = (set: (value: string) => void) => (value: string) => {
    set(value);
    setProblem(undefined);
  };

  const submit = async () => {
    if (busy) return;
    if (!email) return setProblem({ message: "Enter your email.", field: "email" });
    if (username.length < 3)
      return setProblem({ message: "A username needs at least 3 characters.", field: "username" });
    if (password.length < MIN_PASSWORD) {
      return setProblem({ message: `The password needs at least ${MIN_PASSWORD} characters.`, field: "password" });
    }
    setBusy(true);
    const failed = await signUp(email, username, password);
    setBusy(false);
    if (!failed) return onDone();
    setProblem(failed);
  };

  /** The line under the field at fault. */
  const under = (field: Problem["field"]) => problem?.field === field && <ErrorLine>{problem!.message}</ErrorLine>;

  return (
    <AuthScreen title="Create account" sub="Friends add you by your username. They don’t see your email.">
      <form
        noValidate
        {...stylex.props(styles.form)}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={change((value) => setEmail(value.trim()))}
          isError={problem?.field === "email"}
        />
        {under("email")}
        <UsernameField value={username} onChange={change(setUsername)} isError={problem?.field === "username"} />
        {under("username")}
        <PasswordField
          value={password}
          autoComplete="new-password"
          onChange={change(setPassword)}
          isError={problem?.field === "password"}
        />
        {under("password")}
        {problem && !problem.field && <ErrorLine>{problem.message}</ErrorLine>}
        <Hint>
          At least {MIN_PASSWORD} characters. A few words work well. It can’t be reset, so keep it somewhere safe.
        </Hint>
        <Button type="submit" label="Create account" variant="primary" size="lg" width="100%" isLoading={busy} />
        <Button label="I have an account" variant="ghost" size="lg" width="100%" href="/signin" xstyle={styles.link} />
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
