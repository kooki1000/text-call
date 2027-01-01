import { useRef, useState } from "react";
import { ScrollView, StyleSheet, View, type ViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { APP_NAME } from "../../../shared/app";
import { closingLine, type Receipt } from "../../../shared/receipt";
import { letters, sharedRows, whoAndWhen } from "../../../shared/receiptRows";
import { lightColors, useColors, type Colors } from "../theme";
import { Button } from "../ui/Button";
import { ShareIcon } from "../ui/icons";
import { Screen } from "../ui/Screen";
import { sharePicture } from "../ui/Sharing";
import { Txt, titleLine } from "../ui/Txt";

/** What everyone gets after hanging up. */
export function ReceiptScreen({ receipt, onDone }: { receipt: Receipt; onDone: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const picture = useRef<ViewInstance>(null);
  const [openedOn] = useState(() => new Date());
  const [sharing, setSharing] = useState(false);

  const share = () => {
    setSharing(true);
    // Closing the sheet can land in the catch too, and isn't a failure.
    void sharePicture(picture, "Share receipt")
      .catch(() => {})
      .finally(() => setSharing(false));
  };

  return (
    <Screen>
      {/* The picture that gets shared, hidden under the screen: light whatever the phone uses. */}
      <View
        ref={picture}
        collapsable={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.picture, { backgroundColor: lightColors.background }]}
      >
        <Paper receipt={receipt} colors={lightColors} picture />
        <Txt size={13} weight="semibold" color={lightColors.secondary} allowFontScaling={false}>
          {APP_NAME}
        </Txt>
      </View>
      <View style={[styles.cover, { backgroundColor: colors.background }]}>
        {/* Scrolls on a short screen, so the buttons under it stay in reach. */}
        <ScrollView contentContainerStyle={[styles.paper, { paddingTop: insets.top + 20 }]}>
          <Paper receipt={receipt} colors={colors} openedOn={openedOn} />
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <Button label="Share receipt" icon={ShareIcon} busy={sharing} onPress={share} />
          <Button label="Done" variant="ghost" onPress={onDone} />
        </View>
      </View>
    </Screen>
  );
}

interface PaperProps {
  receipt: Receipt;
  colors: Colors;
  /** Today, to say "today" instead of the date. The picture always has the date. */
  openedOn?: Date;
  /** For sharing, so the phone's text size doesn't change it. */
  picture?: boolean;
}

function Paper({ receipt, colors, openedOn, picture }: PaperProps) {
  const { corner, columns, rows } = letters(receipt);
  const group = receipt.people.length > 2;
  const scales = !picture;
  const rule = { borderTopWidth: 1, borderTopColor: colors.border };
  // "Taken back" is a longer word than a name gets room for.
  const columnStyle = (index: number) => [styles.number, group && index === 1 && styles.wide];

  return (
    <>
      <Txt weight="semibold" color={colors.text} allowFontScaling={scales}>
        Call receipt
      </Txt>
      <View style={styles.headline}>
        <Txt
          size={40}
          weight="semibold"
          color={colors.text}
          accessibilityRole="header"
          allowFontScaling={scales}
          maxFontSizeMultiplier={1}
          style={styles.closing}
        >
          {closingLine(receipt)}
        </Txt>
        <Txt color={colors.secondary} allowFontScaling={scales}>
          {whoAndWhen(receipt, openedOn)}
        </Txt>
      </View>
      <View>
        {sharedRows(receipt).map(([label, value]) => (
          <View key={label} accessible style={[styles.row, rule]}>
            <Txt color={colors.secondary} allowFontScaling={scales}>
              {label}
            </Txt>
            <Txt weight="medium" color={colors.text} allowFontScaling={scales} style={styles.tabular}>
              {value}
            </Txt>
          </View>
        ))}
      </View>
      <View>
        <View style={styles.columns}>
          <Txt size={13} color={colors.secondary} allowFontScaling={scales} numberOfLines={1} style={styles.label}>
            {corner}
          </Txt>
          {columns.map((column, index) => (
            <Txt
              key={index}
              size={13}
              color={colors.secondary}
              allowFontScaling={scales}
              numberOfLines={1}
              style={columnStyle(index)}
            >
              {column}
            </Txt>
          ))}
        </View>
        {rows.map(({ label, values }, row) => (
          <View key={row} accessible style={[styles.row, rule, group && styles.low]}>
            <Txt
              color={colors.secondary}
              allowFontScaling={scales}
              // A long name is cut off.
              numberOfLines={group ? 1 : 2}
              style={styles.label}
            >
              {label}
            </Txt>
            {values.map((value, index) => (
              <Txt
                key={index}
                weight="medium"
                color={colors.text}
                allowFontScaling={scales}
                numberOfLines={1}
                style={[columnStyle(index), styles.tabular]}
              >
                {value}
              </Txt>
            ))}
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  picture: { position: "absolute", top: 0, left: 0, width: 390, gap: 24, paddingHorizontal: 20, paddingVertical: 32 },
  cover: { flex: 1 },
  paper: { gap: 24, paddingHorizontal: 20, paddingBottom: 8 },
  headline: { gap: 16 },
  closing: { lineHeight: titleLine(40), letterSpacing: -1.2 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52 },
  // A group has a row for each person, so they're lower.
  low: { minHeight: 44 },
  columns: { flexDirection: "row", paddingBottom: 8 },
  label: { flex: 1 },
  number: { width: 72, paddingLeft: 8, textAlign: "right" },
  wide: { width: 96 },
  tabular: { fontVariant: ["tabular-nums"] },
  actions: { gap: 4, paddingHorizontal: 20, paddingTop: 12 },
});
