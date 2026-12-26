import { Heading, Text } from "@astryxdesign/core/Text";
import { colorVars, spacingVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { APP_NAME } from "../../shared/app";

export function App() {
  return (
    <main {...stylex.props(styles.screen)}>
      <Heading level={1}>{APP_NAME}</Heading>
      <Text color="secondary">A phone call made of typing.</Text>
    </main>
  );
}

const styles = stylex.create({
  screen: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    gap: spacingVars["--spacing-2"],
    boxSizing: "border-box",
    minHeight: "100dvh",
    maxWidth: 480,
    marginInline: "auto",
    paddingInline: spacingVars["--spacing-5"],
    backgroundColor: colorVars["--color-background-body"],
  },
});
