import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { APP_NAME } from "../../../shared/app";
import { PhoneIcon } from "../ui/icons";
import { Hero } from "./Hero";
import { BuzzAndEmoji, Closing, Group, HowItsBuilt, Moments, Questions, ReceiptSection, Steps } from "./sections";
import { SiteNav } from "./SiteNav";
import { common } from "./common";

/** The site's front page, which says what a text call is. The app itself starts at /call. */
export function MainPage() {
  return (
    <div {...stylex.props(styles.page)}>
      <a href="#content" {...stylex.props(styles.skip)}>
        Skip to content
      </a>
      <header {...stylex.props(common.blue, styles.top)}>
        <div {...stylex.props(common.wrap, styles.bar)}>
          <Link href="/" type="inherit" xstyle={common.brand}>
            <span translate="no">{APP_NAME}</span>
          </Link>
          <div {...stylex.props(styles.end)}>
            <SiteNav label="Main" xstyle={styles.nav} />
            <Button label="Start a call" href="/call" variant="primary" xstyle={[common.invert, styles.barButton]} />
          </div>
        </div>
      </header>
      <main id="content">
        <Hero />
        <Steps />
        <Moments />
        <BuzzAndEmoji />
        <Group />
        <ReceiptSection />
        <Questions />
        <HowItsBuilt />
      </main>
      <Closing
        action={
          <Button
            label="Start a call"
            href="/call"
            variant="primary"
            size="lg"
            icon={<Icon icon={PhoneIcon} xstyle={styles.glyph} />}
            xstyle={common.invert}
          />
        }
        links={<SiteNav label="Footer" xstyle={styles.footerNav} />}
      />
    </div>
  );
}

// Media queries are written out in each file. Imported ones can reach the dev
// server's CSS before they are filled in, which breaks the whole stylesheet.
const narrow = "@media (max-width: 900px)";

const styles = stylex.create({
  page: {
    overflowX: "clip",
    backgroundColor: colorVars["--color-background-body"],
    color: colorVars["--color-text-primary"],
    fontSize: 17,
    lineHeight: 1.5,
    touchAction: "manipulation",
  },
  // Out of sight until the keyboard reaches it.
  skip: {
    position: "absolute",
    left: 16,
    top: { default: -80, ":focus": 16 },
    zIndex: 9,
    paddingBlock: 12,
    paddingInline: 16,
    backgroundColor: "#FFFFFF",
    color: "#174FB5",
  },
  top: {
    paddingTop: "env(safe-area-inset-top, 0px)",
  },
  bar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: { default: 88, [narrow]: 76 },
  },
  end: {
    display: "flex",
    alignItems: "center",
    gap: 32,
  },
  // A phone has no room for these. They are in the footer too.
  nav: {
    display: { default: "flex", [narrow]: "none" },
    gap: 32,
  },
  barButton: {
    height: 44,
    paddingInline: 18,
  },
  glyph: { width: 18, height: 18 },
  footerNav: {
    display: "flex",
    gap: 28,
  },
});
