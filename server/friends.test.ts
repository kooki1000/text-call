import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { io, type Socket } from "socket.io-client";
import { advance, startAnswering, startCalling, type CallKeys } from "../shared/exchange";
import type { ClientToServer, Friends, Ring, SeatView, ServerToClient } from "../shared/protocol";
import { createApp } from "./app";
import { createAuth } from "./auth";
import { MAX_SENT, createFriends } from "./friends";

const database = new Database(":memory:");
database.run("PRAGMA foreign_keys = ON");
const auth = await createAuth({ database, secret: "test".repeat(8), hosts: [] });
const friends = createFriends(database);

/** An account row with no password, which is all the list needs. */
function person(username: string, name = username) {
  database.run(
    `INSERT INTO user (id, name, email, emailVerified, createdAt, updatedAt, username)
     VALUES (?1, ?2, ?3, 0, 0, 0, ?1)`,
    [username, name, `${username}@example.com`],
  );
  return username;
}

const nobody = () => false;
const ready = (keys: CallKeys) => keys as Extract<CallKeys, { state: "ready" }>;
const random = (count: number) => crypto.getRandomValues(new Uint8Array(count));
/** A caller's fingerprint, where the test doesn't go on to agree on a secret. */
const commit = "c".repeat(43);
const listOf = (username: string) => friends.list(username, nobody);

async function until(check: () => unknown) {
  for (let tries = 0; !check(); tries++) {
    if (tries > 400) throw new Error(`Never happened: ${check}`);
    await Bun.sleep(5);
  }
}

describe("the friends list", () => {
  test("sends a request, which only the one asked can accept", () => {
    const [ana, ben] = [person("ana", "Ana"), person("ben", "Ben")];
    expect(friends.add(ana, " BEN ")).toEqual({ result: "sent", changed: ben });
    // The sender learns nothing about them yet, not even their name.
    expect(listOf(ana)).toEqual({ friends: [], requests: [], sent: ["ben"] });
    expect(listOf(ben)).toEqual({ friends: [], requests: [{ username: "ana", name: "Ana" }], sent: [] });
    expect(friends.friend(ana, ben)).toBeUndefined();

    expect(friends.accept(ana, ben)).toBeUndefined();
    expect(friends.accept(ben, ana)).toBe(ana);
    expect(friends.accept(ben, ana)).toBeUndefined();
    expect(listOf(ana)).toEqual({ friends: [{ username: "ben", name: "Ben", online: false }], requests: [], sent: [] });
    expect(friends.friend(ben, ana)).toEqual({ username: "ana", name: "Ana" });
  });

  test("keeps one link for each pair, and asking someone who asked you accepts", () => {
    const [cat, dan] = [person("cat"), person("dan")];
    expect(friends.add(cat, dan).result).toBe("sent");
    expect(friends.add(cat, dan)).toEqual({ result: "sent" });
    expect(friends.add(dan, cat)).toEqual({ result: "friends", changed: cat });
    expect(friends.add(cat, dan)).toEqual({ result: "friends" });
    expect(database.query("SELECT count(*) AS n FROM friendship WHERE senderId IN ('cat', 'dan')").get()).toEqual({
      n: 1,
    });
    // The database holds to it too.
    expect(() => database.run("INSERT INTO friendship (senderId, receiverId) VALUES ('dan', 'cat')")).toThrow();
    expect(() => database.run("INSERT INTO friendship (senderId, receiverId) VALUES ('dan', 'dan')")).toThrow();
  });

  test("removes a friend, declines a request or takes one back", () => {
    const [eve, fay] = [person("eve"), person("fay")];
    for (const ender of [eve, fay]) {
      friends.add(eve, fay);
      expect(friends.remove(ender, ender === eve ? fay : eve)).toBeString();
      expect([listOf(eve), listOf(fay)]).toEqual([
        { friends: [], requests: [], sent: [] },
        { friends: [], requests: [], sent: [] },
      ]);
    }
    friends.add(eve, fay);
    friends.accept(fay, eve);
    expect(friends.remove(fay, eve)).toBe(eve);
    expect(friends.remove(fay, eve)).toBeUndefined();
  });

  test("says when there is nobody to ask", () => {
    const gus = person("gus");
    expect(friends.add(gus, "no_such_person")).toEqual({ result: "unknown" });
    expect(friends.add(gus, "gus")).toEqual({ result: "self" });
    expect(friends.add("no_such_person", gus)).toEqual({ result: null });
    expect(friends.accept(gus, "no_such_person")).toBeUndefined();
    expect(friends.remove(gus, "no_such_person")).toBeUndefined();
  });

  test("caps how many requests one account has out, and goes with the account", () => {
    const hal = person("hal");
    for (let i = 0; i < MAX_SENT; i++) expect(friends.add(hal, person(`p${i}`)).result).toBe("sent");
    const late = person("late");
    expect(friends.add(hal, late)).toEqual({ result: "tooMany" });
    // Being asked doesn't count against it.
    expect(friends.add(late, hal).result).toBe("sent");

    database.run("DELETE FROM user WHERE id = 'hal'");
    expect(listOf("p0")).toEqual({ friends: [], requests: [], sent: [] });
    expect(listOf(late)).toEqual({ friends: [], requests: [], sent: [] });
  });
});

