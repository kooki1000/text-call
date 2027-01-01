/** The ways to pass on a call's link, on Waiting and in the Add people dialog. */
import { setStringAsync } from "expo-clipboard";
import { shareAsync } from "expo-sharing";
import type { RefObject } from "react";
import { Platform, Pressable, Share, StyleSheet, View, type ViewInstance } from "react-native";
import { captureRef } from "react-native-view-shot";
import { APP_NAME } from "../../../shared/app";
import { useBriefly } from "../call/useBriefly";
import { useColors } from "../theme";
import { Button } from "./Button";
import { ShareIcon } from "./icons";
import { Txt } from "./Txt";

/** Takes a picture of what's on screen and opens the share sheet with it. */
export async function sharePicture(view: RefObject<ViewInstance | null>, title: string) {
  const uri = await captureRef(view, { format: "png", result: "tmpfile" });
  await shareAsync(uri.startsWith("file:") ? uri : `file://${uri}`, {
    mimeType: "image/png",
    UTI: "public.png",
    dialogTitle: title,
  });
}

/** Sends the QR code as a picture. */
export function ShareCode({ code, fill }: { code: RefObject<ViewInstance | null>; fill?: string }) {
  return (
    <Button
      label="Share QR code"
      variant="secondary"
      style={fill ? { backgroundColor: fill } : undefined}
      icon={ShareIcon}
      // Closing the sheet can land here too, and isn't a failure.
      onPress={() => void sharePicture(code, "Share QR code").catch(() => {})}
    />
  );
}

/** The link in one row, with Copy. */
export function LinkRow({ link, fill }: { link: string; fill?: string }) {
  const colors = useColors();
  const [copied, showCopied] = useBriefly(1600);

  return (
    <View style={[styles.linkRow, { backgroundColor: fill ?? colors.field }]}>
      {/* On Android a link you can select wraps instead of ending in "…". */}
      <Txt numberOfLines={1} selectable={Platform.OS === "ios"} style={styles.link}>
        {link.replace(/^https?:\/\//, "")}
      </Txt>
      <Pressable
        accessibilityRole="button"
        hitSlop={12}
        onPress={() => void setStringAsync(link).then(() => showCopied())}
      >
        <Txt weight="medium" color={colors.link}>
          {copied ? "Copied" : "Copy"}
        </Txt>
      </Pressable>
    </View>
  );
}

export function ShareLink({ link, onShared }: { link: string; onShared?: () => void }) {
  const share = () => {
    // Android has no field for a link, only for words.
    const content = Platform.OS === "ios" ? { url: link } : { message: link, title: APP_NAME };
    void Share.share(content).then(({ action }) => action === Share.sharedAction && onShared?.());
  };
  return <Button label="Share link" icon={ShareIcon} onPress={share} />;
}

const styles = StyleSheet.create({
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    height: 52,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  link: { flex: 1 },
});
