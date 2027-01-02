import { Server as Engine } from "@socket.io/bun-engine";
import { Server, type Socket } from "socket.io";
import {
  BUZZ_INTERVAL_MS,
  LINES_PER_SECOND,
  LINE_BURST,
  MAX_MESSAGE_BYTES,
  cleanName,
  isPublicKey,
  isReveal,
  isSealedLine,
} from "../shared/protocol";
import type { ClientToServer, SeatNumber, Seated, ServerToClient } from "../shared/protocol";
import { AUTH_PATH, type Account, type Auth } from "./auth";
import { createCalls } from "./calls";
import type { FriendsStore } from "./friends";
import { createLimiter } from "./limiter";
import { staticFiles } from "./static";

interface SocketData {
  seat?: { id: string; number: SeatNumber };
  /** Unset for someone who isn't signed in. */
  account?: Account;
}

type Phone = Socket<ClientToServer, ServerToClient, Record<string, never>, SocketData>;

const callRoom = (id: string) => `call:${id}`;
const linkRoom = (id: string) => `link:${id}`;
/** Every connection signed in to one account. */
const userRoom = (username: string) => `user:${username}`;

interface Options {
  distDir: string;
  linkBase: () => string;
  auth: Auth;
  friends: FriendsStore;
}

function leaveSeat(phone: Phone) {
  const { seat } = phone.data;
  if (!seat) return;
  phone.data.seat = undefined;
  void phone.leave(callRoom(seat.id));
  return seat;
}

