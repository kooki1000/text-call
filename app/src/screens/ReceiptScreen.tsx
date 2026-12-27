import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useState } from "react";
import { closingLine, type Receipt } from "../../../shared/receipt";
import { drawReceipt } from "../receipt/drawReceipt";
import { letters, sharedRows, whoAndWhen } from "../../../shared/receiptRows";
import { ShareIcon } from "../ui/icons";
import { Screen } from "../ui/Screen";

/** What everyone gets after hanging up. */
export function ReceiptScreen({ receipt, onDone }: { receipt: Receipt; onDone: () => void }) {
  const [image, setImage] = useState<Awaited<ReturnType<typeof drawReceipt>>>();
  const [showing, setShowing] = useState(false);
  const [openedOn] = useState(() => new Date());
  const { corner, columns, rows } = letters(receipt);
  const group = receipt.people.length > 2;

  // Drawn ahead of time: a phone only opens its share sheet straight from a tap.
  useEffect(() => {
    let current = true;
    void drawReceipt(receipt).then((drawn) => current && setImage(drawn));
    return () => {
      current = false;
    };
  }, [receipt]);

  const share = () => {
    if (!image) return;
    // The share sheet needs HTTPS. Without it, the picture can be saved by hand.
    if (navigator.canShare?.({ files: [image.file] })) {
      void navigator.share({ files: [image.file] }).catch(() => {});
    } else setShowing(true);
  };

  return (
    <Screen>
      <div {...stylex.props(styles.paper, group && styles.longPaper)}>
        <div {...stylex.props(styles.title)}>Call receipt</div>
        <div {...stylex.props(styles.headline)}>
          <Heading level={1}>{closingLine(receipt)}</Heading>
          <Text color="secondary">{whoAndWhen(receipt, openedOn)}</Text>
        </div>
        <dl {...stylex.props(styles.list)}>
          {sharedRows(receipt).map(([label, value]) => (
            <div key={label} {...stylex.props(styles.row)}>
              <dt {...stylex.props(styles.label)}>{label}</dt>
              <dd {...stylex.props(styles.value)}>{value}</dd>
            </div>
          ))}
        </dl>
        <table {...stylex.props(styles.table)}>
          <thead>
            <tr>
              <th {...stylex.props(styles.column, styles.start)}>{corner || <VisuallyHidden>Count</VisuallyHidden>}</th>
              {columns.map((column, index) => (
                <th key={index} {...stylex.props(styles.column, styles.number, group && index === 1 && styles.wide)}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ label, values }, row) => (
              <tr key={row}>
                <th
                  {...stylex.props(
                    styles.cell,
                    group && styles.low,
                    group && styles.person,
                    styles.label,
                    styles.start,
                  )}
                >
                  {label}
                </th>
                {values.map((value, index) => (
                  <td key={index} {...stylex.props(styles.cell, group && styles.low, styles.value)}>
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div {...stylex.props(styles.actions)}>
        <Button
          label="Share receipt"
          variant="primary"
          size="lg"
          width="100%"
          icon={<Icon icon={ShareIcon} />}
          isLoading={!image}
          onClick={share}
        />
        <Button label="Done" variant="ghost" size="lg" width="100%" onClick={onDone} xstyle={styles.done} />
      </div>
      <Dialog isOpen={showing} onOpenChange={setShowing}>
        <div {...stylex.props(styles.saved)}>
          {image && <img src={image.url} alt={closingLine(receipt)} {...stylex.props(styles.picture)} />}
          <Text color="secondary" justify="center">
            Press and hold the picture to save it.
          </Text>
          <Button label="Close" variant="secondary" size="lg" width="100%" onClick={() => setShowing(false)} />
        </div>
      </Dialog>
    </Screen>
  );
}

// Below this height the mockup's spacing would push rows out of sight.
const short = "@media (max-height: 750px)";
// Too low even then, so the rows scroll and fade out to show there are more.
const tiny = "@media (max-height: 660px)";
// A group's receipt has more rows, so it runs out of room sooner.
const tinyForGroup = "@media (max-height: 800px)";

const styles = stylex.create({
  // Scrolls on a short screen, so the buttons under it stay in reach.
  paper: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
    overflowY: "auto",
    gap: { default: 24, [short]: 12 },
    paddingInline: 20,
    paddingTop: "calc(env(safe-area-inset-top, 0px) + 20px)",
    paddingBottom: { default: 0, [tiny]: 32 },
    maskImage: { default: "none", [tiny]: "linear-gradient(black calc(100% - 32px), transparent)" },
  },
  longPaper: {
    paddingBottom: { default: 0, [tinyForGroup]: 32 },
    maskImage: { default: "none", [tinyForGroup]: "linear-gradient(black calc(100% - 32px), transparent)" },
  },
  // The margins add to the gap between blocks, to space them as in the mockup.
  title: {
    marginBottom: { default: 12, [short]: 0 },
    fontWeight: 600,
  },
  headline: {
    display: "flex",
    flexDirection: "column",
    gap: { default: 16, [short]: 8 },
    marginBottom: { default: 8, [short]: 0 },
    overflowWrap: "anywhere",
  },
  list: {
    margin: 0,
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: 52,
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
  },
  label: {
    fontWeight: 400,
    color: colorVars["--color-text-secondary"],
  },
  value: {
    margin: 0,
    fontWeight: 500,
    textAlign: "right",
    fontVariantNumeric: "tabular-nums",
  },
  table: {
    width: "100%",
    marginTop: 4,
    tableLayout: "fixed",
    borderCollapse: "collapse",
  },
  column: {
    padding: 0,
    paddingBottom: 8,
    fontSize: 13,
    fontWeight: 400,
    textAlign: "right",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    color: colorVars["--color-text-secondary"],
  },
  number: {
    width: 72,
    paddingInlineStart: 8,
  },
  // "Taken back" is a longer word than a name gets room for.
  wide: {
    width: 96,
  },
  cell: {
    height: 52,
    padding: 0,
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
  },
  // A group has a row for each person, so they're lower.
  low: {
    height: 44,
  },
  start: {
    textAlign: "start",
  },
  // A long name is cut off. The labels a two-person receipt has here wrap instead.
  person: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: 4,
    paddingInline: 20,
    paddingTop: { default: 20, [short]: 12 },
    paddingBottom: {
      default: "max(env(safe-area-inset-bottom, 0px), 20px)",
      [short]: "max(env(safe-area-inset-bottom, 0px), 12px)",
    },
  },
  done: {
    color: colorVars["--color-text-accent"],
    fontWeight: 500,
  },
  saved: {
    display: "flex",
    flexDirection: "column",
    gap: 12,
  },
  // Small enough to show whole above the button.
  picture: {
    alignSelf: "center",
    maxWidth: "100%",
    maxHeight: "50dvh",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: colorVars["--color-border"],
  },
});
