import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, Seated, ServerToClient } from "../shared/protocol";
import { createLock, newSecret } from "../shared/seal";
import { startDemo } from "./server";
import type { Snapshot, Started } from "./shared";

// The website and the page only have to be there to be served.
const built = mkdtempSync(join(tmpdir(), "ringtype-demo-test-"));
writeFileSync(join(built, "_shell.html"), "the app");
writeFileSync(join(built, "index.html"), "the page");
writeFileSync(join(built, "sw.js"), "the app's service worker");

const random = (count: number) => crypto.getRandomValues(new Uint8Array(count));
const line = (current: string) => ({ n: 0, previous: "", current });
const tally = { typed: 0, takenBack: 0 };

let demo: Awaited<ReturnType<typeof startDemo>>;
const phones: Socket<ServerToClient, ClientToServer>[] = [];
const watching: WebSocket[] = [];

beforeAll(async () => {
  demo = await startDemo({ siteDir: built, pageDir: built, port: 0 });
});

afterAll(async () => {
  for (const phone of phones) phone.disconnect();
  for (const live of watching) live.close();
  await demo.stop();
  rmSync(built, { recursive: true, force: true });
});

const post = (path: string, body?: unknown, headers?: Record<string, string>) =>
  fetch(`${demo.url}${path}`, { method: "POST", headers, body: JSON.stringify(body) });

/** What the page hears. The returned function waits for a snapshot that passes. */
function watch() {
  const live = new WebSocket(`${demo.url.replace("http", "ws")}/live`);
  watching.push(live);
  const heard: Snapshot[] = [];
  live.addEventListener("message", (event) => heard.push(JSON.parse(event.data as string) as Snapshot));
  return async function until(passes: (snapshot: Snapshot) => boolean) {
    for (;;) {
      const latest = heard.at(-1);
      if (latest && passes(latest)) return latest;
      await Bun.sleep(10);
    }
  };
}

/** A phone on its own way to the server, as one of the two frames is. */
async function connect(port: number) {
  const phone: Socket<ServerToClient, ClientToServer> = io(`http://127.0.0.1:${port}`, {
    transports: ["websocket"],
    reconnectionDelay: 50,
    reconnectionDelayMax: 100,
  });
  phones.push(phone);
  await new Promise<void>((resolve) => phone.once("connect", resolve));
  return phone;
}

async function startCall() {
  const call = (await (await post("/api/call")).json()) as Started;
  const lock = createLock(call.id, newSecret(random), random);
  await post("/api/lines", {
    id: call.id,
    lines: [
      { who: "mia", line: lock.seal(0, 1, "Mia", line("hello"), tally) },
      { who: "sam", line: lock.seal(1, 2, "Sam", line("hi"), tally) },
    ],
  });
  return { call, lock };
}

test("each phone is given a seat that holds what was typed, still locked", async () => {
  const until = watch();
  const { call, lock } = await startCall();
  const mia = await connect(call.phones.mia.port);
  const seat = (await mia.emitWithAck("rejoin", call.id, call.phones.mia.key)) as Seated;
  expect(lock.open(0, seat.lines.mine!)?.line.current).toBe("hello");
  expect(lock.open(1, seat.lines.others[0]!.line!)?.line.current).toBe("hi");

  mia.emit("line", lock.seal(0, 3, "Mia", line("a secret"), tally));
  const { rows } = await until((snapshot) => snapshot.rows.length === 3);
  expect(rows.map((row) => row.name)).toEqual(["Mia", "Sam", "Mia"]);
  expect(JSON.stringify(rows)).not.toContain("a secret");
});

test("switching Wi-Fi off cuts one phone off and on lets it back", async () => {
  const until = watch();
  const { call } = await startCall();
  const sam = await connect(call.phones.sam.port);
  await sam.emitWithAck("rejoin", call.id, call.phones.sam.key);

  const dropped = new Promise((resolve) => sam.once("disconnect", resolve));
  await post("/api/wifi", { who: "sam", on: false });
  await dropped;
  await until((snapshot) => !snapshot.wifi.sam && snapshot.wifi.mia);
  expect(sam.connected).toBe(false);

  const back = new Promise<void>((resolve) => sam.once("connect", resolve));
  await post("/api/wifi", { who: "sam", on: true });
  await back;
});

test("hanging up ends the call", async () => {
  const until = watch();
  const { call } = await startCall();
  const mia = await connect(call.phones.mia.port);
  await mia.emitWithAck("rejoin", call.id, call.phones.mia.key);
  await mia.emitWithAck("hangUp", call.id, call.phones.mia.key);
  await until((snapshot) => snapshot.id === call.id && snapshot.ended === "hungUp");
});

test("serves a phone the seat page, and no copy of the app to keep", async () => {
  const { call } = await startCall();
  const from = `http://127.0.0.1:${call.phones.mia.port}`;
  expect(await (await fetch(`${from}/demo-seat.html`)).text()).toContain("<script");
  expect(await (await fetch(`${from}/sw.js`)).text()).toBe("");
});

test("takes orders only from its own page", async () => {
  const other = await post("/api/wifi", { who: "sam", on: false }, { Origin: "http://example.com" });
  expect(other.status).toBe(403);
  expect((await post("/api/wifi", { who: "jun", on: false })).status).toBe(400);
  const { call } = await startCall();
  expect((await post("/api/lines", { id: call.id, lines: [{ who: "mia", line: "words" }] })).status).toBe(400);
  expect((await post("/api/lines", { id: "another", lines: [] })).status).toBe(409);
});

/** How many copies of the site are in the temporary folder. */
const copies = () => readdirSync(tmpdir()).filter((name) => name.startsWith("ringtype-demo-")).length;

test("a second demo can't share the first one's port, and leaves no copy of the site behind", async () => {
  const before = copies();
  const port = Number(new URL(demo.url).port);
  await expect(startDemo({ siteDir: built, pageDir: built, port })).rejects.toThrow("in use");
  expect(copies()).toBe(before);
});