/** The app's files, its accounts, friends and calls, ready to be served on one or more ports. */
export function createApp({ distDir, linkBase, auth, friends }: Options) {
  const io = new Server<ClientToServer, ServerToClient, Record<string, never>, SocketData>({ serveClient: false });
  // A short heartbeat notices a locked phone within about ten seconds.
  const engine = new Engine({
    path: "/socket.io/",
    pingInterval: 5000,
    pingTimeout: 5000,
    maxHttpBufferSize: MAX_MESSAGE_BYTES,
  });
  io.bind(engine);

  /** The phones connected to a call right now. */
  const phonesIn = (id: string) =>
    [...(io.sockets.adapter.rooms.get(callRoom(id)) ?? [])].flatMap(
      (socketId) => io.sockets.sockets.get(socketId) ?? [],
    );

  const calls = createCalls(
    (id) => {
      for (const phone of phonesIn(id)) if (phone.data.seat) phone.emit("call", calls.view(id, phone.data.seat.number));
      io.to(linkRoom(id)).emit("link", calls.linkState(id));
    },
    undefined,
    (username) => io.to(userRoom(username)).emit("ringing", calls.ringsFor(username)),
  );

  /** Whether someone has Ringtype open, signed in. */
  const isOnline = (username: string) => (io.sockets.adapter.rooms.get(userRoom(username))?.size ?? 0) > 0;
  const sendFriends = (...usernames: string[]) => {
    for (const username of usernames) {
      if (isOnline(username)) io.to(userRoom(username)).emit("friends", friends.list(username, isOnline));
    }
  };
  // A new name shows on every list that has this person, their own connections included.
  auth.onUserChange((username) => sendFriends(username, ...friends.seenBy(username)));

  // Counted for each account, so reconnecting doesn't buy more guesses at usernames.
  const addLimits = new Map<string, () => boolean>();
  function allowAdd(username: string) {
    let allow = addLimits.get(username);
    if (!allow) addLimits.set(username, (allow = createLimiter(10, 1 / 6)));
    return allow();
  }

  function takeSeat(phone: Phone, id: string, number: SeatNumber): Seated {
    // The same seat opened again, by a reload or a second tab, replaces the old connection.
    for (const other of phonesIn(id)) if (other !== phone && other.data.seat?.number === number) leaveSeat(other);
    phone.data.seat = { id, number };
    void phone.join(callRoom(id));
    void phone.leave(linkRoom(id));
    return { view: calls.view(id, number), link: `${linkBase()}/c/${id}`, lines: calls.lines(id, number) };
  }

  io.use((phone, next) => {
    // handshake.secure is always false with the Bun engine, so the address is what tells.
    const secure = phone.handshake.url.startsWith("https:");
    void auth.accountOf(phone.handshake.headers, secure).then((account) => {
      phone.data.account = account;
      next();
    });
  });

  // Signing out drops the connection. The phone reconnects by itself and takes its seat back as a guest.
  auth.onSessionEnd((sessionId) => {
    for (const phone of io.sockets.sockets.values()) {
      if (phone.data.account?.sessionId === sessionId) phone.conn.close();
    }
  });

  io.on("connection", (phone) => {
    const allowLine = createLimiter(LINE_BURST, LINES_PER_SECOND);
    const allowRequest = createLimiter(20, 2);
    // Two at once, since a slow patch of Wi-Fi can deliver them together.
    const allowBuzz = createLimiter(2, 1000 / BUZZ_INTERVAL_MS);
    /** Set for the life of the connection. Signing out drops it. */
    const me = phone.data.account?.username;

    if (me) {
      const arrived = !isOnline(me);
      void phone.join(userRoom(me));
      phone.emit("friends", friends.list(me, isOnline));
      phone.emit("ringing", calls.ringsFor(me));
      if (arrived) sendFriends(...friends.friendsOf(me));
    }

    /** Leaves or cancels the call this phone is in, if any, without telling it. */
    const hangUp = () => {
      const seat = leaveSeat(phone);
      if (seat) calls.hangUp(seat.id, seat.number);
    };

    phone.on("create", (name, reply) => {
      if (typeof reply !== "function" || !allowRequest()) return;
      hangUp();
      reply(calls.create(name, me));
    });

    phone.on("open", (id, reply) => {
      if (typeof id !== "string" || typeof reply !== "function" || !allowRequest()) return;
      for (const room of phone.rooms) if (room.startsWith("link:")) void phone.leave(room);
      void phone.join(linkRoom(id));
      reply(calls.linkState(id));
    });

    phone.on("answer", (id, name, key, publicKey, reply) => {
      if (typeof id !== "string" || typeof reply !== "function" || !allowRequest()) return;
      hangUp();
      // Leave first, or this phone hears that its own call is now full.
      void phone.leave(linkRoom(id));
      const number = calls.answer(id, name, key, me, publicKey);
      reply(number === null ? null : takeSeat(phone, id, number));
    });

    phone.on("reveal", (id, key, reveal) => {
      if (typeof id !== "string" || !isReveal(reveal) || !allowRequest()) return;
      const number = calls.seatOf(id, key);
      if (number !== null) calls.reveal(id, number, reveal);
    });

    phone.on("decline", (id, name) => {
      if (typeof id !== "string" || !allowRequest()) return;
      void phone.leave(linkRoom(id));
      calls.decline(id, name, me);
    });

    phone.on("rejoin", (id, key, reply) => {
      if (typeof id !== "string" || typeof reply !== "function" || !allowRequest()) return;
      const number = calls.rejoin(id, key, me);
      if (number !== null) return reply(takeSeat(phone, id, number));
      const receipt = calls.receipt(id, key);
      reply(receipt ? { receipt } : null);
    });

    phone.on("hangUp", (id, key, reply) => {
      if (typeof id !== "string") return;
      const number = calls.seatOf(id, key);
      if (number !== null) {
        // Off the seat first, so this phone isn't told what it just did.
        if (phone.data.seat?.id === id) leaveSeat(phone);
        calls.hangUp(id, number);
      }
      // The phone that hung up gets its receipt as the answer, even if the
      // call was over already.
      if (typeof reply === "function") reply(calls.receipt(id, key) ?? null);
    });

    phone.on("name", (id, key, name) => {
      if (typeof id !== "string" || !allowRequest()) return;
      const number = calls.seatOf(id, key);
      if (number !== null) calls.rename(id, number, name);
    });

    phone.on("line", (line) => {
      const { seat } = phone.data;
      if (!seat || !isSealedLine(line) || !allowLine()) return;
      // Copied field by field, so nothing else is kept or passed on.
      const clean = { seq: line.seq, box: line.box, totals: line.totals };
      if (calls.line(seat.id, seat.number, clean)) phone.to(callRoom(seat.id)).emit("line", seat.number, clean);
    });

    phone.on("buzz", () => {
      const { seat } = phone.data;
      if (!seat || calls.view(seat.id, seat.number).phase !== "live" || !allowBuzz()) return;
      phone.to(callRoom(seat.id)).emit("buzz", seat.number);
    });

    phone.on("addFriend", (username, reply) => {
      if (typeof username !== "string" || typeof reply !== "function") return;
      if (!me) return reply(null);
      if (!allowRequest() || !allowAdd(me)) return reply("tooMany");
      const { result, changed } = friends.add(me, username);
      // The new list goes first, so it's there when the answer arrives.
      if (changed) sendFriends(me, changed);
      reply(result);
    });

    phone.on("acceptFriend", (username) => {
      if (typeof username !== "string" || !me || !allowRequest()) return;
      const them = friends.accept(me, username);
      if (them) sendFriends(me, them);
    });

    phone.on("removeFriend", (username) => {
      if (typeof username !== "string" || !me || !allowRequest()) return;
      const them = friends.remove(me, username);
      if (!them) return;
      calls.stopRingingBetween(me, them);
      sendFriends(me, them);
    });

    phone.on("callFriend", (username, name, commit, reply) => {
      if (typeof username !== "string" || !isPublicKey(commit) || typeof reply !== "function") return;
      const friend = me && allowRequest() ? friends.friend(me, username) : undefined;
      if (!me || !friend) return reply(null);
      if (!isOnline(friend.username)) return reply("offline");
      hangUp();
      reply(calls.create(cleanName(name) || friends.nameOf(me), me, { to: friend, commit }));
    });

    phone.on("disconnect", () => {
      const { seat } = phone.data;
      if (seat) calls.away(seat.id, seat.number);
      // It has left its rooms by now, so this asks about the account's other connections.
      if (me && !isOnline(me)) sendFriends(...friends.friendsOf(me));
    });
  });

  const serveFiles = staticFiles(distDir);
  const { websocket, idleTimeout, maxRequestBodySize } = engine.handler();

  return {
    io,
    serve(port: number, tls?: { cert: Bun.BunFile; key: Bun.BunFile }) {
      return Bun.serve({
        port,
        tls,
        // Calls live in memory, so a second server mustn't share the port and take some of the phones.
        reusePort: false,
        // Bun's error page would show source lines and file paths to anyone on the Wi-Fi.
        development: false,
        websocket,
        idleTimeout,
        maxRequestBodySize,
        fetch: (request, server) => {
          const { pathname } = new URL(request.url);
          if (pathname === "/socket.io/") return engine.handleRequest(request, server);
          if (pathname.startsWith(AUTH_PATH)) return auth.handle(request, server.requestIP(request)?.address);
          return serveFiles(request);
        },
      });
    },
  };
}
