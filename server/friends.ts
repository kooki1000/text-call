/** Who is friends with whom, kept in the accounts database. People go by username here. */

import type { Database } from "bun:sqlite";
import type { AddResult, Friends, Person } from "../shared/protocol";

/** The most requests one account can have out, counting those accepted. */
export const MAX_SENT = 200;

interface Account extends Person {
  id: string;
}

interface Row extends Person {
  accepted: number;
  /** 1 if the person whose list this is sent the request. */
  mine: number;
}

/** Call once Better Auth has made its tables. */
export function createFriends(database: Database) {
  database.run(`CREATE TABLE IF NOT EXISTS friendship (
    senderId TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
    receiverId TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
    accepted INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (senderId, receiverId),
    CHECK (senderId <> receiverId)
  )`);
  // One row for each pair, whichever of the two asked.
  database.run(`CREATE UNIQUE INDEX IF NOT EXISTS friendship_pair
    ON friendship (min(senderId, receiverId), max(senderId, receiverId))`);
  database.run("CREATE INDEX IF NOT EXISTS friendship_receiver ON friendship (receiverId)");

  const byUsername = database.query<Account, [string]>("SELECT id, username, name FROM user WHERE username = ?");
  const account = (username: string) => byUsername.get(username.trim().toLowerCase()) ?? undefined;

  const between = database.query<{ senderId: string; accepted: number }, [string, string]>(
    `SELECT senderId, accepted FROM friendship
     WHERE (senderId = ?1 AND receiverId = ?2) OR (senderId = ?2 AND receiverId = ?1)`,
  );
  const rows = database.query<Row, [string]>(
    `SELECT user.username, user.name, accepted, 1 AS mine
     FROM friendship JOIN user ON user.id = receiverId WHERE senderId = ?1
     UNION ALL
     SELECT user.username, user.name, accepted, 0 AS mine
     FROM friendship JOIN user ON user.id = senderId WHERE receiverId = ?1`,
  );
  const sentBy = database.query<{ count: number }, [string]>(
    "SELECT count(*) AS count FROM friendship WHERE senderId = ?",
  );
  const insert = database.query("INSERT INTO friendship (senderId, receiverId) VALUES (?, ?)");
  /** Only the one who was asked can accept. */
  const acceptRequest = database.query(
    "UPDATE friendship SET accepted = 1 WHERE senderId = ? AND receiverId = ? AND accepted = 0",
  );
  const drop = database.query(
    `DELETE FROM friendship
     WHERE (senderId = ?1 AND receiverId = ?2) OR (senderId = ?2 AND receiverId = ?1)`,
  );

  const rowsOf = (username: string) => {
    const me = account(username);
    return me ? rows.all(me.id) : [];
  };

  return {
    /** The whole list as its owner sees it. */
    list(username: string, isOnline: (username: string) => boolean): Friends {
      const sorted = rowsOf(username).toSorted(
        (a, b) => a.name.localeCompare(b.name) || a.username.localeCompare(b.username),
      );
      return {
        friends: sorted
          .filter((row) => row.accepted)
          .map((row) => ({ username: row.username, name: row.name, online: isOnline(row.username) })),
        requests: sorted
          .filter((row) => !row.accepted && !row.mine)
          .map((row) => ({ username: row.username, name: row.name })),
        // By username alone, so asking someone doesn't tell you what they call themselves.
        sent: sorted
          .filter((row) => !row.accepted && row.mine)
          .map((row) => row.username)
          .toSorted(),
      };
    },

    /**
     * Sends a request, or accepts theirs if they asked first. `changed` is the
     * other person, when there is something new for both of them to see.
     */
    add(username: string, other: string): { result: AddResult; changed?: string } {
      const me = account(username);
      const them = account(other);
      if (!me) return { result: null };
      if (!them) return { result: "unknown" };
      if (them.id === me.id) return { result: "self" };
      const known = between.get(me.id, them.id);
      if (known?.accepted) return { result: "friends" };
      if (known?.senderId === me.id) return { result: "sent" };
      if (known) {
        acceptRequest.run(them.id, me.id);
        return { result: "friends", changed: them.username };
      }
      if (sentBy.get(me.id)!.count >= MAX_SENT) return { result: "tooMany" };
      insert.run(me.id, them.id);
      return { result: "sent", changed: them.username };
    },

    /** Accepts their request. Returns their username, or nothing if there was none. */
    accept(username: string, other: string): string | undefined {
      const me = account(username);
      const them = account(other);
      if (!me || !them) return;
      return acceptRequest.run(them.id, me.id).changes ? them.username : undefined;
    },

    /** Ends a friendship, declines their request or takes back yours. */
    remove(username: string, other: string): string | undefined {
      const me = account(username);
      const them = account(other);
      if (!me || !them) return;
      return drop.run(me.id, them.id).changes ? them.username : undefined;
    },

    /** `other`, if the two are friends. */
    friend(username: string, other: string): Person | undefined {
      const me = account(username);
      const them = account(other);
      if (!me || !them || !between.get(me.id, them.id)?.accepted) return;
      return { username: them.username, name: them.name };
    },

    /** Everyone who is told when this person comes or goes. */
    friendsOf: (username: string) =>
      rowsOf(username)
        .filter((row) => row.accepted)
        .map((row) => row.username),

    /** Everyone whose list shows this person's name: friends, and those they've asked. */
    seenBy: (username: string) =>
      rowsOf(username)
        .filter((row) => row.accepted || row.mine)
        .map((row) => row.username),

    nameOf: (username: string) => account(username)?.name ?? "",
  };
}

export type FriendsStore = ReturnType<typeof createFriends>;
