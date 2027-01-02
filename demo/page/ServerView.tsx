import { Heading } from "@astryxdesign/core/Heading";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { common } from "../../app/src/site/common";
import { BOX_LENGTH } from "../../shared/protocol";
import { NAMES, PHONES, SEATS } from "../shared";
import type { Snapshot } from "../shared";

interface Props {
  /** Unset while a call is being started. */
  snapshot?: Snapshot;
  /** Another tab has started a call since. */
  replaced: boolean;
  problem?: "start" | "gone";
}

/** What is going on, in a sentence. */
function describe({ snapshot, replaced, problem }: Props) {
  if (problem === "gone") return "The demo has stopped. Run it again, then reload this page.";
  if (problem === "start") return "The demo couldn’t start a call. Try Start over.";
  if (replaced) return "The demo was started again in another tab. Start over to use it here.";
  if (!snapshot) return "Starting a call…";
  if (snapshot.ended === "dropped") {
    return "The call ended, since the server only holds a dropped phone’s place for 30 seconds. Start over for a new one.";
  }
  if (snapshot.ended) return "The call ended. Start over for a new one.";
  const [away, ...more] = PHONES.filter((who) => !snapshot.wifi[who]);
  if (more.length) return "Both phones are offline, so nothing is coming in.";
  if (!away) return "The words arrive locked. Only the phones in the call can unlock them.";
  const here = NAMES[away === "mia" ? "sam" : "mia"];
  return `${NAMES[away]} is offline. The server keeps ${here}’s last line, still locked, for up to 30 seconds.`;
}

/** The row the server is holding for a phone that is offline, and for whom. */
function kept({ snapshot }: Props) {
  if (!snapshot || snapshot.ended) return;
  const [away, ...more] = PHONES.filter((who) => !snapshot.wifi[who]);
  if (!away || more.length) return;
  const row = snapshot.rows.findLast((each) => each.seat !== SEATS[away] && each.box !== undefined);
  return row && { n: row.n, for: NAMES[away] };
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** The middle of the page: everything that reaches the server, as it reads there. */
export function ServerView(props: Props) {
  const held = kept(props);
  return (
    <section {...stylex.props(styles.server)} aria-label="The server">
      <Heading level={1} xstyle={[common.h2, styles.title]}>
        Type on either phone
      </Heading>
      <p {...stylex.props(common.lede, common.dim, styles.lede)}>
        This is a real call, through the server on this computer.
      </p>
      <Heading level={2} xstyle={[common.h3, styles.subtitle]}>
        What the server sees
      </Heading>
      <p {...stylex.props(common.text, common.dim, styles.say)} aria-live="polite">
        {describe(props)}
      </p>
      <div {...stylex.props(styles.log)}>
        <div {...stylex.props(styles.fill)}>
          {/* Whole rows only, with the newest at the bottom. */}
          <div {...stylex.props(styles.rows)}>
            <ol {...stylex.props(styles.list)}>
              {props.snapshot?.rows.map((row) => (
                <li key={row.n} {...stylex.props(styles.row)}>
                  <time {...stylex.props(styles.time)}>{clock(row.at)}</time>
                  <span {...stylex.props(styles.who)}>{row.name}</span>
                  <span {...stylex.props(styles.what, row.box !== undefined && styles.locked)}>
                    {row.box ?? "Buzz"}
                  </span>
                  {held?.n === row.n && <span {...stylex.props(styles.kept)}>Kept for {held.for}</span>}
                </li>
              ))}
            </ol>
          </div>
          <p {...stylex.props(common.text, common.dim, styles.fact)}>
            Every locked line is {BOX_LENGTH.toLocaleString("en-US")} characters, however much was typed.
          </p>
        </div>
      </div>
    </section>
  );
}

// As in Demo.tsx. Imported ones can break the dev server's stylesheet.
const narrow = "@container (max-width: 1079px)";

// A little darker than the border color, which hardly shows on the grey.
const rule = "light-dark(#d9dce2, #333d4a)";

const styles = stylex.create({
  server: {
    gridArea: "server",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    minWidth: 0,
    minHeight: 0,
    paddingTop: { default: "clamp(56px, 11vh, 120px)", [narrow]: 72 },
    paddingBottom: { default: "clamp(40px, 9vh, 120px)", [narrow]: 72 },
    paddingInline: { default: 40, [narrow]: 46 },
    backgroundColor: colorVars["--color-background-muted"],
  },
  title: {
    fontSize: { default: "min(52px, calc(3.2cqw + 3px))", [narrow]: 44 },
  },
  lede: {
    marginTop: 16,
  },
  subtitle: {
    marginTop: { default: "clamp(28px, 5.5vh, 56px)", [narrow]: 36 },
    marginBottom: 6,
  },
  // Two lines, so the list doesn't jump when someone goes offline.
  say: {
    minHeight: { default: "2.7em", [narrow]: 0 },
    textWrap: "pretty",
  },
  log: {
    position: "relative",
    flexGrow: 0,
    flexShrink: { default: 1, [narrow]: 0 },
    flexBasis: { default: 384, [narrow]: "auto" },
    height: { default: null, [narrow]: 340 },
    minHeight: 120,
    marginTop: 20,
  },
  fill: {
    position: "absolute",
    inset: 0,
    display: "flex",
    flexDirection: "column",
  },
  rows: {
    display: "flex",
    flexDirection: "column-reverse",
    flexShrink: 0,
    maxHeight: "calc(round(down, 100% - 31px, 44px) + 1px)",
    overflow: "hidden",
  },
  list: {
    margin: 0,
    marginBottom: "auto",
    padding: 0,
    listStyle: "none",
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: 16,
    height: { default: 44, ":last-child": 45 },
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: rule,
    borderBottomWidth: { default: 0, ":last-child": 1 },
    borderBottomStyle: "solid",
    borderBottomColor: rule,
    fontSize: 15,
  },
  time: {
    flexShrink: 0,
    width: 36,
    fontVariantNumeric: "tabular-nums",
    color: colorVars["--color-text-secondary"],
  },
  who: {
    flexShrink: 0,
    minWidth: 36,
    maxWidth: 96,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    fontWeight: 600,
  },
  what: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  locked: {
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: 13,
    color: colorVars["--color-text-secondary"],
  },
  kept: {
    flexShrink: 0,
    fontWeight: 500,
    color: colorVars["--color-text-accent"],
  },
  fact: {
    paddingTop: 12,
    fontSize: 13,
  },
});
