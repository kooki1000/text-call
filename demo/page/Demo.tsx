import { Link } from "@astryxdesign/core/Link";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { common } from "../../app/src/site/common";
import { APP_NAME, REPO_URL } from "../../shared/app";
import { PhoneSide } from "./PhoneSide";
import { ServerView } from "./ServerView";
import { useDemo } from "./useDemo";

/** Two phones in a call, and what the server between them sees. */
export function Demo() {
  const { call, snapshot, replaced, problem, start, setWifi } = useDemo();
  // The call whose second phone has started. Mia's starts after it, so the keyboard ends up with
  // Mia: an app takes it as it starts, and the last one keeps it.
  const [samUp, setSamUp] = useState<string>();

  return (
    <div {...stylex.props(styles.demo)}>
      <main {...stylex.props(styles.page)}>
        <PhoneSide
          who="mia"
          src={call && samUp === call.id ? call.phones.mia : undefined}
          on={snapshot?.wifi.mia ?? true}
          onWifi={(on) => setWifi("mia", on)}
          header={
            <header {...stylex.props(styles.top)}>
              <Link href={call?.site ?? "/"} type="inherit" xstyle={common.brand}>
                {APP_NAME}
              </Link>
            </header>
          }
        />
        <ServerView snapshot={snapshot} replaced={replaced} problem={problem} />
        <PhoneSide
          who="sam"
          src={call?.phones.sam}
          onUp={() => setSamUp(call?.id)}
          on={snapshot?.wifi.sam ?? true}
          onWifi={(on) => setWifi("sam", on)}
          header={
            <nav aria-label="Demo" {...stylex.props(styles.top, styles.nav)}>
              <Link type="inherit" onClick={start} xstyle={common.navLink}>
                Start over
              </Link>
              <Link href={REPO_URL} type="inherit" xstyle={common.navLink}>
                Code
              </Link>
            </nav>
          }
        />
      </main>
    </div>
  );
}

// Below this there isn't room for the server between the phones, so it goes under them.
const narrow = "@container (max-width: 1079px)";

const styles = stylex.create({
  demo: {
    containerType: "inline-size",
    backgroundColor: colorVars["--color-background-body"],
    color: colorVars["--color-text-primary"],
    lineHeight: 1.35,
  },
  page: {
    // The width of a phone's screen.
    "--w": { default: "clamp(264px, 24.6cqw, 480px)", [narrow]: "clamp(200px, calc(47cqw - 62px), 480px)" },
    display: "grid",
    gridTemplateAreas: { default: '"mia server sam"', [narrow]: '"mia sam" "server server"' },
    gridTemplateColumns: { default: "auto minmax(0, 1fr) auto", [narrow]: "minmax(0, 1fr) minmax(0, 1fr)" },
    gridTemplateRows: { default: "minmax(0, 1fr)", [narrow]: "auto auto" },
    height: { default: "100vh", [narrow]: "auto" },
    minHeight: { default: 620, [narrow]: 0 },
    minWidth: { default: 0, [narrow]: 600 },
  },
  top: {
    display: "flex",
    alignItems: "center",
    alignSelf: "stretch",
    flexShrink: 0,
    height: 44,
    paddingInline: 14,
    marginBottom: 22,
  },
  nav: {
    justifyContent: "flex-end",
    gap: 32,
  },
});
