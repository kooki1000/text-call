/**
 * The program behind the demo: a Ringtype server, a way to it for each of the two
 * phones that can be cut like Wi-Fi, and the page around them. It starts the call
 * and notes what reaches the server. It never has the call's secret, which the
 * page makes and hands to the phones.
 */

import { Database } from "bun:sqlite";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { io, type Socket } from "socket.io-client";
import { createApp } from "../server/app";
import { createAuth } from "../server/auth";
import { config } from "../server/config";
import { createFriends } from "../server/friends";
import { lanAddresses, ownHosts } from "../server/network";
import { staticFiles } from "../server/static";
import { isSealedLine } from "../shared/protocol";
import type { ClientToServer, LinkState, SealedLine, ServerToClient } from "../shared/protocol";
import { createRelay } from "./relay";
import { NAMES, PHONES, SEATS } from "./shared";
import type { Row, Snapshot, Started, Who } from "./shared";

/** More rows than the page has room for. */
const KEPT_ROWS = 30;
/** As much of a locked line as a row can show. */
const SHOWN = 160;
const WAIT_MS = 5000;

interface Options {
  /** The built website, which the phones show. */
  siteDir: string;
  /** The built demo page. */
  pageDir: string;
  /** Where the page is served, or 0 for any free port. */
  port: number;
}

/** A page with a script that gives a phone its seat, served from the phone's own address. */
async function seatPage() {
  const built = await Bun.build({ entrypoints: [join(import.meta.dir, "page", "seat.ts")], minify: true });
  return `<!doctype html><meta charset="utf-8"><script type="module">${await built.outputs[0]!.text()}</script>`;
}

const newKey = () => crypto.randomUUID().replaceAll("-", "");
const isPhone = (value: unknown): value is Who => PHONES.includes(value as Who);

