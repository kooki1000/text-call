import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { KeyboardEvent, ReactNode } from "react";
import { BuzzButton } from "../call/BuzzButton";
import { CallScreen } from "../call/CallScreen";
import { Caret } from "../ui/Caret";
import { HangUpIcon, PhoneIcon } from "../ui/icons";
import { Phone } from "./Phone";
import { common } from "./common";
import { useDemo } from "./useDemo";

const noop = () => {};

/** A key that writes or deletes, unlike the ones that move around the page. */
const writes = ({ key, ctrlKey, metaKey }: KeyboardEvent) =>
  !ctrlKey && !metaKey && (key.length === 1 || ["Backspace", "Enter", "Process", "Dead", "Unidentified"].includes(key));

/** The headline, and a call between two phones that the visitor can type into. */
export function Hero() {
  const { mia, sam, tail, buzzed, sent, paused, takeOver, togglePause, buzz } = useDemo();

  return (
    <div {...stylex.props(common.blue)}>
      <div {...stylex.props(common.wrap, styles.hero)}>
        <div {...stylex.props(styles.say)}>
          <Heading level={1} color="inherit" aria-label="A phone call, made of typing" xstyle={styles.title}>
            A phone call,
            <br />
            <span {...stylex.props(styles.whole)}>
              made of {tail}
              <Caret />
            </span>
          </Heading>
          <p {...stylex.props(common.lede, common.dimOnBlue, styles.lede)}>
            Ring a friend from your browser and watch each other type, letter by letter. No account needed, nothing to
            install.
          </p>
          <div {...stylex.props(styles.actions)}>
            <Button
              label="Start a call"
              href="/call"
              variant="primary"
              size="lg"
              icon={<Icon icon={PhoneIcon} xstyle={styles.glyph} />}
              xstyle={common.invert}
            />
            <Link href="/#features" type="inherit" xstyle={common.navLink}>
              See how it works
            </Link>
          </div>
        </div>

        <div {...stylex.props(styles.duo)}>
          <div {...stylex.props(styles.mine)}>
            <div {...stylex.props(styles.caption)}>Try it: type on Mia’s phone</div>
            <Phone xstyle={[styles.phone, styles.typable]}>
              {/* Tapping or typing into it makes it yours. */}
              <Small onUse={takeOver}>
                <CallScreen
                  embedded
                  friends={[{ seat: 1, name: "Sam", line: sam.line, typing: sam.typing, here: true }]}
                  mine={mia}
                  myName="Mia"
                  onRename={noop}
                  status={<Status>0:42</Status>}
                  action={<EndMark />}
                  myAction={<BuzzButton sent={sent} unreachable={false} onClick={buzz} />}
                />
              </Small>
            </Phone>
          </div>

          <div
            role="presentation"
            {...stylex.props(styles.try)}
            onClick={takeOver}
            onKeyDown={(event) => writes(event) && takeOver()}
          >
            <TextInput
              label="Try it: type as Mia"
              placeholder="Say something to Sam…"
              value={mia.line.current}
              onChange={(value) => mia.type(value)}
              onEnter={() => mia.enter()}
              autoComplete="off"
              width="100%"
              controlXstyle={styles.tryBox}
            />
          </div>

          <div>
            <div {...stylex.props(styles.caption)}>
              <span>Sam’s phone</span>
              {paused !== null && (
                <Button label={paused ? "Play" : "Pause"} variant="ghost" onClick={togglePause} xstyle={styles.pause} />
              )}
            </div>
            <div {...stylex.props(buzzed && styles.shaking)}>
              <Phone xstyle={styles.phone}>
                {/* Only to look at. */}
                <Small inert>
                  <CallScreen
                    embedded
                    friends={[{ seat: 0, name: "Mia", line: mia.line, typing: mia.typing, here: true }]}
                    mine={sam}
                    myName="Sam"
                    onRename={noop}
                    status={<Status>{buzzed ? "Buzzed you!" : "0:42"}</Status>}
                    action={<EndMark />}
                    myAction={<BuzzButton sent={false} unreachable={false} onClick={noop} />}
                  />
                </Small>
              </Phone>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** A 390 × 640 screen, scaled down to the phone drawn around it. */
function Small({ children, inert, onUse }: { children: ReactNode; inert?: boolean; onUse?: () => void }) {
  return (
    // Not on focus, so tabbing through leaves the demo playing.
    <div
      role="presentation"
      {...stylex.props(styles.view)}
      inert={inert}
      onClick={onUse}
      onKeyDown={(event) => writes(event) && onUse?.()}
    >
      <div {...stylex.props(styles.app)}>{children}</div>
    </div>
  );
}

function Status({ children }: { children: ReactNode }) {
  return (
    <Text type="supporting" maxLines={1} hasTabularNumbers>
      {children}
    </Text>
  );
}

/** End call, as a picture. */
function EndMark() {
  return (
    <span {...stylex.props(styles.end)} aria-hidden="true">
      <Icon icon={HangUpIcon} size="md" />
    </span>
  );
}

const shake = stylex.keyframes({
  "15%": { transform: "translateX(-12px)" },
  "30%": { transform: "translateX(10px)" },
  "45%": { transform: "translateX(-8px)" },
  "60%": { transform: "translateX(6px)" },
  "75%": { transform: "translateX(-4px)" },
});

// Media queries are written out in each file. Imported ones can reach the dev
// server's CSS before they are filled in, which breaks the whole stylesheet.
const narrow = "@media (max-width: 900px)";
const tiny = "@media (max-width: 379px)";

// Two columns need room for both phones beside the headline. Below 1280px the
// phones shrink, and the headline grows with the width so that it clears them.
const stacked = "@media (max-width: 1079px)";
const squeezed = "@media (min-width: 1080px) and (max-width: 1279px)";

const styles = stylex.create({
  hero: {
    display: "grid",
    gridTemplateColumns: { default: "minmax(0, 1fr) auto", [stacked]: "minmax(0, 1fr)" },
    alignItems: "end",
    gap: 32,
    paddingTop: { default: 24, [stacked]: 28 },
  },
  say: {
    alignSelf: "center",
    paddingBottom: { default: 40, [stacked]: 0 },
  },
  title: {
    margin: 0,
    fontSize: { default: 64, [squeezed]: "min(64px, calc((100vw - 736px) / 7))", [narrow]: 44, [tiny]: 38 },
    lineHeight: 1.04,
    letterSpacing: "-0.04em",
  },
  whole: {
    whiteSpace: "nowrap",
  },
  lede: {
    maxWidth: 430,
    marginTop: { default: 24, [narrow]: 16 },
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    columnGap: { default: 28, [narrow]: 20 },
    rowGap: 8,
    marginTop: { default: 36, [narrow]: 24 },
  },
  glyph: { width: 18, height: 18 },
  duo: {
    display: "flex",
    flexDirection: { default: "row", [narrow]: "column" },
    justifyContent: "center",
    alignItems: { default: "flex-start", [narrow]: "center" },
    gap: { default: 20, [narrow]: 16 },
  },
  mine: {
    display: { default: "block", [narrow]: "none" },
  },
  caption: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: 44,
    paddingInline: 14,
    fontSize: 15,
    fontWeight: 500,
  },
  pause: {
    height: 44,
    paddingInline: 8,
    marginInlineEnd: -8,
    color: "inherit",
    fontSize: 15,
  },
  phone: {
    "--w": { default: "300px", [squeezed]: "250px", [narrow]: "312px", [tiny]: "260px" },
    "--zoom": { default: 0.7692, [squeezed]: 0.641, [narrow]: 0.8, [tiny]: 0.6667 },
  },
  // The typing area in it is invisible, so the phone shows where the keyboard is.
  typable: {
    outlineStyle: { default: "none", ":focus-within": "solid" },
    outlineColor: "#FFFFFF",
    outlineWidth: 2,
    outlineOffset: 4,
  },
  view: {
    width: "var(--w)",
    height: "calc(640px * var(--zoom))",
    overflow: "hidden",
  },
  app: {
    width: 390,
    height: 640,
    transform: "scale(var(--zoom))",
    transformOrigin: "0 0",
  },
  shaking: {
    animationName: { default: shake, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "600ms",
    animationTimingFunction: "ease-out",
  },
  end: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    width: 44,
    height: 44,
    borderRadius: "50%",
    backgroundColor: colorVars["--color-error"],
    color: "#FFFFFF",
  },
  try: {
    display: { default: "none", [narrow]: "block" },
    alignSelf: "stretch",
    // The label, which sits on blue.
    "--color-text-primary": "#FFFFFF",
    "--color-text-secondary": "#FFFFFF",
    "--font-weight-medium": 600,
  },
  tryBox: {
    height: 52,
    paddingInline: 16,
    borderRadius: 14,
    borderWidth: 0,
    backgroundColor: "#FFFFFF",
    outlineStyle: { default: "none", ":focus-within": "solid" },
    outlineColor: "#FFFFFF",
    outlineWidth: 2,
    outlineOffset: 3,
    "--color-text-primary": "#101319",
    "--color-text-secondary": "#5C6370",
  },
});
