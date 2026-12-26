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
import { personRows, sharedRows, whoAndWhen } from "../receipt/rows";
import { ShareIcon } from "../ui/icons";
import { Screen } from "../ui/Screen";

/** What both people get after hanging up. */
export function ReceiptScreen({ receipt, onDone }: { receipt: Receipt; onDone: () => void }) {
  const [image, setImage] = useState<Awaited<ReturnType<typeof drawReceipt>>>();
  const [showing, setShowing] = useState(false);
  const [openedOn] = useState(() => new Date());
  const [first, second] = receipt.people;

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
      <div {...stylex.props(styles.paper)}>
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
              <th>
                <VisuallyHidden>Count</VisuallyHidden>
              </th>
              <th {...stylex.props(styles.name)}>{first.name}</th>
              <th {...stylex.props(styles.name)}>{second.name}</th>
            </tr>
          </thead>
          <tbody>
            {personRows(receipt).map(([label, mine, theirs]) => (
              <tr key={label}>
                <th {...stylex.props(styles.cell, styles.label, styles.start)}>{label}</th>
                <td {...stylex.props(styles.cell, styles.value)}>{mine}</td>
                <td {...stylex.props(styles.cell, styles.value)}>{theirs}</td>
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

const styles = stylex.create({
  // Scrolls on a short screen, so the buttons under it stay in reach.
  paper: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
    overflowY: "auto",
    gap: 24,
    paddingInline: 20,
    paddingTop: "calc(env(safe-area-inset-top, 0px) + 20px)",
  },
  // The margins add to the gap between blocks, to space them as in the mockup.
  title: {
    marginBottom: 12,
    fontWeight: 600,
  },
  headline: {
    display: "flex",
    flexDirection: "column",
    gap: 16,
    marginBottom: 8,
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
  name: {
    width: 72,
    paddingBottom: 8,
    paddingInlineStart: 8,
    fontSize: 13,
    fontWeight: 400,
    textAlign: "right",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
    color: colorVars["--color-text-secondary"],
  },
  cell: {
    height: 52,
    padding: 0,
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
  },
  start: {
    textAlign: "start",
  },
  actions: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    gap: 4,
    padding: 20,
    paddingBottom: "max(env(safe-area-inset-bottom, 0px), 20px)",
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