describe("friends over a connection", () => {
  const app = createApp({ distDir: import.meta.dir, linkBase: () => "http://phone.test", auth, friends });
  let server: ReturnType<typeof app.serve>;
  const tabs: Tab[] = [];
  const cookies = new Map<string, string>();
  let addresses = 1;

  beforeAll(async () => {
    server = app.serve(0);
    for (const username of ["koki", "sam", "mia"]) {
      const response = await auth.handle(
        new Request("http://localhost:3000/api/auth/sign-up/email", {
          method: "POST",
          headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
          body: JSON.stringify({
            email: `${username}@example.com`,
            username,
            password: "ramen at nine tonight",
            name: username.toUpperCase(),
          }),
        }),
        // Sign-ups from one address are limited.
        `127.0.0.${++addresses}`,
      );
      expect(response.status).toBe(200);
      cookies.set(username, response.headers.getSetCookie()[0]!.split(";")[0]!);
    }
  });

  // Each test says who is friends with whom.
  beforeEach(() => database.run("DELETE FROM friendship"));

  afterEach(async () => {
    for (const { phone } of tabs) phone.disconnect();
    tabs.length = 0;
    // The server hears of each a moment later.
    await until(() => app.io.sockets.sockets.size === 0);
  });

  afterAll(() => void server.stop(true));

  function befriend(a: string, b: string) {
    friends.add(a, b);
    friends.accept(b, a);
  }

  type Phone = Socket<ServerToClient, ClientToServer>;
  interface Tab {
    phone: Phone;
    /** The latest of each, as a page would keep them. */
    list?: Friends;
    rings?: Ring[];
    views: SeatView[];
  }

  async function connect(username?: string) {
    const cookie = username && cookies.get(username);
    const phone: Phone = io(`http://localhost:${server.port}`, {
      transports: ["websocket"],
      forceNew: true,
      extraHeaders: cookie ? { cookie } : undefined,
    });
    const tab: Tab = { phone, views: [] };
    phone.on("friends", (list) => (tab.list = list));
    phone.on("ringing", (rings) => (tab.rings = rings));
    phone.on("call", (view) => tab.views.push(view));
    tabs.push(tab);
    await new Promise<void>((resolve) => phone.once("connect", () => resolve()));
    if (username) await until(() => tab.list && tab.rings);
    return tab;
  }

  const online = (tab: Tab, username: string) => tab.list?.friends.find((each) => each.username === username)?.online;

  test("a request arrives, is accepted, and both see who is online", async () => {
    const [koki, sam] = [await connect("koki"), await connect("sam")];
    expect(koki.list).toEqual({ friends: [], requests: [], sent: [] });
    expect(await koki.phone.emitWithAck("addFriend", "nobody_here")).toBe("unknown");
    expect(await koki.phone.emitWithAck("addFriend", "sam")).toBe("sent");
    await until(() => sam.list!.requests.length);
    expect(sam.list!.requests).toEqual([{ username: "koki", name: "KOKI" }]);
    expect(koki.list!.sent).toEqual(["sam"]);

    sam.phone.emit("acceptFriend", "koki");
    await until(() => online(koki, "sam") && online(sam, "koki"));

    // Online while any one of their tabs or devices is.
    const laptop = await connect("sam");
    sam.phone.disconnect();
    await until(() => app.io.sockets.sockets.size === 2);
    await Bun.sleep(20);
    expect(online(koki, "sam")).toBe(true);
    laptop.phone.disconnect();
    await until(() => online(koki, "sam") === false);
    const back = await connect("sam");
    await until(() => online(koki, "sam"));
    expect(online(back, "koki")).toBe(true);
  });

  test("someone signed out has no list, and can't ask, accept, remove or ring", async () => {
    befriend("koki", "sam");
    const [koki, guest] = [await connect("koki"), await connect()];
    const before = koki.list;
    expect(await guest.phone.emitWithAck("addFriend", "koki")).toBeNull();
    expect(await guest.phone.emitWithAck("callFriend", "koki", "Stranger", commit)).toBeNull();
    guest.phone.emit("removeFriend", "sam");
    guest.phone.emit("acceptFriend", "sam");
    // Answered in order, so the two before it have been handled.
    await guest.phone.emitWithAck("addFriend", "koki");
    expect(guest.list).toBeUndefined();
    expect(guest.rings).toBeUndefined();
    expect(friends.list("koki", nobody).friends).toHaveLength(1);
    expect(koki.list).toBe(before!);
  });

  test("calling a friend rings every one of their tabs, until one answers", async () => {
    befriend("koki", "sam");
    const [koki, phone, laptop, mia] = [
      await connect("koki"),
      await connect("sam"),
      await connect("sam"),
      await connect("mia"),
    ];
    const caller = startCalling(random);
    const call = await koki.phone.emitWithAck("callFriend", "sam", "", caller.commit);
    const { id, key } = call as { id: string; key: string };
    expect([typeof id, typeof key]).toEqual(["string", "string"]);
    const seated = (await koki.phone.emitWithAck("rejoin", id, key))!;
    expect(seated).toMatchObject({ view: { phase: "ringing", calling: { username: "sam", name: "SAM" } } });
    await until(() => phone.rings!.length && laptop.rings!.length);
    expect(phone.rings).toEqual([{ id, from: { username: "koki", name: "KOKI" }, commit: caller.commit }]);
    expect(mia.rings).toEqual([]);
    // A tab opened while it rings hears it too.
    expect((await connect("sam")).rings).toEqual(phone.rings!);

    // The friend pins the fingerprint from the ring before sending anything.
    const friend = startAnswering(phone.rings![0]!.commit, random)!;
    const answered = (await phone.phone.emitWithAck("answer", id, "Sam", "a".repeat(32), friend.publicKey))!;
    expect(answered.view).toMatchObject({ phase: "live", others: [{ name: "KOKI", username: "koki" }] });
    await until(() => laptop.rings!.length === 0 && koki.views.at(-1)?.phase === "live");
    expect(koki.views.at(-1)).not.toHaveProperty("calling");

    // The rest of the exchange goes through the server, and both end up with one secret.
    const mine = advance(caller.keys, id, koki.views.at(-1)!.exchange!, random);
    koki.phone.emit("reveal", id, key, mine.reveal!);
    await until(() => phone.views.at(-1)?.exchange?.reveal);
    const theirs = advance(friend.keys, id, phone.views.at(-1)!.exchange!, random);
    expect(theirs.keys).toMatchObject({ state: "ready" });
    expect(ready(theirs.keys).secret).toBe(ready(mine.keys).secret);
    expect(ready(theirs.keys).emoji).toEqual(ready(mine.keys).emoji!);
  });

  test("a friend's decline ends the call unanswered, and so do cancelling and unfriending", async () => {
    befriend("koki", "sam");
    const [koki, sam] = [await connect("koki"), await connect("sam")];
    const ring = async () => {
      const { id, key } = (await koki.phone.emitWithAck("callFriend", "sam", "Koki", commit)) as {
        id: string;
        key: string;
      };
      await koki.phone.emitWithAck("rejoin", id, key);
      await until(() => sam.rings?.[0]?.id === id);
      return { id, key };
    };
    const over = () => until(() => sam.rings!.length === 0 && koki.views.at(-1)?.phase === "missed");

    const declined = await ring();
    sam.phone.emit("decline", declined.id, "Sam");
    await over();
    expect(koki.views.at(-1)!.declinedBy).toBeUndefined();

    koki.views.length = 0;
    const cancelled = await ring();
    koki.phone.emit("hangUp", cancelled.id, cancelled.key, () => {});
    await until(() => sam.rings!.length === 0);

    await ring();
    sam.phone.emit("removeFriend", "koki");
    await over();
    await until(() => koki.list!.friends.length === 0);
    expect(await koki.phone.emitWithAck("callFriend", "sam", "Koki", commit)).toBeNull();
  });

  test("only friends can be rung, and only while they have Ringtype open", async () => {
    const [koki, mia] = [await connect("koki"), await connect("mia")];
    expect(await koki.phone.emitWithAck("callFriend", "mia", "Koki", commit)).toBeNull();
    expect(mia.rings).toEqual([]);
    await koki.phone.emitWithAck("addFriend", "mia");
    await until(() => mia.list!.requests.length);
    expect(await koki.phone.emitWithAck("callFriend", "mia", "Koki", commit)).toBeNull();
    mia.phone.emit("acceptFriend", "koki");
    await until(() => koki.list!.friends.length);
    mia.phone.disconnect();
    await until(() => online(koki, "mia") === false);
    expect(await koki.phone.emitWithAck("callFriend", "mia", "Koki", commit)).toBe("offline");
  });

  test("a new name shows on friends' lists, and guesses at usernames run out", async () => {
    befriend("koki", "mia");
    const [koki, mia] = [await connect("koki"), await connect("mia")];
    const response = await fetch(`http://localhost:${server.port}/api/auth/update-user`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: `http://localhost:${server.port}`,
        Cookie: cookies.get("mia")!,
      },
      body: JSON.stringify({ name: "Mia Ito" }),
    });
    expect(response.status).toBe(200);
    await until(() => koki.list!.friends.some((each) => each.name === "Mia Ito"));

    const results = [];
    for (let guess = 0; guess < 12; guess++) results.push(await mia.phone.emitWithAck("addFriend", `guess_${guess}`));
    expect(results.at(-1)).toBe("tooMany");
    // A new connection doesn't buy more.
    const again = await connect("mia");
    expect(await again.phone.emitWithAck("addFriend", "guess_more")).toBe("tooMany");
  });
});
