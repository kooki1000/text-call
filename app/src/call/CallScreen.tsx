import { Avatar } from "@astryxdesign/core/Avatar";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Item } from "@astryxdesign/core/Item";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { colorVars } from "@astryxdesign/core/theme/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { MAX_LINE, cleanName, lineWidth, type LineState, type SeatNumber } from "../../../shared/protocol";
import { ClearIcon, LockIcon, PencilIcon } from "../ui/icons";
import { NameField } from "../ui/NameField";
import { Screen } from "../ui/Screen";
import { LineView } from "./LineView";
import type { MyLine } from "./useLines";

interface Friend {
  seat: SeatNumber;
  name: string;
  line: LineState;
  typing: boolean;
  here: boolean;
  /** Shown beside the name in a group. */
  status?: string;
}

interface Props {
  /** One friend has the top half. More share it, a row each. */
  friends: Friend[];
  mine: MyLine;
  myName: string;
  onRename: (name: string) => void;
  /** The call timer, or what has just happened. Under the friend's name, or how many people there are. */
  status?: ReactNode;
  /** Set once the words are locked. A lock shows, and tapping the name calls this to explain it. */
  onLock?: () => void;
  /** Set while words are where the timer was. The lock makes way for them. */
  wordy?: boolean;
  /** At the end of the top row. */
  action?: ReactNode;
  /** At the end of your header row. */
  myAction?: ReactNode;
  /** Set when someone buzzes you. The screen shakes once each time it turns on. */
  shaking?: boolean;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  /**
   * Drawn inside a page as a call to try. It takes no focus on its own, and has
   * no buttons that change your name or clear your line.
   */
  embedded?: boolean;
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

/** Tapping a friend's words or a button shouldn't close the keyboard. */
function keepKeyboard(node: HTMLElement | null) {
  node?.addEventListener("mousedown", holdFocus);
  return () => node?.removeEventListener("mousedown", holdFocus);
}

export function CallScreen(props: Props) {
  const { friends, mine, myName, onRename, status, onLock, wordy, action, myAction, shaking, inputRef, embedded } =
    props;
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const textarea = inputRef ?? ownRef;
  const nameRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  /** The name being typed, or null when it isn't being changed. */
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;
  const only = friends.length === 1 ? friends[0] : undefined;
  const people = friends.length + 1;
  const left = Math.max(0, MAX_LINE - lineWidth(mine.line.current));

  // A computer can start typing at once. An iPhone waits for a tap.
  useEffect(() => {
    if (!embedded) textarea.current?.focus();
  }, [textarea, embedded]);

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
    <Screen
      ref={keepKeyboard}
      embedded={embedded}
      xstyle={[styles.call, shaking && styles.shaking, embedded && styles.embedded]}
    >
      {only ? (
        <section {...stylex.props(styles.half, styles.theirs)} aria-label={only.name}>
          <header {...stylex.props(styles.header)}>
            <Who name={only.name} status={status} onLock={onLock} wordy={wordy} avatar />
            {action}
          </header>
          <LineView line={only.line} typing={only.typing} />
        </section>
      ) : (
        <>
          <header {...stylex.props(styles.header, styles.bar)}>
            <Who name={`${people} people`} status={status} onLock={onLock} wordy={wordy} />
            {action}
          </header>
          {friends.map((friend) => (
            <FriendRow key={friend.seat} friend={friend} people={people} />
          ))}
        </>
      )}
      {/* The keyboard covers the home indicator, so its inset isn't needed then. */}
      <section
        {...stylex.props(
          styles.half,
          styles.mine,
          people === 3 && styles.mineOfThree,
          people > 3 && styles.mineOfFour,
          (focused || editing) && styles.keyboardOpen,
        )}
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
            {!embedded && (
              <IconButton
                label="Change your name"
                variant="ghost"
                icon={<Icon icon={PencilIcon} size="sm" />}
                onClick={editName}
                xstyle={[styles.headerButton, styles.pencil]}
              />
            )}
            <span {...stylex.props(styles.who)} />
            {left <= 20 && (
              <Text type="supporting" color="inherit" hasTabularNumbers xstyle={styles.count}>
                {left} left
              </Text>
            )}
            {mine.line.current && !embedded && (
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
          people={people}
          line={mine.line}
          typing={mine.typing}
          caret={focused || !!embedded}
          placeholder={editing ? undefined : focused || embedded ? "Start typing" : "Tap to type"}
        />
        <textarea
          ref={textarea}
          {...stylex.props(styles.capture)}
          aria-label={`Your words. ${only ? `${only.name} sees` : "Everyone sees"} them as you type.`}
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

interface WhoProps extends Pick<Props, "status" | "onLock" | "wordy"> {
  name: string;
  /** Beside one friend's name. */
  avatar?: boolean;
}

/** Who the call is with, over its status. A button once there's a lock to explain. */
function Who({ name, status, onLock, wordy, avatar }: WhoProps) {
  return (
    <Item
      startContent={avatar && <Avatar name={name} size={40} tooltip={false} />}
      label={<div {...stylex.props(styles.name, styles.tight)}>{name}</div>}
      description={
        status && (
          <div {...stylex.props(styles.status, styles.tight)}>
            {onLock && (
              <>
                {!wordy && <Icon icon={LockIcon} size="xsm" />}
                <VisuallyHidden>End-to-end encrypted.</VisuallyHidden>
              </>
            )}
            {status}
          </div>
        )
      }
      onClick={onLock}
      xstyle={styles.whoRow}
    />
  );
}

/** One friend in a group: their name over their words. */
function FriendRow({ friend, people }: { friend: Friend; people: number }) {
  const tight = people > 3;
  return (
    <section
      {...stylex.props(styles.half, styles.row, tight ? styles.rowOfFour : styles.rowOfThree)}
      aria-label={friend.name}
    >
      <header {...stylex.props(styles.rowHeader, tight ? styles.rowHeaderOfFour : styles.rowHeaderOfThree)}>
        <Avatar
          name={friend.name}
          size={28}
          tooltip={false}
          xstyle={tight ? styles.rowAvatarOfFour : styles.rowAvatarOfThree}
        />
        <div {...stylex.props(styles.who, styles.name)}>{friend.name}</div>
        {friend.status && (
          <Text type="supporting" xstyle={styles.rowStatus}>
            {friend.status}
          </Text>
        )}
      </header>
      <div {...stylex.props(styles.rowWords, !friend.here && styles.away)}>
        {/* Carets blinking in every row would be too much, so only whoever types has one. */}
        <LineView line={friend.line} typing={friend.typing} caret={friend.typing} people={people} />
      </div>
    </section>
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

// With the keyboard open on a small phone, a group drops its avatars and tightens
// up, which leaves each person room for a second line of words.
const tightForThree = "@container call (max-height: 399px)";
const tightForFour = "@container call (max-height: 499px)";

const styles = stylex.create({
  shaking: {
    animationName: { default: shake, "@media (prefers-reduced-motion: reduce)": "none" },
    animationDuration: "600ms",
    animationTimingFunction: "linear",
  },
  call: {
    "--top-inset": "max(env(safe-area-inset-top, 0px), 12px)",
    containerType: "size",
    containerName: "call",
    overflowY: "hidden",
    touchAction: "none",
  },
  keyboardOpen: {
    "--bottom-inset": "0px",
  },
  // Fills the phone drawn around it, with room at the top for the camera.
  embedded: {
    position: "relative",
    top: 0,
    height: "100%",
    maxWidth: "none",
    "--top-inset": "58px",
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
    flexBasis: "calc(var(--bottom-inset) + 48px + var(--mine-gap, 4px) + var(--mine-bottom, 20px))",
    gap: "var(--mine-gap, 4px)",
    paddingTop: 4,
    paddingBottom: "calc(var(--bottom-inset) + var(--mine-bottom, 20px))",
    backgroundColor: colorVars["--color-accent"],
    color: colorVars["--color-on-accent"],
    "--focus-outline-color": "#FFFFFF",
  },
  mineOfThree: {
    "--mine-bottom": { default: "20px", [tightForThree]: "12px" },
    "--mine-gap": { default: "4px", [tightForThree]: "0px" },
  },
  mineOfFour: {
    "--mine-bottom": { default: "20px", [tightForFour]: "12px" },
    "--mine-gap": { default: "4px", [tightForFour]: "0px" },
  },
  // Above everyone's rows in a group.
  bar: {
    boxSizing: "content-box",
    paddingTop: "var(--top-inset)",
    paddingInline: 20,
    paddingBottom: { default: 8, [tightForThree]: 4 },
  },
  row: {
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: colorVars["--color-border"],
    paddingBottom: "var(--row-bottom)",
  },
  rowOfThree: {
    "--row-bottom": { default: "12px", [tightForThree]: "8px" },
    flexBasis: { default: 55, [tightForThree]: 36 },
    gap: { default: 4, [tightForThree]: 2 },
    paddingTop: { default: 10, [tightForThree]: 7 },
  },
  rowOfFour: {
    "--row-bottom": { default: "12px", [tightForFour]: "8px" },
    flexBasis: { default: 55, [tightForFour]: 36 },
    gap: { default: 4, [tightForFour]: 2 },
    paddingTop: { default: 10, [tightForFour]: 7 },
  },
  rowHeader: {
    display: "flex",
    alignItems: "center",
    flexShrink: 0,
  },
  rowHeaderOfThree: {
    gap: 10,
    height: { default: 28, [tightForThree]: 18 },
    fontSize: { default: 17, [tightForThree]: 13 },
  },
  rowHeaderOfFour: {
    gap: 10,
    height: { default: 28, [tightForFour]: 18 },
    fontSize: { default: 17, [tightForFour]: 13 },
  },
  rowAvatarOfThree: { display: { default: null, [tightForThree]: "none" } },
  rowAvatarOfFour: { display: { default: null, [tightForFour]: "none" } },
  rowStatus: {
    flexShrink: 0,
  },
  rowWords: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minHeight: 0,
  },
  // Their words may be out of date.
  away: {
    color: colorVars["--color-text-secondary"],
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
    alignItems: "center",
    gap: 4,
  },
  whoRow: {
    flexGrow: 1,
    minWidth: 0,
    height: 44,
    gap: 12,
    paddingBlock: 0,
    // Room around the words for the hover shade, without moving them.
    paddingInline: 8,
    marginInline: -8,
  },
  tight: {
    lineHeight: 1.25,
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
