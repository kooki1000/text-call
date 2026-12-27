import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import { APP_NAME, REPO_URL } from "../../../shared/app";
import { Caret } from "../ui/Caret";
import { Phone } from "./Phone";
import { Screenshot } from "./Screenshot";
import receipt from "./screenshots/receipt.webp";
import { common } from "./common";
import { colors, media } from "./media.stylex";

function Title({ children, xstyle }: { children: ReactNode; xstyle?: stylex.StyleXStyles }) {
  return (
    <Heading level={2} color="inherit" xstyle={[common.h2, xstyle]}>
      {children}
    </Heading>
  );
}

const steps = [
  {
    title: "Send the link",
    text: "Share it in any chat, or show the QR code to someone next to you.",
    screen: "waiting",
    alt: "Waiting for an answer, with a QR code and a link to copy or share",
  },
  {
    title: "Their screen rings",
    text: "They see who’s calling and tap Answer or Decline.",
    screen: "incoming",
    alt: "Sam’s phone showing an incoming text call from Mia",
  },
  {
    title: "Start typing",
    text: "There’s no send button. Your half is blue and theirs is on top.",
    screen: "live",
    alt: "A call on Sam’s phone, with Mia halfway through a word",
  },
] as const;

export function Steps() {
  return (
    <section id="features" {...stylex.props(styles.steps)}>
      <div {...stylex.props(common.wrap, styles.split, styles.atBottom)}>
        <Title>Works like calling someone</Title>
        <p {...stylex.props(common.lede, common.dim)}>
          Except nobody has to talk. It’s for trains, late nights, and rooms where you can’t pick up.
        </p>
      </div>
      <ol {...stylex.props(styles.columns)}>
        {steps.map(({ title, text, screen, alt }) => (
          <li key={title} {...stylex.props(styles.step)}>
            <div {...stylex.props(styles.stepWords)}>
              <Heading level={3} xstyle={common.h3}>
                {title}
              </Heading>
              <p {...stylex.props(common.text, common.dim, styles.under)}>{text}</p>
            </div>
            <div {...stylex.props(styles.stage)}>
              <Phone xstyle={styles.stepPhone} screenXstyle={styles.cropped}>
                <Screenshot name={screen} alt={alt} />
              </Phone>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const moments = [
  ["0:06", "i was about to sleep"],
  ["0:08", "i was abou"],
  ["0:09", ""],
  ["0:11", "what’s up"],
] as const;

export function Moments() {
  return (
    <section {...stylex.props(common.blue, styles.section)}>
      <div {...stylex.props(common.wrap, styles.fiveSeven)}>
        <div>
          <Title>See what they almost said</Title>
          <p {...stylex.props(common.lede, common.dimOnBlue, styles.lead)}>
            You see every letter arrive, and every one they take back. This is five seconds of one call, as Mia saw it.
          </p>
        </div>
        <ol {...stylex.props(styles.timeline)}>
          {moments.map(([time, words]) => (
            <li key={time} {...stylex.props(styles.moment)}>
              <time dateTime={`PT${Number(time.slice(2))}S`} {...stylex.props(styles.time)}>
                {time}
              </time>
              <span {...stylex.props(styles.words)}>
                {words}
                <Caret typing />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function BuzzAndEmoji() {
  return (
    <section aria-label="Buzz and big emoji" {...stylex.props(styles.pair)}>
      <div {...stylex.props(styles.half)}>
        <div>
          <Title xstyle={styles.smallTitle}>Buzz them</Title>
          <p {...stylex.props(common.lede, common.dim, styles.halfText)}>
            Friend gone quiet? One tap shakes their whole screen.
          </p>
        </div>
        <Phone xstyle={[styles.pairPhone, styles.shaking]}>
          <Screenshot name="buzzed" alt="Sam’s phone reading Buzzed you, under Mia’s name" />
        </Phone>
      </div>
      <div {...stylex.props(styles.half, styles.second)}>
        <div>
          <Title xstyle={styles.smallTitle}>Say it with one emoji</Title>
          <p {...stylex.props(common.lede, common.dim, styles.halfText)}>
            Send an emoji on its own and it shows up big on every screen.
          </p>
        </div>
        <Phone xstyle={styles.pairPhone}>
          <Screenshot name="emoji" alt="A pointing hand emoji filling Mia’s half of the call" />
        </Phone>
      </div>
    </section>
  );
}

export function Group() {
  return (
    <section {...stylex.props(styles.group)}>
      <div {...stylex.props(common.wrap, styles.split, styles.atBottom)}>
        <div {...stylex.props(styles.groupWords)}>
          <Title>Room for four</Title>
          <p {...stylex.props(common.lede, common.dim, styles.lead)}>
            Add friends in the middle of a call with the same link. Everyone gets a row, everyone types at once, and
            anyone can leave without ending it.
          </p>
        </div>
        <div {...stylex.props(styles.stage)}>
          <Phone xstyle={styles.groupPhone}>
            <Screenshot name="group" alt="Four people typing in one call: Sam, Jun, Ana and you" />
          </Phone>
        </div>
      </div>
    </section>
  );
}

export function ReceiptSection() {
  return (
    <section {...stylex.props(common.blue, styles.section)}>
      <div {...stylex.props(common.wrap, styles.split, styles.receipt)}>
        <img
          src={receipt}
          alt="A call receipt headed Mia took back one letter in four, with the call length, longest pause and letters typed"
          width={480}
          height={767}
          loading="lazy"
          decoding="async"
          {...stylex.props(styles.paper)}
        />
        <div {...stylex.props(styles.receiptWords)}>
          <Title>Hang up, get a receipt</Title>
          <p {...stylex.props(common.lede, common.dimOnBlue, styles.lead)}>
            It counts the longest pause, the letters you typed and the ones you took back, then picks a headline. Share
            it as a picture. What you deleted stays out of it.
          </p>
        </div>
      </div>
    </section>
  );
}

const questions = [
  [
    "Does my friend need an account?",
    "No. They open the link in their phone’s browser, type a name if they like, and tap Answer.",
  ],
  [
    "Does anything get saved?",
    "No. The server holds the lines on screen only while the call lasts, and nothing is written to disk.",
  ],
  [
    "What if my phone locks or loses Wi-Fi?",
    "You have 30\u00a0seconds to come back, and the call picks up where it was.",
  ],
  [
    "Which phones does it work on?",
    "iPhones on iOS\u00a017.5 or later, and Android phones with Chrome\u00a0123 or later.",
  ],
  [
    "Can I keep it on my home screen?",
    "Yes. Add it from the browser’s menu and it opens like any other app, in light or dark.",
  ],
] as const;

export function Questions() {
  return (
    <section id="questions" {...stylex.props(styles.section)}>
      <div {...stylex.props(common.wrap, styles.fourEight)}>
        <Title>Good to know</Title>
        <dl {...stylex.props(common.text, styles.list)}>
          {questions.map(([question, answer]) => (
            <div key={question} {...stylex.props(styles.question)}>
              <dt {...stylex.props(styles.strong)}>{question}</dt>
              <dd {...stylex.props(common.text, common.dim)}>{answer}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function HowItsBuilt() {
  return (
    <section {...stylex.props(styles.built)}>
      <div {...stylex.props(common.wrap, styles.fourEight)}>
        <Heading level={2} xstyle={common.h3}>
          How it’s built
        </Heading>
        <div>
          <p {...stylex.props(common.text, common.dim)}>
            Each phone sends its whole current line about ten times a second, so autocorrect and lost updates fix
            themselves with the next one. A single <span translate="no">Bun</span> server passes the lines along over{" "}
            <span translate="no">Socket.IO</span>.
          </p>
          <p {...stylex.props(common.text, common.dim, styles.next)}>
            The app is <span translate="no">React</span> and <span translate="no">TypeScript</span>, with{" "}
            <span translate="no">Astryx</span> components and <span translate="no">StyleX</span>.{" "}
            <Link href={REPO_URL} type="inherit" xstyle={styles.codeLink}>
              Read the code on GitHub
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

/** The last word on the page, and its footer. */
export function Closing({ action, links }: { action: ReactNode; links: ReactNode }) {
  return (
    <div {...stylex.props(common.blue)}>
      <div {...stylex.props(common.wrap, styles.closing)}>
        <Heading level={2} color="inherit" aria-label="Call someone" xstyle={styles.huge}>
          Call someone
          <Caret />
        </Heading>
        <div {...stylex.props(styles.closingAction)}>{action}</div>
        <footer {...stylex.props(styles.footer)}>
          <span>
            <span translate="no">{APP_NAME}</span> is a side project, inspired by <span translate="no">Jiffcy</span>.
          </span>
          {links}
        </footer>
      </div>
    </div>
  );
}

const styles = stylex.create({
  section: {
    paddingBlock: { default: 112, [media.narrow]: 72 },
  },
  split: {
    display: "grid",
    gridTemplateColumns: { default: "repeat(2, minmax(0, 1fr))", [media.narrow]: "minmax(0, 1fr)" },
    columnGap: { default: 64, [media.narrow]: 20 },
    rowGap: 20,
  },
  atBottom: {
    alignItems: "end",
  },
  fiveSeven: {
    display: "grid",
    gridTemplateColumns: { default: "minmax(0, 5fr) minmax(0, 7fr)", [media.narrow]: "minmax(0, 1fr)" },
    alignItems: "start",
    gap: { default: 64, [media.narrow]: 36 },
  },
  fourEight: {
    display: "grid",
    gridTemplateColumns: { default: "minmax(0, 4fr) minmax(0, 8fr)", [media.narrow]: "minmax(0, 1fr)" },
    alignItems: "start",
    gap: { default: 64, [media.narrow]: 28 },
  },
  lead: {
    maxWidth: 440,
    marginTop: { default: 24, [media.narrow]: 16 },
  },
  under: {
    marginTop: 8,
  },
  next: {
    marginTop: 16,
  },
  stage: {
    display: "flex",
    justifyContent: "center",
    alignSelf: "stretch",
    alignItems: "flex-end",
    overflow: "hidden",
  },

  steps: {
    paddingTop: { default: 112, [media.narrow]: 72 },
  },
  columns: {
    display: "grid",
    gridTemplateColumns: { default: "repeat(3, minmax(0, 1fr))", [media.narrow]: "minmax(0, 1fr)" },
    margin: 0,
    marginTop: { default: 64, [media.narrow]: 36 },
    padding: 0,
    listStyleType: "none",
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
  },
  step: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: { default: 44, [media.narrow]: 28 },
    paddingTop: 32,
    backgroundColor: colorVars["--color-background-muted"],
    borderColor: colorVars["--color-border"],
    borderStyle: "solid",
    borderWidth: 0,
    borderInlineStartWidth: { default: 1, ":first-child": 0, [media.narrow]: 0 },
    borderTopWidth: { default: 0, [media.narrow]: { default: 1, ":first-child": 0 } },
  },
  stepWords: {
    maxWidth: 440,
    paddingInline: { default: 40, [media.narrow]: 20 },
  },
  stepPhone: {
    "--w": { default: "280px", [media.tiny]: "260px" },
  },
  // The waiting screen is taller than the other two.
  cropped: {
    aspectRatio: "390 / 640",
  },

  timeline: {
    margin: 0,
    padding: 0,
    listStyleType: "none",
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colors.ruleOnBlue,
  },
  moment: {
    display: "grid",
    gridTemplateColumns: { default: "72px minmax(0, 1fr)", [media.narrow]: "52px minmax(0, 1fr)" },
    alignItems: "baseline",
    paddingTop: { default: 22, [media.narrow]: 16 },
    paddingBottom: { default: 26, [media.narrow]: 18 },
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colors.ruleOnBlue,
  },
  time: {
    fontSize: 15,
    fontVariantNumeric: "tabular-nums",
  },
  words: {
    fontSize: { default: 42, [media.narrow]: 28 },
    lineHeight: 1.2,
    letterSpacing: "-0.02em",
    whiteSpace: "nowrap",
  },

  pair: {
    display: "grid",
    gridTemplateColumns: { default: "repeat(2, minmax(0, 1fr))", [media.narrow]: "minmax(0, 1fr)" },
  },
  half: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "space-between",
    gap: { default: 52, [media.narrow]: 36 },
    paddingTop: { default: 104, [media.narrow]: 72 },
    paddingInline: { default: 48, [media.narrow]: 20 },
    overflow: "hidden",
    textAlign: { default: "center", [media.narrow]: "start" },
    backgroundColor: colorVars["--color-background-muted"],
  },
  second: {
    backgroundColor: colorVars["--color-border"],
  },
  smallTitle: {
    fontSize: { default: 44, [media.narrow]: 36 },
  },
  halfText: {
    maxWidth: 400,
    marginTop: 16,
    marginInline: { default: "auto", [media.narrow]: 0 },
  },
  pairPhone: {
    "--w": { default: "340px", [media.narrow]: "290px", [media.tiny]: "260px" },
  },
  // Two outlines beside the phone, as if it were moving.
  shaking: {
    "::before": {
      content: '""',
      position: "absolute",
      inset: 0,
      bottom: -4,
      borderWidth: 2,
      borderStyle: "solid",
      borderColor: colorVars["--color-text-secondary"],
      borderRadius: "inherit",
      opacity: 0.7,
      pointerEvents: "none",
      transform: "translateX(-16px)",
      clipPath: "inset(0 calc(100% - 60px) 0 0)",
    },
    "::after": {
      content: '""',
      position: "absolute",
      inset: 0,
      bottom: -4,
      borderWidth: 2,
      borderStyle: "solid",
      borderColor: colorVars["--color-text-secondary"],
      borderRadius: "inherit",
      opacity: 0.7,
      pointerEvents: "none",
      transform: "translateX(16px)",
      clipPath: "inset(0 0 0 calc(100% - 60px))",
    },
  },

  group: {
    paddingTop: { default: 112, [media.narrow]: 72 },
  },
  groupWords: {
    alignSelf: "center",
    paddingBottom: { default: 112, [media.narrow]: 16 },
  },
  groupPhone: {
    "--w": { default: "390px", [media.narrow]: "326px", [media.tiny]: "260px" },
  },

  receipt: {
    alignItems: "center",
    rowGap: 36,
  },
  // Stacked, the words come before the picture.
  receiptWords: {
    order: { default: 0, [media.narrow]: -1 },
  },
  paper: {
    display: "block",
    width: "100%",
    maxWidth: 440,
    height: "auto",
    marginInline: "auto",
  },

  list: {
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: colorVars["--color-border"],
  },
  question: {
    display: "grid",
    gridTemplateColumns: { default: "minmax(0, 5fr) minmax(0, 7fr)", [media.narrow]: "minmax(0, 1fr)" },
    columnGap: 32,
    rowGap: 6,
    paddingBlock: { default: 24, [media.narrow]: 20 },
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
  },
  strong: {
    fontWeight: 600,
  },

  built: {
    paddingBottom: { default: 112, [media.narrow]: 72 },
  },
  codeLink: {
    fontWeight: 500,
  },

  closing: {
    paddingTop: { default: 128, [media.narrow]: 80 },
  },
  huge: {
    margin: 0,
    fontSize: { default: 104, [media.narrow]: 54, [media.tiny]: 46 },
    lineHeight: 1,
    letterSpacing: "-0.045em",
  },
  closingAction: {
    marginTop: { default: 40, [media.narrow]: 28 },
  },
  footer: {
    display: "flex",
    flexDirection: { default: "row", [media.narrow]: "column" },
    justifyContent: "space-between",
    alignItems: { default: "center", [media.narrow]: "flex-start" },
    columnGap: 32,
    rowGap: 4,
    marginTop: { default: 128, [media.narrow]: 80 },
    paddingTop: 20,
    paddingBottom: "max(env(safe-area-inset-bottom, 0px), 20px)",
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colors.ruleOnBlue,
    fontSize: 15,
  },
});
