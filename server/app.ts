import { Server as Engine } from "@socket.io/bun-engine";
import { Server, type Socket } from "socket.io";
import { LINES_PER_SECOND, LINE_BURST, MAX_MESSAGE_BYTES, isLineState } from "../shared/protocol";
import type { ClientToServer, Role, ServerToClient } from "../shared/protocol";
import { createCalls } from "./calls";
import { createLimiter } from "./limiter";
import { staticFiles } from "./static";

interface SocketData {
  seat?: { id: string; role: Role };
}

type Phone = Socket<ClientToServer, ServerToClient, Record<string, never>, SocketData>;

const seatRoom = (id: string, role: Role) => `seat:${id}:${role}`;
const linkRoom = (id: string) => `link:${id}`;

function leaveSeat(phone: Phone) {
  const { seat } = phone.data;
  if (!seat) return;
  phone.data.seat = undefined;
  void phone.leave(seatRoom(seat.id, seat.role));
  return seat;
}

/** The app's files and its calls, ready to be served on one or more ports. */
export function createApp({ distDir, linkBase }: { distDir: string; linkBase: () => string }) {
  const io = new Server<ClientToServer, ServerToClient, Record<string, never>, SocketData>({ serveClient: false });
  // A short heartbeat notices a locked phone within about ten seconds.
  const engine = new Engine({
    path: "/socket.io/",
    pingInterval: 5000,
    pingTimeout: 5000,
    maxHttpBufferSize: MAX_MESSAGE_BYTES,
  });
  io.bind(engine);

  const calls = createCalls((id) => {
    for (const role of ["caller", "friend"] as const) io.to(seatRoom(id, role)).emit("call", calls.view(id, role));
    io.to(linkRoom(id)).emit("link", calls.linkState(id));
  });

  function takeSeat(phone: Phone, id: string, role: Role) {
    // The same seat opened again, by a reload or a second tab, replaces the old connection.
    for (const socketId of io.sockets.adapter.rooms.get(seatRoom(id, role)) ?? []) {
      const other = io.sockets.sockets.get(socketId);
      if (other && other !== phone) leaveSeat(other);
    }
    phone.data.seat = { id, role };
    void phone.join(seatRoom(id, role));
    void phone.leave(linkRoom(id));
  }

  io.on("connection", (phone) => {
    const allowLine = createLimiter(LINE_BURST, LINES_PER_SECOND);
    const allowRequest = createLimiter(20, 2);

    /** Ends or cancels the call this phone is in, if any. */
    const hangUp = () => {
      const seat = leaveSeat(phone);
      if (seat) calls.hangUp(seat.id, seat.role);
    };

    phone.on("create", (name, reply) => {
      if (typeof reply !== "function" || !allowRequest()) return;
      hangUp();
      reply(calls.create(name));
    });

    phone.on("open", (id, reply) => {
      if (typeof id !== "string" || typeof reply !== "function" || !allowRequest()) return;
      for (const room of phone.rooms) if (room.startsWith("link:")) void phone.leave(room);
      void phone.join(linkRoom(id));
      reply(calls.linkState(id));
    });

    phone.on("answer", (id, name, key, reply) => {
      if (typeof id !== "string" || typeof reply !== "function" || !allowRequest()) return;
      hangUp();
      // Leave first, or this phone hears that its own call is now full.
      void phone.leave(linkRoom(id));
      if (!calls.answer(id, name, key)) return reply(null);
      takeSeat(phone, id, "friend");
      reply(calls.view(id, "friend"));
    });

    phone.on("decline", (id) => {
      if (typeof id !== "string" || !allowRequest()) return;
      void phone.leave(linkRoom(id));
      calls.decline(id);
    });

    phone.on("rejoin", (id, key, reply) => {
      if (typeof id !== "string" || typeof reply !== "function" || !allowRequest()) return;
      const role = calls.rejoin(id, key);
      if (!role) return reply(null);
      takeSeat(phone, id, role);
      const view = calls.view(id, role);
      reply({ role, view, link: `${linkBase()}/c/${id}`, lines: calls.lines(id, role) });
    });

    phone.on("hangUp", (id, key) => {
      const role = typeof id === "string" && calls.roleOf(id, key);
      if (!role) return;
      // Off the seat first, so this phone isn't told what it just did.
      if (phone.data.seat?.id === id) leaveSeat(phone);
      calls.hangUp(id, role);
    });

    phone.on("name", (id, key, name) => {
      const role = typeof id === "string" && allowRequest() && calls.roleOf(id, key);
      if (role) calls.rename(id, role, name);
    });

    phone.on("line", (line) => {
      const { seat } = phone.data;
      if (!seat || !isLineState(line) || !allowLine()) return;
      // Copied field by field, so nothing else is kept or passed on.
      const clean = { n: line.n, previous: line.previous, current: line.current };
      if (!calls.line(seat.id, seat.role, clean)) return;
      io.to(seatRoom(seat.id, seat.role === "caller" ? "friend" : "caller")).emit("line", clean);
    });

    phone.on("disconnect", () => {
      const { seat } = phone.data;
      if (seat) calls.away(seat.id, seat.role);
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
        // Bun's error page would show source lines and file paths to anyone on the Wi-Fi.
        development: false,
        websocket,
        idleTimeout,
        maxRequestBodySize,
        fetch: (request, server) =>
          new URL(request.url).pathname === "/socket.io/" ? engine.handleRequest(request, server) : serveFiles(request),
      });
    },
  };
}
