import { StatusBar } from "expo-status-bar";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  AppState,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native";
import { KeyboardController, useKeyboardState } from "react-native-keyboard-controller";
import { useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MAX_LINE, cleanName, lineWidth, type LineState, type SeatNumber } from "../../../shared/protocol";
import { useColors } from "../theme";
import { AboveKeyboard, useKeyboardCovers } from "../ui/AboveKeyboard";
import { Avatar } from "../ui/Avatar";
import { NameField } from "../ui/Field";
import { ClearIcon, LockIcon, PencilIcon } from "../ui/icons";
import { Txt } from "../ui/Txt";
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
  status: string;
  /** Set once the words are locked. A lock shows, and tapping the name calls this to explain it. */
  onLock?: () => void;
  /** Set while words are where the timer was. The lock makes way for them. */
  wordy?: boolean;
  /** At the end of the top row. */
  action: ReactNode;
  /** At the end of your header row. */
  myAction: ReactNode;
  /** Set when someone buzzes you. The screen shakes once each time it turns on. */
  shaking: boolean;
}

export function CallScreen(props: Props) {
  const { friends, mine, myName, onRename, status, onLock, wordy, action, myAction, shaking } = props;
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardState((state) => state.isVisible);
  const keyboardCovers = useKeyboardCovers();
  const input = useRef<TextInputInstance>(null);
  const nameInput = useRef<TextInputInstance>(null);
  const [focused, setFocused] = useState(false);
  const [height, setHeight] = useState(0);
  /** The name being typed, or null when it isn't being changed. */
  const [draft, setDraft] = useState<string | null>(null);
  const editing = draft !== null;
  /** Whether you've had a keyboard since the call opened: one came up, or you typed. */
  const [hadKeyboard, setHadKeyboard] = useState(false);
  if (keyboardOpen && !hadKeyboard) setHadKeyboard(true);
  const only = friends.length === 1 ? friends[0] : undefined;
  const people = friends.length + 1;
  const left = Math.max(0, MAX_LINE - lineWidth(mine.line.current));

  // With the keyboard open on a small phone, a group drops its avatars and tightens
  // up, which leaves each person room for a full line of words. The app draws under
  // the status bar, which holds no words, so it doesn't count as room. Android sets
  // the rows of words further apart than a browser does, so the app switches sooner
  // than the website.
  const room = height - insets.top;
  const tight = height > 0 && ((people === 3 && room < 425) || (people > 3 && room < 525));

  const top = Math.max(insets.top, 12);
  // The keyboard covers the home indicator, so its inset isn't needed then.
  const bottomInset = keyboardCovers ? 0 : insets.bottom;
  const mineBottom = tight ? 12 : 20;
  const mineGap = tight ? 0 : 4;

  // An iPhone only selects the old name if the field is focused after it appears, not with autoFocus.
  useEffect(() => {
    if (editing) nameInput.current?.focus();
  }, [editing]);

  // A tap on someone else's half finishes the name, as Done does.
  const finishName = editing ? () => input.current?.focus() : undefined;

  const type = () => {
    // Android can hide the keyboard and leave the field in focus, which then ignores a focus.
    if (input.current?.isFocused() && !keyboardOpen) input.current.blur();
    input.current?.focus();
  };

  const typeAgain = useEffectEvent((mayMoveFocus: boolean) => {
    // Not over your name as you change it, since leaving that field saves it.
    if (nameInput.current?.isFocused()) return;
    // Not type(), whose blur would hide a keyboard the app can't see, such as a floating one.
    if (input.current?.isFocused()) KeyboardController.setFocusTo("current");
    else if (mayMoveFocus) input.current?.focus();
  });

  // Android drops autoFocus if the call opens before its window can take a keyboard, as when your
  // friend answers while the phone is locked or the notification shade is down. Expo Go doesn't say
  // when the window is ready, so keep asking until you've had a keyboard. After that Android brings
  // it back by itself.
  useEffect(() => {
    if (Platform.OS !== "android" || hadKeyboard) return;
    // A shade left down still counts as "active", so this can't stop at a set time. With a real
    // keyboard attached none comes up, so after half a minute leave focus wherever it has moved to.
    let tries = 60;
    const timer = setInterval(() => {
      if (AppState.currentState === "active") typeAgain(tries-- > 0);
    }, 500);
    return () => clearInterval(timer);
  }, [hadKeyboard]);

  const saveName = () => {
    const name = cleanName(draft);
    setDraft(null);
    if (name && name !== myName) onRename(name);
  };

  return (
    <AboveKeyboard style={{ flex: 1, backgroundColor: colors.background }}>
      {/* The top half is light or dark with the phone, even over a blue screen. */}
      <StatusBar style="auto" />
      <Shake shaking={shaking} onHeight={setHeight}>
        {only ? (
          <View onTouchEnd={finishName} style={[styles.half, styles.theirs, { flexBasis: top + 72, paddingTop: top }]}>
            <View style={styles.header}>
              <Who name={only.name} status={status} onLock={onLock} wordy={wordy} avatar />
              {action}
            </View>
            <LineView line={only.line} typing={only.typing} away={!only.here} />
          </View>
        ) : (
          <>
            <View style={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: tight ? 4 : 8 }}>
              <View style={styles.header}>
                <Who name={`${people} people`} status={status} onLock={onLock} wordy={wordy} />
                {action}
              </View>
            </View>
            {friends.map((friend) => (
              <FriendRow key={friend.seat} friend={friend} people={people} tight={tight} onTouchEnd={finishName} />
            ))}
          </>
        )}
        <Pressable
          accessible={false}
          onPress={type}
          style={[
            styles.half,
            {
              flexBasis: bottomInset + 48 + mineGap + mineBottom,
              gap: mineGap,
              paddingTop: 4,
              paddingBottom: bottomInset + mineBottom,
              backgroundColor: colors.accent,
            },
          ]}
        >
          {editing ? (
            <View style={styles.nameStrip}>
              <NameField
                inCall
                inputRef={nameInput}
                selectTextOnFocus
                value={draft}
                onChangeText={setDraft}
                onSubmitEditing={() => input.current?.focus()}
                submitBehavior="submit"
                onBlur={saveName}
              />
            </View>
          ) : (
            <View style={styles.header}>
              <Txt weight="semibold" color={colors.onAccent}>
                You
              </Txt>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change your name"
                onPress={() => setDraft(myName)}
                style={styles.pencil}
              >
                <PencilIcon color={colors.onAccent} />
              </Pressable>
              <View style={styles.who} />
              {left <= 20 && (
                <Txt size={13} color={colors.onAccent} style={styles.tabular}>
                  {left} left
                </Txt>
              )}
              {mine.line.current ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear your line"
                  onPress={mine.clear}
                  style={styles.clear}
                >
                  <ClearIcon color={colors.onAccent} />
                </Pressable>
              ) : null}
              {myAction}
            </View>
          )}
          {/* No caret until the typing field has focus. */}
          <LineView
            mine
            people={people}
            line={mine.line}
            typing={mine.typing}
            caret={focused}
            placeholder={editing ? undefined : focused ? "Start typing" : "Tap to type"}
          />
          {/* Out of sight: your words are drawn above, and this takes the keyboard's typing. */}
          <TextInput
            ref={input}
            accessibilityLabel={`Your words. ${only ? `${only.name} sees` : "Everyone sees"} them as you type.`}
            autoFocus
            caretHidden
            value={mine.line.current}
            onKeyPress={(event) => mine.press(event.nativeEvent.key)}
            onChangeText={(text) => {
              setHadKeyboard(true);
              mine.type(text.replace(/\s*\n\s*/g, " "));
            }}
            // Return starts a new line, and the keyboard stays.
            onSubmitEditing={mine.enter}
            submitBehavior="submit"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={styles.capture}
          />
        </Pressable>
      </Shake>
    </AboveKeyboard>
  );
}

