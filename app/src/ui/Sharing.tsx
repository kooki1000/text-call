/** The ways to pass on a call's link, on Waiting and in the Add people dialog. */

import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useMemo, useRef } from "react";
import { APP_NAME } from "../../../shared/app";
import { copyText } from "../lib/copyText";
import { qrPicture } from "../lib/qrPicture";
import { canShare, share } from "../lib/share";
import { useBriefly } from "../lib/useBriefly";
import { ShareIcon } from "./icons";

interface Props {
  link: string;
  /** Runs once it has been sent somewhere. */
  onShared?: () => void;
}

/** Sends the QR code as a picture. Without a share sheet, it says how to save it. */
export function ShareCode({ link, onShared }: Props) {
  const picture = useMemo(() => ({ files: [qrPicture(link).file] }), [link]);
  if (!canShare(picture)) {
    return (
      <Text type="supporting" color="secondary" justify="center">
        Press and hold the code to save it.
      </Text>
    );
  }
  return (
    <Button
      label="Share QR code"
      variant="secondary"
      size="lg"
      width="100%"
      icon={<Icon icon={ShareIcon} />}
      onClick={() => void share(picture).then((shared) => shared && onShared?.())}
      xstyle={styles.shareCode}
    />
  );
}

/** The link in one row, with Copy. */
export function LinkRow({ link }: { link: string }) {
  const [copied, showCopied] = useBriefly(1600);
  const shownLink = useRef<HTMLSpanElement>(null);

  const copy = () => {
    if (shownLink.current) void copyText(link, shownLink.current).then((done) => done && showCopied());
  };

  return (
    <div {...stylex.props(styles.linkRow)}>
      <span ref={shownLink} {...stylex.props(styles.link)}>
        {link.replace(/^https?:\/\//, "")}
      </span>
      <Button label={copied ? "Copied" : "Copy"} variant="ghost" size="sm" onClick={copy} xstyle={styles.copy} />
    </div>
  );
}

/** Missing without a share sheet, since Copy does the job there. */
export function ShareLink({ link, onShared }: Props) {
  const data = { title: APP_NAME, url: link };
  if (!canShare(data)) return null;
  return (
    <Button
      label="Share link"
      variant="primary"
      size="lg"
      width="100%"
      icon={<Icon icon={ShareIcon} />}
      onClick={() => void share(data).then((shared) => shared && onShared?.())}
    />
  );
}

const styles = stylex.create({
  shareCode: {
    backgroundColor: colorVars["--color-background-muted"],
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
});
