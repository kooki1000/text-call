/** What the signing in and account screens share. */

import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { MAX_USERNAME } from "../../../shared/account";
import { SiteNav } from "../site/SiteNav";
import { Field } from "../ui/Field";
import { BackIcon } from "../ui/icons";
import { BlueTitle, Split, WideHeading } from "../ui/Split";

/** Sign in and Create account: the title on blue, the form under it. */
export function AuthScreen({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <Split
      nav={<SiteNav label="Site" xstyle={styles.links} />}
      phone={
        <>
          <Back />
          <BlueTitle title={title}>{sub}</BlueTitle>
        </>
      }
    >
      <WideHeading>{title}</WideHeading>
      {children}
    </Split>
  );
}

/** The arrow at the top of a blue block, back to the start screen. */
export function Back() {
  const navigate = useNavigate();
  return (
    <div>
      <IconButton
        label="Back"
        variant="ghost"
        icon={<Icon icon={BackIcon} size="lg" xstyle={styles.glyph} />}
        onClick={() => void navigate({ to: "/call" })}
        xstyle={styles.back}
      />
    </div>
  );
}

interface TextProps {
  value: string;
  onChange: (value: string) => void;
  isError?: boolean;
}

/** Letters, digits and _, in lower case, as the server keeps them. */
export const cleanUsername = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, MAX_USERNAME);

export function UsernameField({ value, onChange, isError }: TextProps) {
  return (
    <Field
      label="Username"
      name="username"
      autoComplete="username"
      autoCapitalize="none"
      spellCheck={false}
      value={value}
      onChange={(next) => onChange(cleanUsername(next))}
      isError={isError}
    />
  );
}

export function PasswordField({
  value,
  onChange,
  isError,
  autoComplete,
}: TextProps & { autoComplete: "current-password" | "new-password" }) {
  const [shown, setShown] = useState(false);
  return (
    <Field
      label="Password"
      name="password"
      type={shown ? "text" : "password"}
      autoComplete={autoComplete}
      autoCapitalize="none"
      spellCheck={false}
      value={value}
      onChange={onChange}
      isError={isError}
      trailing={
        <Button label={shown ? "Hide" : "Show"} variant="ghost" onClick={() => setShown(!shown)} xstyle={styles.show} />
      }
    />
  );
}

export function ErrorLine({ children }: { children: ReactNode }) {
  return (
    <p role="alert" {...stylex.props(styles.note, styles.error)}>
      {children}
    </p>
  );
}

export function Hint({ children }: { children: ReactNode }) {
  return <p {...stylex.props(styles.note)}>{children}</p>;
}

const styles = stylex.create({
  links: {
    display: "contents",
  },
  back: {
    width: 44,
    height: 44,
    marginInlineStart: -10,
    color: colorVars["--color-on-accent"],
  },
  glyph: { width: 24, height: 24 },
  show: {
    flexShrink: 0,
    height: 44,
    color: colorVars["--color-text-accent"],
    fontWeight: 500,
  },
  // Sits close under the field it is about.
  note: {
    margin: 0,
    marginTop: -4,
    paddingInline: 16,
    fontSize: 13,
    textWrap: "pretty",
    color: colorVars["--color-text-secondary"],
  },
  error: {
    color: "light-dark(#c22d31, #ff7a7d)",
  },
});
