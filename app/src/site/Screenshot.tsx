import * as stylex from "@stylexjs/stylex";
import buzzedDark from "./screenshots/buzzed-dark.webp";
import buzzedLight from "./screenshots/buzzed-light.webp";
import emojiDark from "./screenshots/emoji-dark.webp";
import emojiLight from "./screenshots/emoji-light.webp";
import groupDark from "./screenshots/group-dark.webp";
import groupLight from "./screenshots/group-light.webp";
import incomingDark from "./screenshots/incoming-dark.webp";
import incomingLight from "./screenshots/incoming-light.webp";
import liveDark from "./screenshots/live-dark.webp";
import liveLight from "./screenshots/live-light.webp";
import waitingDark from "./screenshots/waiting-dark.webp";
import waitingLight from "./screenshots/waiting-light.webp";

// Taken from the app at 390px wide, twice as sharp.
const screens = {
  waiting: { light: waitingLight, dark: waitingDark, height: 810 },
  incoming: { light: incomingLight, dark: incomingDark, height: 640 },
  live: { light: liveLight, dark: liveDark, height: 640 },
  buzzed: { light: buzzedLight, dark: buzzedDark, height: 640 },
  emoji: { light: emojiLight, dark: emojiDark, height: 640 },
  group: { light: groupLight, dark: groupDark, height: 750 },
};

/** A screen of the app, in the page's theme. */
export function Screenshot({ name, alt }: { name: keyof typeof screens; alt: string }) {
  const { light, dark, height } = screens[name];
  return (
    <picture>
      <source srcSet={dark} media="(prefers-color-scheme: dark)" />
      <img
        src={light}
        alt={alt}
        width={390}
        height={height}
        loading="lazy"
        decoding="async"
        {...stylex.props(styles.image)}
      />
    </picture>
  );
}

const styles = stylex.create({
  image: {
    display: "block",
    width: "100%",
    height: "auto",
  },
});