export async function startDemo({ siteDir, pageDir, port }: Options) {
  // A copy, so that the seat page is only ever part of the demo.
  const work = mkdtempSync(join(tmpdir(), "ringtype-demo-"));
  cpSync(siteDir, work, { recursive: true });
  // The app's service worker would answer for the seat page on a phone's second call, with the app
  // itself. An empty one keeps no copy of anything.
  writeFileSync(join(work, "sw.js"), "");
  writeFileSync(join(work, "demo-seat.html"), await seatPage());

  // The demo has no accounts of its own to keep, and stays out of the real ones.
  const database = new Database(":memory:");
  // Twice as long as a seat's key, or Better Auth sometimes warns that it's weak.
  const secret = newKey() + newKey();
  const auth = await createAuth({ database, secret, hosts: ownHosts(config.linkHost) });
  // A real link, so that Add people in the demo works from a phone on the same Wi-Fi.
  let linkBase = "";
  const app = createApp({ distDir: work, linkBase: () => linkBase, auth, friends: createFriends(database) });
  const site = app.serve(0);
  const sitePort = site.port!;
  linkBase = `http://${config.linkHost ?? lanAddresses()[0] ?? "localhost"}:${sitePort}`;

  const relays = { mia: await createRelay(sitePort), sam: await createRelay(sitePort) };

  let snapshot: Snapshot = { wifi: { mia: true, sam: true }, rows: [] };
  /** Who sits where, as the server last said. */
  const names = new Map<number, string>();
  let answeredAt = 0;
  let hungUp = false;
  let count = 0;
  /** Sends the page what has changed. Nothing changes until the page is being served. */
  const publish = () => void control.publish("snapshot", JSON.stringify(snapshot));

  app.io.on("connection", (phone) => {
    phone.onAny((event: string, first: unknown) => {
      // A phone that hangs up is off its seat by then, so this one names the call.
      if (event === "hangUp" && first === snapshot.id) hungUp = true;
      const seat = phone.data.seat;
      if (!seat || seat.id !== snapshot.id) return;
      if (event !== "buzz" && !(event === "line" && isSealedLine(first))) return;
      const row: Row = {
        n: ++count,
        at: Math.floor((Date.now() - answeredAt) / 1000),
        seat: seat.number,
        name: names.get(seat.number) ?? "Guest",
        box: event === "line" ? (first as SealedLine).box.slice(0, SHOWN) : undefined,
      };
      snapshot.rows = [...snapshot.rows, row].slice(-KEPT_ROWS);
      publish();
    });
  });

  // The demo's own connections: the two that start a call, and one that watches it.
  type Client = Socket<ServerToClient, ClientToServer>;
  const dial = (): Client => io(`http://127.0.0.1:${sitePort}`, { transports: ["websocket"], reconnection: false });
  let starters: Record<Who, Client> | undefined;
  let watcher: Client | undefined;

  function hangUpOwn() {
    for (const client of [watcher, starters?.mia, starters?.sam]) client?.disconnect();
    watcher = starters = undefined;
  }

  async function startCall(): Promise<Started> {
    hangUpOwn();
    for (const who of PHONES) relays[who].setCut(false);
    snapshot = { wifi: { mia: true, sam: true }, rows: [] };
    names.clear();
    hungUp = false;
    for (const who of PHONES) names.set(SEATS[who], NAMES[who]);

    starters = { mia: dial(), sam: dial() };
    const made = await starters.mia.timeout(WAIT_MS).emitWithAck("create", NAMES.mia);
    if (!made) throw new Error("The server wouldn't start a call");
    const key = newKey();
    const seated = await starters.sam.timeout(WAIT_MS).emitWithAck("answer", made.id, NAMES.sam, key, null);
    if (!seated) throw new Error("The server wouldn't answer the call");
    // Starting a call doesn't take the caller's seat by itself.
    await starters.mia.timeout(WAIT_MS).emitWithAck("rejoin", made.id, made.key);
    answeredAt = Date.now();
    snapshot.id = made.id;

    watcher = dial();
    // Someone who only has a link still hears who is there, and how it ends.
    const onLink = (link: LinkState) => {
      if ("people" in link) for (const { seat, name } of link.people) names.set(seat, name);
      else if (link.kind !== "full") {
        snapshot.ended = hungUp ? "hungUp" : "dropped";
        publish();
      }
    };
    watcher.on("link", onLink);
    onLink(await watcher.timeout(WAIT_MS).emitWithAck("open", made.id));
    publish();

    return {
      id: made.id,
      site: sitePort,
      phones: { mia: { port: relays.mia.port, key: made.key }, sam: { port: relays.sam.port, key } },
    };
  }

  /** Passes on what each had typed before the page opened, already locked, and leaves the seats to the phones. */
  async function openLines(lines: { who: Who; line: SealedLine }[]) {
    if (!starters) return;
    for (const { who, line } of lines) {
      const other = starters[who === "mia" ? "sam" : "mia"];
      // One at a time, so they reach the server in order.
      const arrived = new Promise((resolve) => other.once("line", resolve));
      starters[who].emit("line", line);
      await Promise.race([arrived, Bun.sleep(1000)]);
    }
    for (const who of PHONES) starters[who].disconnect();
    starters = undefined;
  }

  function setWifi(who: Who, on: boolean) {
    relays[who].setCut(!on);
    snapshot.wifi = { ...snapshot.wifi, [who]: on };
    publish();
  }

  const files = staticFiles(pageDir);

  async function api(path: string, request: Request) {
    if (request.method !== "POST") return new Response(null, { status: 405 });
    if (path === "/api/call") return Response.json(await startCall());
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (path === "/api/wifi") {
      const { who, on } = body ?? {};
      if (!isPhone(who) || typeof on !== "boolean") return new Response(null, { status: 400 });
      setWifi(who, on);
      return new Response(null, { status: 204 });
    }
    if (path === "/api/lines") {
      // Lines locked for a call that has since been replaced wouldn't open in the new one.
      if (body?.id !== snapshot.id) return new Response(null, { status: 409 });
      const lines = body?.lines;
      const fine = (each: { who: unknown; line: unknown }) => isPhone(each?.who) && isSealedLine(each.line);
      if (!Array.isArray(lines) || lines.length > KEPT_ROWS || !lines.every(fine)) {
        return new Response(null, { status: 400 });
      }
      await openLines(lines);
      return new Response(null, { status: 204 });
    }
    return new Response(null, { status: 404 });
  }

  /** Everything but the page's own server. */
  async function close() {
    hangUpOwn();
    for (const who of PHONES) relays[who].close();
    await site.stop(true);
    database.close();
    rmSync(work, { recursive: true, force: true });
  }

  // Only for this computer, and only for its own page: these switches aren't for anyone else.
  const listen = () =>
    Bun.serve({
      port,
      hostname: "127.0.0.1",
      // Bun would otherwise let a second demo share the port, and each would get some of the page's requests.
      reusePort: false,
      development: false,
      fetch(request, server) {
        const host = request.headers.get("Host") ?? "";
        const origin = request.headers.get("Origin");
        const ours = [`127.0.0.1:${server.port}`, `localhost:${server.port}`].includes(host);
        if (!ours || (origin && origin !== `http://${host}`)) return new Response(null, { status: 403 });
        const { pathname } = new URL(request.url);
        if (pathname === "/live") return server.upgrade(request, { data: undefined }) ? undefined : files(request);
        if (pathname.startsWith("/api/")) return api(pathname, request);
        return files(request);
      },
      websocket: {
        open(page) {
          page.subscribe("snapshot");
          page.send(JSON.stringify(snapshot));
        },
        message() {},
      },
    });
  let control: ReturnType<typeof listen>;
  try {
    control = listen();
  } catch (error) {
    await close();
    throw error;
  }

  return {
    url: `http://127.0.0.1:${control.port}`,
    async stop() {
      hangUpOwn();
      await control.stop(true);
      await close();
    },
  };
}
