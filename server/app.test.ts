import { afterAll, beforeAll, expect, test } from "bun:test";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, LineState, ServerToClient } from "../shared/protocol";
import { createApp } from "./app";

const app = createApp({ distDir: import.meta.dir });
let server: ReturnType<typeof app.serve>;
const phones: Socket<ServerToClient, ClientToServer>[] = [];

beforeAll(() => {
  server = app.serve(0);
});

afterAll(() => {
  for (const phone of phones) phone.disconnect();
  server.stop(true);
});

function connect() {
  const phone: Socket<ServerToClient, ClientToServer> = io(`http://localhost:${server.port}`, {
    transports: ["websocket"],
  });
  phones.push(phone);
  return new Promise<typeof phone>((resolve) => phone.on("connect", () => resolve(phone)));
}

test("passes a line to the other phone and drops a bad one", async () => {
  const [first, second] = [await connect(), await connect()];
  const received = new Promise<LineState>((resolve) => second.once("line", resolve));
  first.emit("line", { n: 0, previous: "", current: "x".repeat(500) });
  first.emit("line", { n: 0, previous: "", current: "hi" });
  expect((await received).current).toBe("hi");
});
