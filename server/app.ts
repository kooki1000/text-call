import { Server as Engine } from "@socket.io/bun-engine";
import { Server } from "socket.io";
import { LINES_PER_SECOND, LINE_BURST, MAX_MESSAGE_BYTES, isLineState } from "../shared/protocol";
import type { ClientToServer, ServerToClient } from "../shared/protocol";
import { createLimiter } from "./limiter";
import { staticFiles } from "./static";

/** The app's files and its calls, ready to be served on one or more ports. */
export function createApp({ distDir }: { distDir: string }) {
  const io = new Server<ClientToServer, ServerToClient>({ serveClient: false });
  // A short heartbeat notices a locked phone within about ten seconds.
  const engine = new Engine({
    path: "/socket.io/",
    pingInterval: 5000,
    pingTimeout: 5000,
    maxHttpBufferSize: MAX_MESSAGE_BYTES,
  });
  io.bind(engine);

  // For now there is one room: everyone's line goes to everyone else.
  io.on("connection", (socket) => {
    const allowLine = createLimiter(LINE_BURST, LINES_PER_SECOND);
    socket.on("line", (line) => {
      if (isLineState(line) && allowLine()) socket.broadcast.emit("line", line);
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
