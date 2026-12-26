import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useRef, useState } from "react";
import { APP_NAME } from "../../../shared/app";
import { copyText } from "../lib/copyText";
import { ShareIcon } from "../ui/icons";
import { QrCode } from "../ui/QrCode";
import { Screen } from "../ui/Screen";

/** The caller's screen while the call rings. */
export function Waiting({ link, onCancel }: { link: string; onCancel: () => void }) {
  const [copied, setCopied] = useState(false);
  const shownLink = useRef<HTMLSpanElement>(null);
  // The share sheet needs HTTPS.
  const canShare = "share" in navigator;

  const copy = () => {
    if (!shownLink.current) return;
    void copyText(link, shownLink.current).then((done) => {
      if (!done) return;
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  // Closing the share sheet rejects, which isn't a failure.
  const share = () => void navigator.share({ title: APP_NAME, url: link }).catch(() => {});

  return (
    <Screen>
      <div {...stylex.props(styles.middle)}>
        <div {...stylex.props(styles.pulse)}>
          <span {...stylex.props(styles.ring)} />
          {/* Drawn at 180 so the figure fills the circle. The box stays 120. */}
          <Avatar size={180} tooltip={false} xstyle={styles.avatar} />
        </div>
        <Heading level={2} accessibilityLevel={1}>
          Waiting for your friend
        </Heading>
        <p {...stylex.props(styles.hint)}>The call starts when they open your link and answer</p>
        <div {...stylex.props(styles.codeSpace)}>
          <QrCode text={link} label="QR code that opens your call link" xstyle={styles.code} />
        </div>
      </div>
      <div {...stylex.props(styles.actions)}>
        <div {...stylex.props(styles.linkRow)}>
          <span ref={shownLink} {...stylex.props(styles.link)}>
            {link.replace(/^https?:\/\//, "")}
          </span>
          <Button label={copied ? "Copied" : "Copy"} variant="ghost" size="sm" onClick={copy} xstyle={styles.copy} />
        </div>
        {canShare && (
          <Button
            label="Share link"
            variant="primary"
            size="lg"
            width="100%"
            icon={<Icon icon={ShareIcon} />}
            onClick={share}
          />
        )}
        <Button label="Cancel call" variant="ghost" size="lg" width="100%" onClick={onCancel} xstyle={styles.cancel} />
      </div>
    </Screen>
  );
}

const grow = stylex.keyframes({
  from: { transform: "scale(1)", opacity: 0.55 },
  to: { transform: "scale(1.35)", opacity: 0 },
});

// Less space at the top leaves more for the code.
const short = "@media (max-height: 700px)";
// Too low for both the avatar and a code that a camera can read.
const tiny = "@media (max-height: 640px)";

const styles = stylex.create({
  middle: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    flexGrow: 1,
    padding: 20,
    paddingTop: {
      default: "calc(env(safe-area-inset-top, 0px) + min(84px, 10vh))",
      [short]: "calc(env(safe-area-inset-top, 0px) + 20px)",
    },
    textAlign: "center",
  },
  pulse: {
    display: { default: "block", [tiny]: "none" },
    position: "relative",
    marginBottom: 20,
  },
  ring: {
    position: "absolute",
    inset: 0,
    borderRadius: "50%",
    backgroundColor: colorVars["--color-border"],
    animationName: { default: grow, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "2s",
    animationTimingFunction: "ease-out",
    animationIterationCount: "infinite",
  },
  // The theme draws the initial from these two.
  avatar: {
    "--avatar-fill": "var(--color-border)",
    "--avatar-letter": "var(--color-text-secondary)",
    position: "relative",
    width: 120,
    height: 120,
  },
  hint: {
    maxWidth: 270,
    margin: 0,
    textWrap: "balance",
    color: colorVars["--color-text-secondary"],
  },
  // Takes the room left over, and the code shrinks to fit it.
  codeSpace: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "stretch",
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 128,
  },
  code: {
    height: "100%",
    maxHeight: 200,
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: 12,
    padding: 20,
    paddingBottom: "max(env(safe-area-inset-bottom, 0px), 20px)",
  },
  linkRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    minHeight: 52,
    paddingInline: 16,
    borderRadius: 14,
    backgroundColor: colorVars["--color-background-muted"],
  },
  link: {
    minWidth: 0,
    userSelect: "all",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  copy: {
    flexShrink: 0,
    color: colorVars["--color-text-accent"],
    fontWeight: 500,
  },
  cancel: {
    color: "light-dark(#c22d31, #ff7a7d)",
  },
});
