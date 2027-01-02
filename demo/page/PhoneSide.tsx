import { Switch } from "@astryxdesign/core/Switch";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Phone } from "../../app/src/site/Phone";
import { NAMES } from "../shared";
import type { Who } from "../shared";

interface Props {
  who: Who;
  /** Where the phone's app is. Unset while a call is being started. */
  src?: string;
  /** Whether its Wi-Fi is on. */
  on: boolean;
  onWifi: (on: boolean) => void;
  /** Called once its app has had time to start. */
  onUp?: () => void;
  /** At the top of its column. */
  header: ReactNode;
}

/** One person's phone, with the switch for its Wi-Fi. */
export function PhoneSide({ who, src, on, onWifi, onUp, header }: Props) {
  const name = `${NAMES[who]}’s phone`;
  return (
    <div {...stylex.props(styles.side, styles[who])}>
      {header}
      <section {...stylex.props(styles.device)} aria-label={name}>
        <div {...stylex.props(styles.caption)}>
          <span>{name}</span>
          <span ref={keepTyping}>
            <Switch label="Wi-Fi" labelPosition="start" value={on} onChange={onWifi} isDisabled={!src} />
          </span>
        </div>
        <Phone xstyle={styles.phone} screenXstyle={styles.screen}>
          <App src={src} title={`The call on ${name}`} onUp={onUp} />
        </Phone>
      </section>
    </div>
  );
}

const stay = (event: MouseEvent) => event.preventDefault();

/** A click on a switch leaves the keyboard with the phone being typed on. */
function keepTyping(node: HTMLElement | null) {
  node?.addEventListener("mousedown", stay);
  return () => node?.removeEventListener("mousedown", stay);
}

/** The width of the screen the app is drawn for, and the room above it for the camera. */
const SCREEN = 390;
const CAMERA = 44;
/** Longer than a loaded app takes to start up and ask for the keyboard. */
const START_MS = 300;

/** The website in a frame, drawn as on a 390px phone and scaled to the one around it. */
function App({ src, title, onUp }: { src?: string; title: string; onUp?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry?.contentRect));
    observer.observe(box.current!);
    return () => {
      observer.disconnect();
      clearTimeout(wait.current);
    };
  }, []);

  // The app asks for the keyboard a moment after its page has loaded.
  const onLoad = () => {
    clearTimeout(wait.current);
    if (onUp) wait.current = setTimeout(onUp, START_MS);
  };

  const scale = size ? size.width / SCREEN : 0;
  return (
    <div ref={box} {...stylex.props(styles.view)}>
      {src && scale > 0 && (
        // It is on another port, so its own origin, and can't reach this page. A sandbox that
        // lets the app run and keep its seat would add nothing to that.
        // oxlint-disable-next-line react/iframe-missing-sandbox
        <iframe
          key={src}
          src={src}
          title={title}
          onLoad={onLoad}
          allow="clipboard-write; web-share"
          {...stylex.props(styles.app, styles.scaled(scale, size!.height / scale - CAMERA))}
        />
      )}
    </div>
  );
}

// As in Demo.tsx. Imported ones can break the dev server's stylesheet.
const narrow = "@container (max-width: 1079px)";

const styles = stylex.create({
  side: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    minHeight: 0,
    paddingTop: 22,
    paddingInlineStart: "clamp(32px, calc(3.6cqw - 14px), 64px)",
    paddingInlineEnd: "clamp(32px, calc(3.6cqw - 14px), 64px)",
  },
  mia: { gridArea: "mia" },
  sam: { gridArea: "sam" },
  device: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-end",
    flexGrow: 1,
    minHeight: 0,
  },
  caption: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexShrink: 0,
    height: 44,
    paddingInline: 14,
    fontSize: 15,
    fontWeight: 500,
    // The switch's label matches the name beside it.
    "--label-size": "15px",
    "--color-text-secondary": colorVars["--color-text-primary"],
  },
  // Stands on the bottom of the page, cut off where its keyboard would start.
  phone: {
    display: "flex",
    flexDirection: "column",
    flexGrow: { default: 1, [narrow]: 0 },
    minHeight: 0,
    maxHeight: "calc(var(--w) * 2.3)",
    height: { default: "auto", [narrow]: "max(420px, min(calc(var(--w) * 1.72), calc(100vh - 132px)))" },
  },
  screen: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minHeight: 0,
  },
  view: {
    position: "relative",
    overflow: "hidden",
    flexGrow: 1,
    minHeight: 0,
  },
  app: {
    position: "absolute",
    left: 0,
    width: SCREEN,
    borderWidth: 0,
    transformOrigin: "top left",
  },
  scaled: (scale: number, height: number) => ({
    top: CAMERA * scale,
    height,
    transform: `scale(${scale})`,
  }),
});
