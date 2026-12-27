import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useRef, useState } from "react";
import { cleanName } from "../../../shared/protocol";
import { useStartCall } from "../call/start";
import { common } from "../site/common";
import { SiteNav } from "../site/SiteNav";
import { loadName, saveName } from "../storage";
import { PhoneIcon } from "../ui/icons";
import { NameField } from "../ui/NameField";
import { Brand, Pitch, Split, WideHeading } from "../ui/Split";

const lede = "Send a friend the link and watch each other type. What you type is never saved.";

/** The start screen of someone who isn't signed in. */
export function Home() {
  const [name, setName] = useState(loadName);
  const nameRef = useRef<HTMLInputElement>(null);
  const { startLink, starting } = useStartCall();

  const newCall = () => {
    const clean = cleanName(name);
    if (!clean) return nameRef.current?.focus();
    saveName(clean);
    startLink(clean);
  };

  return (
    <Split
      lede={lede}
      nav={<SiteNav label="Site" xstyle={styles.links} />}
      phone={
        <>
          <div {...stylex.props(styles.top)}>
            <Brand />
            <Link href="/" type="inherit" xstyle={common.navLink}>
              What is this?
            </Link>
          </div>
          <Pitch lede={lede} level={1} />
        </>
      }
    >
      <WideHeading>Who’s calling?</WideHeading>
      <NameField ref={nameRef} value={name} onChange={setName} onEnter={newCall} />
      <Button
        label="New call"
        variant="primary"
        size="lg"
        width="100%"
        icon={<Icon icon={PhoneIcon} xstyle={styles.glyph} />}
        isLoading={starting}
        onClick={newCall}
      />
      {/* Accounts need HTTPS, or the computer the server runs on. */}
      {window.isSecureContext && (
        <Button label="Sign in to call friends" variant="secondary" size="lg" width="100%" href="/signin" />
      )}
      <p {...stylex.props(styles.next)}>Next, you get a link to send to your friend.</p>
    </Split>
  );
}

const wide = "@media (min-width: 901px)";

const styles = stylex.create({
  top: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
  },
  links: {
    display: "contents",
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
