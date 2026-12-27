import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { APP_NAME } from "../../../shared/app";
import { cleanName } from "../../../shared/protocol";
import { common } from "../site/common";
import { SiteNav } from "../site/SiteNav";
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
    // On a phone this is one column. A computer gets two, with the site's links.
    <Screen xstyle={styles.screen}>
      <header {...stylex.props(styles.hero)}>
        <div {...stylex.props(styles.top)}>
          <Link href="/" type="inherit" xstyle={common.brand}>
            <span translate="no">{APP_NAME}</span>
          </Link>
          <Link href="/" type="inherit" xstyle={[common.navLink, styles.what]}>
            What is this?
          </Link>
        </div>
        <div {...stylex.props(styles.pitch)}>
          <Heading level={1} color="inherit" xstyle={styles.title}>
            A phone call,
            <br />
            made of typing
            <Caret />
          </Heading>
          <p {...stylex.props(styles.lede)}>Send a friend the link and watch each other type. Nothing is saved.</p>
        </div>
      </header>
      <div {...stylex.props(styles.side)}>
        <SiteNav label="Main" xstyle={styles.nav} />
        <div {...stylex.props(styles.form)}>
          <Heading level={2} xstyle={styles.ask}>
            Who’s calling?
          </Heading>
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
          <p {...stylex.props(styles.next)}>Next, you get a link to send to your friend.</p>
        </div>
      </div>
    </Screen>
  );
}

// Media queries are written out in each file. Imported ones can reach the dev
// server's CSS before they are filled in, which breaks the whole stylesheet.
const wide = "@media (min-width: 901px)";
const tiny = "@media (max-width: 379px)";

// Room for the headline's second line at full size.
const roomy = "@media (min-width: 1160px)";

const styles = stylex.create({
  screen: {
    display: { default: "flex", [wide]: "grid" },
    gridTemplateColumns: { default: null, [wide]: "repeat(2, minmax(0, 1fr))" },
    gridTemplateRows: { default: null, [wide]: "minmax(560px, 1fr)" },
    maxWidth: { default: 480, [wide]: "none" },
  },
  hero: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: 32,
    flexGrow: 1,
    paddingInline: { default: 20, [wide]: 64 },
    paddingTop: {
      default: "calc(env(safe-area-inset-top, 0px) + 12px)",
      [wide]: "calc(env(safe-area-inset-top, 0px) + 22px)",
    },
    paddingBottom: { default: 28, [wide]: 64 },
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
    "--focus-outline-color": "#FFFFFF",
  },
  top: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  // A computer has the site's links instead.
  what: {
    display: { default: "inline-flex", [wide]: "none" },
  },
  pitch: {
    display: "flex",
    flexDirection: "column",
    gap: { default: 16, [wide]: 20 },
  },
  title: {
    fontSize: { default: 40, [tiny]: 36, [wide]: 48, [roomy]: 64 },
    lineHeight: { default: 1.1, [wide]: 1.04 },
    letterSpacing: { default: "-0.03em", [wide]: "-0.04em" },
  },
  lede: {
    maxWidth: { default: 310, [wide]: 380 },
    margin: 0,
    fontSize: { default: null, [wide]: 20 },
    lineHeight: { default: null, [wide]: 1.5 },
    color: "color-mix(in srgb, var(--color-on-accent) 90%, transparent)",
  },
  side: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    padding: { default: 20, [wide]: 0 },
    paddingInline: { default: 20, [wide]: 64 },
    paddingBottom: {
      default: "max(env(safe-area-inset-bottom, 0px), 20px)",
      [wide]: 64,
    },
  },
  nav: {
    display: { default: "none", [wide]: "flex" },
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 32,
    height: 88,
    flexShrink: 0,
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    width: "100%",
    maxWidth: { default: null, [wide]: 380 },
    margin: { default: 0, [wide]: "auto" },
    paddingBottom: { default: 0, [wide]: 24 },
  },
  ask: {
    display: { default: "none", [wide]: "block" },
    marginBottom: 12,
    letterSpacing: "-0.02em",
  },
  next: {
    display: { default: "none", [wide]: "block" },
    margin: 0,
    marginTop: 4,
    fontSize: 15,
    textAlign: "center",
    color: colorVars["--color-text-secondary"],
  },
  glyph: { width: 18, height: 18 },
});
