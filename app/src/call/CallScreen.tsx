import { Avatar } from "@astryxdesign/core/Avatar";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { MAX_LINE, cleanName, lineWidth, type LineState } from "../../../shared/protocol";
import { ClearIcon, PencilIcon } from "../ui/icons";
import { NameField } from "../ui/NameField";
import { Screen } from "../ui/Screen";
import { LineView } from "./LineView";
import type { MyLine } from "./useLines";

interface Props {
  friend: { name: string; line: LineState; typing: boolean };
  mine: MyLine;
  myName: string;
  onRename: (name: string) => void;
  /** Under the friend's name: the call timer, or that they're reconnecting. */
  status?: ReactNode;
  /** At the end of the friend's header row. */
  action?: ReactNode;
  /** At the end of your header row. */
  myAction?: ReactNode;
  /** Set when your friend buzzes you. The screen shakes once each time it turns on. */
  shaking?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
}

function holdFocus(event: MouseEvent) {
  const target = event.target as Element;
  if (target.closest("textarea, input")) return;
  event.preventDefault();
  // Tapping away from the name field saves it and goes back to typing.
  const editingName = document.activeElement instanceof HTMLInputElement;
  if (editingName && !target.closest("[data-name-field]")) {
    (event.currentTarget as HTMLElement).querySelector("textarea")?.focus();
  }
}

/** Tapping the friend's half or a button shouldn't close the keyboard. */
function keepKeyboard(node: HTMLElement | null) {
  node?.addEventListener("mousedown", holdFocus);
  return () => node?.removeEventListener("mousedown", holdFocus);
}

export function CallScreen({ friend, mine, myName, onRename, status, action, myAction, shaking, inputRef }: Props) {
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const textarea = inputRef ?? ownRef;
  const nameRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  /** The name being typed, or null when it isn't being changed. */
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;
  const left = Math.max(0, MAX_LINE - lineWidth(mine.line.current));

  // A computer can start typing at once. An iPhone waits for a tap.
  useEffect(() => textarea.current?.focus(), [textarea]);

  const editName = () => {
    // The field has to exist within the tap, or an iPhone won't keep the keyboard open.
    flushSync(() => setDraft(myName));
    nameRef.current?.focus();
    nameRef.current?.select();
  };

  const saveName = () => {
    const name = cleanName(draft);
    setDraft(null);
    if (name && name !== myName) onRename(name);
  };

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
    <Screen ref={keepKeyboard} xstyle={[styles.call, shaking && styles.shaking]}>
      <section {...stylex.props(styles.half, styles.theirs)} aria-label={friend.name}>
        <header {...stylex.props(styles.header)}>
          <Avatar name={friend.name} size={40} tooltip={false} />
          <div {...stylex.props(styles.who)}>
            <div {...stylex.props(styles.name)}>{friend.name}</div>
            {status && <div {...stylex.props(styles.status)}>{status}</div>}
          </div>
          {action}
        </header>
        <LineView line={friend.line} typing={friend.typing} />
      </section>
      {/* The keyboard covers the home indicator, so its inset isn't needed then. */}
      <section
        {...stylex.props(styles.half, styles.mine, (focused || editing) && styles.keyboardOpen)}
        aria-label="You"
      >
        {editing ? (
          <div {...stylex.props(styles.nameStrip)} data-name-field>
            <NameField
              inCall
              ref={nameRef}
              value={draft}
              onChange={setDraft}
              onEnter={() => textarea.current?.focus()}
              onBlur={saveName}
            />
          </div>
        ) : (
          <div {...stylex.props(styles.header, styles.passThrough)}>
            <span {...stylex.props(styles.name, styles.you)}>You</span>
            <IconButton
              label="Change your name"
              variant="ghost"
              icon={<Icon icon={PencilIcon} size="sm" />}
              onClick={editName}
              xstyle={[styles.headerButton, styles.pencil]}
            />
            <span {...stylex.props(styles.who)} />
            {left <= 20 && (
              <Text type="supporting" color="inherit" hasTabularNumbers xstyle={styles.count}>
                {left} left
              </Text>
            )}
            {mine.line.current && (
              <IconButton
                label="Clear your line"
                variant="ghost"
                icon={<Icon icon={ClearIcon} size="md" />}
                onClick={() => mine.type("")}
                xstyle={styles.headerButton}
              />
            )}
            {myAction}
          </div>
        )}
        {/* No caret until the typing area has focus. */}
        <LineView
          mine
          line={mine.line}
          typing={mine.typing}
          caret={focused}
          placeholder={editing ? undefined : focused ? "Start typing" : "Tap to type"}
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
            const { inputType, isComposing } = event.nativeEvent as InputEvent;
            if (!value.includes("\n")) mine.type(value, isComposing);
            // Some Android keyboards add a line break without a Return key event.
            else if (inputType === "insertLineBreak") mine.enter(value.replaceAll("\n", ""));
            // A pasted line break isn't Return.
            else mine.type(value.replace(/\s*\n\s*/g, " "));
          }}
          onCompositionEnd={(event) => mine.type(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          onSelect={caretToEnd}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </section>
    </Screen>
  );
}

// Side to side, less each time.
const shake = stylex.keyframes({
  "0%": { transform: "translateX(0)" },
  "10%": { transform: "translateX(-16px)" },
  "22%": { transform: "translateX(14px)" },
  "34%": { transform: "translateX(-12px)" },
  "46%": { transform: "translateX(10px)" },
  "58%": { transform: "translateX(-8px)" },
  "70%": { transform: "translateX(6px)" },
  "82%": { transform: "translateX(-3px)" },
  "100%": { transform: "translateX(0)" },
});

const styles = stylex.create({
  shaking: {
    animationName: { default: shake, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "600ms",
    animationTimingFunction: "linear",
  },
  call: {
    "--top-inset": "max(env(safe-area-inset-top, 0px), 12px)",
    overflowY: "hidden",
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
    "--bottom-inset": "env(safe-area-inset-bottom, 0px)",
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
  // Takes the place of the header row, from one edge of the screen to the other.
  nameStrip: {
    position: "relative",
    zIndex: 2,
    flexShrink: 0,
    height: 48,
    marginTop: -4,
    marginInline: -20,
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
  pencil: {
    width: 44,
    height: 44,
    marginInlineStart: -16,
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
  // On a narrow phone these two stay whole, on one line.
  you: {
    flexShrink: 0,
  },
  count: {
    flexShrink: 0,
    whiteSpace: "nowrap",
  },
  status: {
    display: "flex",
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
