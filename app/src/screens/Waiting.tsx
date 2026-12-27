import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { MAX_PEOPLE } from "../../../shared/protocol";
import { QrCode } from "../ui/QrCode";
import { Screen } from "../ui/Screen";
import { LinkRow, ShareCode, ShareLink } from "../ui/Sharing";

interface Props {
  link: string;
  /** The last friend to turn the call down. It still rings for the others. */
  declinedBy?: string;
  onCancel: () => void;
}

/** The caller's screen while the call rings. */
export function Waiting({ link, declinedBy, onCancel }: Props) {
  return (
    <Screen>
      <div {...stylex.props(styles.middle)}>
        <div {...stylex.props(styles.pulse)}>
          <span {...stylex.props(styles.ring)} />
          {/* Drawn at 180 so the figure fills the circle. The box stays 120. */}
          <Avatar size={180} tooltip={false} xstyle={styles.avatar} />
        </div>
        <Heading level={2} accessibilityLevel={1}>
          Waiting for an answer
        </Heading>
        <p {...stylex.props(styles.hint)} aria-live="polite">
          {declinedBy
            ? `${declinedBy} declined. The link still works for anyone else.`
            : `Up to ${MAX_PEOPLE - 1} friends can join with this link. It starts when the first one answers.`}
        </p>
        <div {...stylex.props(styles.codeSpace)}>
          <QrCode link={link} xstyle={styles.code} />
        </div>
      </div>
      <div {...stylex.props(styles.actions)}>
        <ShareCode link={link} />
        <Divider xstyle={styles.divider} />
        <LinkRow link={link} />
        <ShareLink link={link} />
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
const short = "@media (max-height: 800px)";
// Too low for the avatar as well as a code that a camera can read.
const tiny = "@media (max-height: 720px)";

// The smallest phones, where every gap tightens to keep Cancel call in view.
const smallest = "@media (max-height: 620px)";

const styles = stylex.create({
  middle: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 8,
    flexGrow: 1,
    paddingInline: 20,
    paddingBottom: 8,
    paddingTop: {
      default: "calc(env(safe-area-inset-top, 0px) + min(64px, 8vh))",
      [short]: "calc(env(safe-area-inset-top, 0px) + 20px)",
      [smallest]: "calc(env(safe-area-inset-top, 0px) + 12px)",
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
    maxWidth: 300,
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
    minHeight: 120,
    marginTop: 8,
  },
  code: {
    height: "100%",
    maxHeight: 200,
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: { default: 12, [smallest]: 8 },
    paddingInline: 20,
    paddingTop: { default: 20, [smallest]: 8 },
    paddingBottom: {
      default: "max(env(safe-area-inset-bottom, 0px), 20px)",
      [smallest]: "max(env(safe-area-inset-bottom, 0px), 8px)",
    },
  },
  // Sets the code apart from the link, as in the Add people dialog.
  divider: {
    marginBlock: { default: 8, [smallest]: 4 },
  },
  cancel: {
    color: "light-dark(#c22d31, #ff7a7d)",
  },
});