/** Who the call is with, over its status. A button once there's a lock to explain. */
function Who({
  name,
  status,
  onLock,
  wordy,
  avatar,
}: {
  name: string;
  status: string;
  onLock?: () => void;
  wordy?: boolean;
  /** Beside one friend's name. */
  avatar?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessible={!!onLock}
      accessibilityRole={onLock ? "button" : undefined}
      accessibilityLabel={onLock ? `${name}, end-to-end encrypted, ${status}` : undefined}
      disabled={!onLock}
      onPress={onLock}
      style={styles.whoRow}
    >
      {avatar && <Avatar name={name} size={40} />}
      <View style={styles.who}>
        <Txt weight="semibold" numberOfLines={1} style={styles.tightLine}>
          {name}
        </Txt>
        <View style={styles.status}>
          {onLock && !wordy && <LockIcon color={colors.secondary} />}
          <Txt size={13} color={colors.secondary} numberOfLines={1} style={[styles.tabular, styles.statusWords]}>
            {status}
          </Txt>
        </View>
      </View>
    </Pressable>
  );
}

/** One friend in a group: their name over their words. */
function FriendRow({
  friend,
  people,
  tight,
  onTouchEnd,
}: {
  friend: Friend;
  people: number;
  tight: boolean;
  onTouchEnd?: () => void;
}) {
  const colors = useColors();
  return (
    <View
      onTouchEnd={onTouchEnd}
      style={[
        styles.half,
        {
          flexBasis: tight ? 36 : 55,
          gap: tight ? 2 : 4,
          paddingTop: tight ? 7 : 10,
          paddingBottom: tight ? 8 : 12,
          borderTopWidth: 1,
          borderTopColor: colors.border,
        },
      ]}
    >
      <View style={[styles.rowHeader, { height: tight ? 18 : 28 }]}>
        {!tight && <Avatar name={friend.name} size={28} />}
        <Txt size={tight ? 13 : 17} weight="semibold" numberOfLines={1} style={styles.who}>
          {friend.name}
        </Txt>
        {friend.status ? (
          <Txt size={13} color={colors.secondary}>
            {friend.status}
          </Txt>
        ) : null}
      </View>
      {/* Carets blinking in every row would be too much, so only whoever types has one. */}
      <LineView line={friend.line} typing={friend.typing} caret={friend.typing} people={people} away={!friend.here} />
    </View>
  );
}

