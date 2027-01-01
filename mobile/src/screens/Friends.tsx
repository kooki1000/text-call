import { router, useFocusEffect } from "expo-router";
import { useCallback, useState, type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Person } from "../../../shared/protocol";
import { useStartCall } from "../call/useStartCall";
import type { Account } from "../lib/account";
import { useBriefly } from "../call/useBriefly";
import { acceptFriend, removeFriend, useFriends } from "../lib/friends";
import { useConnected } from "../lib/socket";
import { useSavedName } from "../lib/storage";
import { useColors } from "../theme";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { AddPersonIcon, CloseIcon, LinkIcon, PhoneIcon } from "../ui/icons";
import { Screen } from "../ui/Screen";
import { Sheet } from "../ui/Sheet";
import { Txt } from "../ui/Txt";
import { AddFriend } from "./AddFriend";
import { Offline } from "./Unanswered";

/** A signed-in phone's first screen. */
export function Friends({ account }: { account: Account }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const connected = useConnected();
  const list = useFriends();
  const { calling, byLink, friend: ring } = useStartCall();
  const savedName = useSavedName();
  const [adding, setAdding] = useState(false);
  /** Who you're being asked about removing. */
  const [removing, setRemoving] = useState<Person>();
  /** A friend you tried to call while they didn't have Ringtype open. */
  const [away, setAway] = useState<Person>();
  const [failed, showFailed] = useBriefly(4000);

  // This screen stays behind a call, yours or a friend's. A sheet left open would cover it.
  useFocusEffect(
    useCallback(
      () => () => {
        setAway(undefined);
        setAdding(false);
        setRemoving(undefined);
      },
      [],
    ),
  );

  const call = (friend: Person) =>
    void ring(friend.username).then((why) => {
      if (why === "offline") setAway(friend);
      // Without a connection, the line under the header already says so.
      if (why === "failed" && connected) showFailed();
    });
  const linkCall = () => byLink(savedName || account.name);

  if (away) {
    return <Offline friend={away} busy={calling} onLink={linkCall} onDone={() => setAway(undefined)} />;
  }

  const online = list?.friends.filter((friend) => friend.online) ?? [];
  const offline = list?.friends.filter((friend) => !friend.online) ?? [];
  const none = list && !list.friends.length && !list.requests.length && !list.sent.length;

  return (
    <Screen blueTop>
      <View style={[styles.header, { paddingTop: insets.top + 20, backgroundColor: colors.accent }]}>
        <Txt
          size={40}
          weight="semibold"
          color={colors.onAccent}
          accessibilityRole="header"
          maxFontSizeMultiplier={1.1}
          style={styles.title}
        >
          Friends
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add a friend"
          onPress={() => setAdding(true)}
          style={[styles.round, { backgroundColor: colors.strip }]}
        >
          <AddPersonIcon color={colors.onAccent} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Your account" onPress={() => router.push("/account")}>
          <Avatar name={account.name} size={44} onBlue />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {!connected && (
          <Txt color={colors.secondary} accessibilityLiveRegion="polite" style={styles.offline}>
            Can’t reach the server. Trying again…
          </Txt>
        )}
        {none && (
          <View style={styles.empty}>
            <Txt size={28} weight="semibold" accessibilityRole="header">
              No friends yet
            </Txt>
            <Txt color={colors.secondary} style={styles.emptyText}>
              Add someone by their username, or give them yours. You’re @{account.username}.
            </Txt>
          </View>
        )}
        <Section title="Friend requests" people={list?.requests ?? []}>
          {(person) => (
            <Row person={person}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Decline ${person.name}`}
                onPress={() => removeFriend(person.username)}
                style={[styles.round, { backgroundColor: colors.field }]}
              >
                <CloseIcon color={colors.text} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Accept ${person.name}`}
                onPress={() => acceptFriend(person.username)}
                style={[styles.accept, { backgroundColor: colors.accent }]}
              >
                <Txt weight="semibold" color={colors.onAccent}>
                  Accept
                </Txt>
              </Pressable>
            </Row>
          )}
        </Section>
        <Section title="Online" people={online}>
          {(person) => (
            <Row person={person} onPress={() => call(person)} onLongPress={() => setRemoving(person)}>
              <View style={[styles.round, { backgroundColor: colors.field }]}>
                <PhoneIcon color={colors.link} size={18} />
              </View>
            </Row>
          )}
        </Section>
        <Section title="Offline" people={offline}>
          {(person) => (
            <Row person={person} onPress={() => call(person)} onLongPress={() => setRemoving(person)}>
              <View style={styles.round}>
                <PhoneIcon color={colors.secondary} size={18} />
              </View>
            </Row>
          )}
        </Section>
        <Section title="Sent requests" people={(list?.sent ?? []).map((username) => ({ username, name: "" }))}>
          {(person) => (
            <Row person={person} detail="Waiting for them to accept">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Cancel your request to ${person.username}`}
                hitSlop={8}
                onPress={() => removeFriend(person.username)}
              >
                <Txt weight="medium" color={colors.link}>
                  Cancel
                </Txt>
              </Pressable>
            </Row>
          )}
        </Section>
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        {failed && (
          <Txt size={13} color={colors.cancel} accessibilityLiveRegion="polite" style={styles.failed}>
            Couldn’t start the call. Try again.
          </Txt>
        )}
        {none && <Button label="Add a friend" icon={AddPersonIcon} onPress={() => setAdding(true)} />}
        <Button label="Call with a link" variant="secondary" icon={LinkIcon} busy={calling} onPress={linkCall} />
        <Button label="Join with a link" variant="ghost" onPress={() => router.push("/join")} />
      </View>

      <AddFriend you={account.username} isOpen={adding} onClose={() => setAdding(false)} />
      <Sheet title={`Remove ${removing?.name}?`} isOpen={!!removing} onClose={() => setRemoving(undefined)}>
        <Txt color={colors.secondary}>You won’t see each other in Friends anymore. {removing?.name} isn’t told.</Txt>
        <Button
          label="Remove friend"
          variant="secondary"
          color={colors.cancel}
          // The usual grey is the sheet's own color in dark mode.
          style={{ backgroundColor: colors.dialogField }}
          onPress={() => {
            if (removing) removeFriend(removing.username);
            setRemoving(undefined);
          }}
        />
        <Button label="Keep" variant="ghost" onPress={() => setRemoving(undefined)} />
      </Sheet>
    </Screen>
  );
}

function Section({
  title,
  people,
  children,
}: {
  title: string;
  people: Person[];
  children: (person: Person) => ReactNode;
}) {
  const colors = useColors();
  if (!people.length) return null;
  return (
    <View>
      <Txt size={13} weight="medium" color={colors.secondary} accessibilityRole="header" style={styles.label}>
        {title}
      </Txt>
      {people.map((person, index) => (
        <View key={person.username}>
          {index > 0 && <View style={[styles.rule, { backgroundColor: colors.border }]} />}
          {children(person)}
        </View>
      ))}
    </View>
  );
}

interface RowProps {
  person: Person;
  /** Under the name, instead of the username. */
  detail?: string;
  /** With these, the whole row is one button that calls them. */
  onPress?: () => void;
  onLongPress?: () => void;
  /** At the end of the row. */
  children?: ReactNode;
}

/** An avatar with a name over a username. */
function Row({ person, detail, onPress, onLongPress, children }: RowProps) {
  const colors = useColors();
  const name = person.name || `@${person.username}`;
  const who = (
    <>
      <Avatar name={person.name || person.username} size={40} />
      <View style={styles.who}>
        <Txt weight="semibold" numberOfLines={1} style={styles.name}>
          {name}
        </Txt>
        <Txt size={13} color={colors.secondary} numberOfLines={1}>
          {detail ?? `@${person.username}`}
        </Txt>
      </View>
      {children}
    </>
  );
  if (!onPress) return <View style={styles.row}>{who}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Call ${name}`}
      accessibilityActions={[{ name: "remove", label: "Remove friend" }]}
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === "remove") onLongPress?.();
      }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.field }]}
    >
      {who}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 20 },
  title: { flex: 1, lineHeight: 44, letterSpacing: -1.2 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  list: { flexGrow: 1 },
  failed: { textAlign: "center" },
  offline: { paddingHorizontal: 20, paddingTop: 16 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 20 },
  emptyText: { maxWidth: 300, textAlign: "center" },
  label: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4 },
  // Starts after the avatar.
  rule: { height: 1, marginLeft: 72, marginRight: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, height: 64, paddingHorizontal: 20 },
  who: { flex: 1 },
  name: { lineHeight: 21 },
  accept: { height: 44, paddingHorizontal: 16, borderRadius: 14, justifyContent: "center" },
  actions: { gap: 12, paddingHorizontal: 20, paddingTop: 12 },
});
