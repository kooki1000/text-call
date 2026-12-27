import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { APP_NAME } from "../../../shared/app";
import { cleanName } from "../../../shared/protocol";
import { socket } from "../socket";
import { loadName, saveName, saveSeat } from "../storage";
import { Caret } from "../ui/Caret";
import { PhoneIcon } from "../ui/icons";
import { NameField } from "../ui/NameField";
import { Screen } from "../ui/Screen";

export function Home() {
  const navigate = useNavigate();
  const [name, setName] = useState(loadName);
  const [calling, setCalling] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const newCall = () => {
    const clean = cleanName(name);
    if (!clean) return nameRef.current?.focus();
    if (calling) return;
    saveName(clean);
    setCalling(true);
    socket.emit("create", clean, (call) => {
      setCalling(false);
      if (!call) return;
      saveSeat(call.id, call.key);
      void navigate({ to: "/c/$id", params: { id: call.id } });
    });
  };

  return (
    <Screen>
      <header {...stylex.props(styles.hero)}>
        <div {...stylex.props(styles.brand)}>{APP_NAME}</div>
        <div {...stylex.props(styles.pitch)}>
          <Heading level={1} color="inherit">
            A phone call,
            <br />
            made of typing
            <Caret />
          </Heading>
          <p {...stylex.props(styles.lede)}>Send a friend the link and watch each other type. Nothing is saved.</p>
        </div>
      </header>
      <div {...stylex.props(styles.form)}>
        <NameField ref={nameRef} value={name} onChange={setName} onEnter={newCall} />
        <Button
          label="New call"
          variant="primary"
          size="lg"
          width="100%"
          icon={<Icon icon={PhoneIcon} xstyle={styles.glyph} />}
          isLoading={calling}
          onClick={newCall}
        />
      </div>
    </Screen>
  );
}

const styles = stylex.create({
  hero: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: 32,
    flexGrow: 1,
    paddingInline: 20,
    paddingTop: "calc(env(safe-area-inset-top, 0px) + 20px)",
    paddingBottom: 28,
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
  },
  brand: {
    fontWeight: 600,
  },
  pitch: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
  },
  lede: {
    maxWidth: 310,
    margin: 0,
    color: "color-mix(in srgb, var(--color-on-accent) 90%, transparent)",
  },
  glyph: { width: 18, height: 18 },
  form: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: 12,
    padding: 20,
    paddingBottom: "max(env(safe-area-inset-bottom, 0px), 20px)",
  },
});