// Side to side, less each time.
const SHAKES = [-16, 14, -12, 10, -8, 6, -3, 0];

function Shake({
  shaking,
  onHeight,
  children,
}: {
  shaking: boolean;
  onHeight: (height: number) => void;
  children: ReactNode;
}) {
  const still = useReducedMotion();
  const [x] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!shaking || still) return;
    const steps = SHAKES.map((toValue) =>
      Animated.timing(x, { toValue, duration: 600 / SHAKES.length, easing: Easing.linear, useNativeDriver: true }),
    );
    Animated.sequence(steps).start();
  }, [shaking, still, x]);

  return (
    <Animated.View
      style={{ flex: 1, transform: [{ translateX: x }] }}
      onLayout={(event) => onHeight(event.nativeEvent.layout.height)}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // The flex bases are what surrounds each text area, so all areas come out equal.
  half: { flexGrow: 1, flexShrink: 1, minHeight: 0, paddingHorizontal: 20 },
  theirs: { gap: 8, paddingBottom: 20 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, height: 44 },
  who: { flex: 1 },
  whoRow: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, height: 44 },
  status: { flexDirection: "row", alignItems: "center", gap: 4 },
  statusWords: { flexShrink: 1 },
  tightLine: { lineHeight: 21 },
  tabular: { fontVariant: ["tabular-nums"] },
  rowHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  // Takes the place of the header row, from one edge of the screen to the other.
  nameStrip: { height: 48, marginTop: -4, marginHorizontal: -20 },
  pencil: { width: 44, height: 44, marginLeft: -16, alignItems: "center", justifyContent: "center" },
  clear: { width: 32, height: 44, alignItems: "center", justifyContent: "center" },
  capture: { position: "absolute", bottom: 0, left: 0, width: 1, height: 1, opacity: 0 },
});
