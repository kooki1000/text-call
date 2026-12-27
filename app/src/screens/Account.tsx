import { Button } from "@astryxdesign/core/Button";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { cleanName } from "../../../shared/protocol";
import { rename, signOut, type Account as SignedIn } from "../account/client";
import { AccountNav } from "../account/nav";
import { Back, ErrorLine, Hint } from "../account/parts";
import { UsernameRow } from "../friends/dialogs";
import { saveName } from "../storage";
import { NameField } from "../ui/NameField";
import { BlueTitle, Split, WideHeading } from "../ui/Split";

export function Account({ account, onSignedOut }: { account: SignedIn; onSignedOut: () => void }) {
  const [name, setName] = useState(account.name);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);

  /** Friends see the new name once it's saved. An empty field keeps the old one. */
  const save = async () => {
    const clean = cleanName(name);
    if (!clean) return setName(account.name);
    setName(clean);
    if (clean === account.name) return;
    const problem = await rename(clean);
    setError(problem?.message ?? "");
    if (!problem) saveName(clean);
  };

  const leave = async () => {
    setLeaving(true);
    const problem = await signOut();
    setLeaving(false);
    if (problem) return setError(problem.message);
    onSignedOut();
  };

  return (
    <Split
      fill="body"
      nav={<AccountNav current="account" />}
      phone={
        <div {...stylex.props(styles.bar)}>
          <Back />
          <BlueTitle title="Account" />
        </div>
      }
    >
      <div {...stylex.props(styles.content)}>
        <WideHeading>Account</WideHeading>
        <NameField value={name} onChange={setName} onEnter={() => void save()} onBlur={() => void save()} />
        {error && <ErrorLine>{error}</ErrorLine>}
        <Hint>What friends see in a call.</Hint>
        <div {...stylex.props(styles.next)}>
          <UsernameRow label="Username" username={account.username} atEnd />
        </div>
        <Hint>What friends type to add you. It can’t be changed.</Hint>
        <div {...stylex.props(styles.next, styles.row)}>
          <span {...stylex.props(styles.label)}>Email</span>
          <span {...stylex.props(styles.value)}>{account.email}</span>
        </div>
        <Hint>Only you can see this.</Hint>
        <div {...stylex.props(styles.out)}>
          <Button
            label="Sign out"
            variant="secondary"
            size="lg"
            width="100%"
            isLoading={leaving}
            onClick={() => void leave()}
            xstyle={styles.signOut}
          />
        </div>
      </div>
    </Split>
  );
}

const wide = "@media (min-width: 901px)";

const styles = stylex.create({
  bar: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  content: {
    display: "flex",
    flexDirection: "column",
    flexGrow: { default: 1, [wide]: 0 },
    gap: 12,
    minHeight: 0,
    overflowY: "auto",
    paddingTop: { default: 20, [wide]: 0 },
    paddingInline: { default: 20, [wide]: 0 },
    paddingBottom: { default: "max(env(safe-area-inset-bottom, 0px), 20px)", [wide]: 0 },
  },
  next: {
    marginTop: 8,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    flexShrink: 0,
    minHeight: 52,
    paddingInline: 16,
    borderRadius: 14,
    backgroundColor: colorVars["--color-background-muted"],
  },
  label: {
    flexShrink: 0,
    color: colorVars["--color-text-secondary"],
  },
  value: {
    flexGrow: 1,
    minWidth: 0,
    textAlign: "right",
    fontWeight: 500,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  out: {
    marginTop: { default: "auto", [wide]: 12 },
    paddingTop: 8,
  },
  signOut: {
    color: "light-dark(#c22d31, #ff7a7d)",
  },
});
