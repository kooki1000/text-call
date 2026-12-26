import { Avatar } from "@astryxdesign/core/Avatar";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { MAX_LINE, lineLength, type LineState } from "../../../shared/protocol";
import { ClearIcon } from "../ui/icons";
import { LineView } from "./LineView";
import type { MyLine } from "./useLines";

interface Props {
  friend: { name: string; line: LineState; typing: boolean };
  mine: MyLine;
  /** Under the friend's name: the call timer, or that they're reconnecting. */
  status?: string;
  /** At the end of the friend's header row. */
  action?: ReactNode;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

function holdFocus(event: MouseEvent) {
  if (!(event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement)) {
    event.preventDefault();
  }
}

/** Tapping the friend's half or a button shouldn't close the keyboard. */
function keepKeyboard(node: HTMLElement) {
  node.addEventListener("mousedown", holdFocus);
  return () => node.removeEventListener("mousedown", holdFocus);
}

export function CallScreen({ friend, mine, status, action, inputRef }: Props) {
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const textarea = inputRef ?? ownRef;
  const [focused, setFocused] = useState(false);
  const left = MAX_LINE - lineLength(mine.line.current);

  // A computer can start typing at once. An iPhone waits for a tap.
  useEffect(() => textarea.current?.focus(), [textarea]);

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // While composing, Return picks a word instead of ending the line.
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    mine.enter();
  };

  // The visible caret is always at the end, so typing has to happen there too.
  const caretToEnd = () => {
    const box = textarea.current;
    if (box && box.selectionStart === box.selectionEnd && box.selectionStart !== box.value.length) {
      box.setSelectionRange(box.value.length, box.value.length);
    }
  };

  return (
    // The keyboard covers the home indicator, so its inset isn't needed then.
    <main ref={keepKeyboard} {...stylex.props(styles.screen, focused && styles.keyboardOpen)}>
      <section {...stylex.props(styles.half, styles.theirs)} aria-label={friend.name}>
        <header {...stylex.props(styles.header)}>
          <Avatar name={friend.name} size={40} tooltip={false} />
          <div {...stylex.props(styles.who)}>
            <div {...stylex.props(styles.name)}>{friend.name}</div>
            {status && (
              <Text type="supporting" display="block" hasTabularNumbers>
                {status}
              </Text>
            )}
          </div>
          {action}
        </header>
        <LineView line={friend.line} typing={friend.typing} />
      </section>
      <section {...stylex.props(styles.half, styles.mine)} aria-label="You">
        <div {...stylex.props(styles.header, styles.passThrough)}>
          <span {...stylex.props(styles.who, styles.name)}>You</span>
          {left <= 20 && (
            <Text type="supporting" color="inherit" hasTabularNumbers>
              {left} left
            </Text>
          )}
          {mine.line.current && (
            <IconButton
              label="Clear your line"
              variant="ghost"
              icon={<Icon icon={ClearIcon} />}
              onClick={() => mine.type("")}
              xstyle={styles.headerButton}
            />
          )}
        </div>
        {/* No caret until the typing area has focus. */}
        <LineView
          mine
          line={mine.line}
          typing={mine.typing}
          caret={focused}
          placeholder={focused ? "Start typing" : "Tap to type"}
        />
        <textarea
          ref={textarea}
          {...stylex.props(styles.capture)}
          aria-label={`Your words. ${friend.name} sees them as you type.`}
          autoComplete="off"
          enterKeyHint="enter"
          value={mine.line.current}
          onChange={(event) => {
            const { value } = event.target;
            // Some Android keyboards add a line break without a Return key event.
            if (value.includes("\n")) mine.enter(value.replaceAll("\n", ""));
            else mine.type(value, (event.nativeEvent as InputEvent).isComposing);
          }}
          onCompositionEnd={(event) => mine.type(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          onSelect={caretToEnd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </section>
    </main>
  );
}

const styles = stylex.create({
  // Fills what is left above the on-screen keyboard. See useViewport.
  screen: {
    "--top-inset": "max(env(safe-area-inset-top, 0px), 12px)",
    "--bottom-inset": "env(safe-area-inset-bottom, 0px)",
    position: "fixed",
    top: "var(--viewport-top, 0px)",
    left: 0,
    right: 0,
    height: "var(--viewport-height, 100%)",
    maxWidth: 480,
    marginInline: "auto",
    display: "flex",
    flexDirection: "column",
    backgroundColor: colorVars["--color-background-body"],
    color: colorVars["--color-text-primary"],
    touchAction: "none",
  },
  keyboardOpen: {
    "--bottom-inset": "0px",
  },
  half: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    paddingInline: 20,
    flexGrow: 1,
    flexShrink: 1,
  },
  // The flex bases are what surrounds each text area, so both areas come out equal.
  theirs: {
    flexBasis: "calc(var(--top-inset) + 72px)",
    gap: 8,
    paddingTop: "var(--top-inset)",
    paddingBottom: 20,
  },
  mine: {
    flexBasis: "calc(var(--bottom-inset) + 72px)",
    gap: 4,
    paddingTop: 4,
    paddingBottom: "calc(var(--bottom-inset) + 20px)",
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
  },
  header: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
    gap: 12,
    height: 44,
  },
  // Taps on the header text reach the typing area underneath.
  passThrough: {
    pointerEvents: "none",
  },
  headerButton: {
    color: colorVars["--color-on-accent"],
    position: "relative",
    zIndex: 2,
    pointerEvents: "auto",
  },
  who: {
    flexGrow: 1,
    minWidth: 0,
    lineHeight: 1.25,
  },
  name: {
    fontWeight: 600,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  // The typing area covers your half and is invisible.
  capture: {
    position: "absolute",
    inset: 0,
    zIndex: 1,
    width: "100%",
    height: "100%",
    borderWidth: 0,
    padding: 0,
    resize: "none",
    opacity: 0,
    // Smaller text would make iOS zoom in on focus.
    fontSize: 17,
    cursor: "text",
  },
});
