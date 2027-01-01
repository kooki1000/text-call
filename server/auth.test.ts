import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { io, type Socket } from "socket.io-client";
import type { ClientToServer, ServerToClient } from "../shared/protocol";
import { createApp } from "./app";
import { createAuth } from "./auth";
import { openData } from "./data";
import { createFriends } from "./friends";

const database = new Database(":memory:");
const auth = await createAuth({ database, secret: "test".repeat(8), hosts: ["192.168.1.5"] });

const HERE = "http://localhost:3000";
const WIFI = "https://192.168.1.5:3443";
const PASSWORD = "ramen at nine tonight";

interface Options {
  base?: string;
  cookie?: string;
  /** Null sends none, as a native app might. */
  origin?: string | null;
  ip?: string;
  headers?: Record<string, string>;
}

// Each request comes from its own address unless a test says otherwise, so only one meets the rate
// limit. They're all this computer's own, which plain HTTP asks for.
let addresses = 1;

function request(path: string, body: unknown, options: Options = {}) {
  const { base = HERE, cookie, origin = base, ip = `127.0.0.${++addresses}` } = options;
  const headers = new Headers({ "Content-Type": "application/json", ...options.headers });
  if (origin) headers.set("Origin", origin);
  if (cookie) headers.set("Cookie", cookie);
  const init = body === undefined ? { headers } : { method: "POST", headers, body: JSON.stringify(body) };
  return auth.handle(new Request(`${base}/api/auth/${path}`, init), ip);
}

const signUp = (username: string, options?: Options, extra?: Record<string, unknown>) =>
  request(
    "sign-up/email",
    { email: `${username}@example.com`, username, password: PASSWORD, name: "", ...extra },
    options,
  );
const signIn = (username: string, options?: Options, password = PASSWORD) =>
  request("sign-in/username", { username, password }, options);

/** The cookie a browser would send back. */
const cookieFrom = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((each) => each.split(";")[0])
    .join("; ");

const sessionOf = async (cookie: string, options?: Options) =>
  (await (await request("get-session", undefined, { ...options, cookie })).json()) as {
    user: { username: string; name: string };
  } | null;

const hostOf = (base: string) => new URL(base).host;
const codeOf = async (response: Promise<Response>) => ((await (await response).json()) as { code?: string }).code;
const accountOf = (base: string, cookie: string, origin: string | undefined = base) =>
  auth.accountOf({ host: hostOf(base), origin, cookie }, base.startsWith("https:"));

// The account most tests sign in to.
beforeAll(async () => {
  expect((await signUp("koki")).status).toBe(200);
});

describe("accounts", () => {
  test("signs up, signs in by username and signs out", async () => {
    const made = await signUp("Ken_1");
    expect(made.status).toBe(200);
    expect(made.headers.get("Cache-Control")).toBe("no-store");

    const response = await signIn("ken_1");
    expect(response.status).toBe(200);
    const cookie = cookieFrom(response);
    expect((await sessionOf(cookie))?.user).toMatchObject({ username: "ken_1", name: "ken_1" });

    expect((await request("sign-out", {}, { cookie })).status).toBe(200);
    expect(await sessionOf(cookie)).toBeNull();
  });

  test("keeps an Argon2id hash, never the password", () => {
    const [{ password }] = database.query("SELECT password FROM account LIMIT 1").all() as [{ password: string }];
    expect(password).toStartWith("$argon2id$");
  });

  test("holds names and passwords to the rules", async () => {
    expect(await codeOf(signUp("short", {}, { password: "fourteen chars" }))).toBe("PASSWORD_TOO_SHORT");
    expect(await codeOf(signUp("sam.lee"))).toBe("INVALID_USERNAME");
    expect(await codeOf(signUp("a".repeat(21)))).toBe("USERNAME_TOO_LONG");
    expect(await codeOf(signUp("KOKI", {}, { email: "other@example.com" }))).toBe("USERNAME_IS_ALREADY_TAKEN");
    expect(await codeOf(signUp("other", {}, { email: "koki@example.com" }))).toStartWith("USER_ALREADY_EXISTS");
    expect((await signUp("nobody", {}, { username: undefined })).status).toBe(400);
  });

  test("has no other way in, and no pictures", async () => {
    const byEmail = { email: "koki@example.com", password: PASSWORD };
    expect((await request("sign-in/email", byEmail)).status).toBe(404);
    // It would let anyone try usernames far faster than a friend request can.
    expect((await request("is-username-available", { username: "koki" })).status).toBe(404);
    const image = "javascript:alert(1)";
    expect((await signUp("eve", {}, { image })).status).toBe(400);
    const cookie = cookieFrom(await signIn("koki"));
    expect((await request("update-user", { image }, { cookie })).status).toBe(400);
  });

  test("keeps a username for good, and a name to what a call shows", async () => {
    const cookie = cookieFrom(await signUp("mia", {}, { name: `  Mia \n ${"a".repeat(60)}` }));
    expect((await sessionOf(cookie))?.user.name).toBe(`Mia ${"a".repeat(20)}`);
    expect((await request("update-user", { username: "someone" }, { cookie })).status).toBe(400);
    expect((await request("update-user", { username: null }, { cookie })).status).toBe(400);
    expect((await request("update-user", { name: "   " }, { cookie })).status).toBe(400);
    expect((await request("update-user", { name: "Mia Ito" }, { cookie })).status).toBe(200);
    expect((await sessionOf(cookie))?.user).toMatchObject({ username: "mia", name: "Mia Ito" });
  });
});

describe("cookies and where sign-in works", () => {
  test("marks the cookie Secure over HTTPS, and keeps it from scripts", async () => {
    const response = await signIn("koki", { base: WIFI });
    expect(response.status).toBe(200);
    const [cookie] = response.headers.getSetCookie();
    expect(cookie).toStartWith("__Secure-ringtype.session_token=");
    for (const part of ["; Secure", "; HttpOnly", "; SameSite=Lax"]) expect(cookie).toContain(part);
    expect((await sessionOf(cookieFrom(response), { base: WIFI }))?.user.username).toBe("koki");
  });

  test("takes passwords over plain HTTP from this computer only", async () => {
    for (const base of ["http://192.168.1.5:3000", "http://mac.local:3000"]) {
      const response = await signIn("koki", { base });
      expect(response.status).toBe(403);
      expect(await response.json()).toMatchObject({ code: "HTTPS_REQUIRED" });
    }
    const response = await signIn("koki", { base: "http://127.0.0.1:3000" });
    expect(response.status).toBe(200);
    expect(response.headers.getSetCookie()[0]).toStartWith("ringtype.session_token=");
  });

  test("isn't fooled by a phone on the network that asks for localhost", async () => {
    const response = await signIn("koki", { ip: "192.168.1.9" });
    expect(response.status).toBe(403);
    expect((await signIn("koki", { ip: "::1" })).status).toBe(200);
    expect((await signIn("koki", { base: WIFI, ip: "192.168.1.9" })).status).toBe(200);
  });

  test("turns away a name it doesn't go by", async () => {
    const response = await signIn("koki", { base: "https://evil.example" });
    expect(response.ok).toBe(false);
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  test("refuses another site's requests", async () => {
    const elsewhere = { origin: "https://evil.example" };
    const cookie = cookieFrom(await signIn("koki"));
    expect((await request("sign-out", {}, { cookie, ...elsewhere })).status).toBe(403);
    expect(await sessionOf(cookie)).not.toBeNull();
    // A form posted from another page, before anyone is signed in.
    const forged = { "Sec-Fetch-Site": "cross-site", "Sec-Fetch-Mode": "navigate" };
    expect((await signIn("koki", { ...elsewhere, headers: forged })).status).toBe(403);
  });

  test("limits password guesses from one address, whatever it claims to be", async () => {
    const statuses = [];
    for (let guess = 0; guess < 4; guess++) {
      const headers = { "X-Forwarded-For": `1.1.1.${guess}`, "X-Ringtype-Ip": `2.2.2.${guess}` };
      statuses.push((await signIn("koki", { ip: "127.9.9.9", headers }, "not the password at all")).status);
    }
    expect(statuses).toEqual([401, 401, 401, 429]);
  });
});

describe("who a call connection is", () => {
  test("reads the cookie from this site's pages, or from an app that sends no origin", async () => {
    for (const base of [HERE, WIFI]) {
      const cookie = cookieFrom(await signIn("koki", { base }));
      expect((await accountOf(base, cookie))?.username).toBe("koki");
      expect((await auth.accountOf({ host: hostOf(base), cookie }, base.startsWith("https:")))?.username).toBe("koki");
      expect(await accountOf(base, cookie, "https://evil.example")).toBeUndefined();
      expect(await accountOf(base, `${cookie}x`)).toBeUndefined();
    }
  });

  test("takes no cookie over plain HTTP from the network", async () => {
    const cookie = cookieFrom(await signIn("koki"));
    expect(await accountOf("http://192.168.1.5:3000", cookie)).toBeUndefined();
  });
});

describe("calls", () => {
  const friends = createFriends(database);
  const app = createApp({ distDir: import.meta.dir, linkBase: () => "http://phone.test", auth, friends });
  let server: ReturnType<typeof app.serve>;
  type Phone = Socket<ServerToClient, ClientToServer>;
  const phones: Phone[] = [];

  beforeAll(() => {
    server = app.serve(0);
  });

  afterAll(() => {
    for (const phone of phones) phone.disconnect();
    server.stop(true);
  });

  const here = () => `http://localhost:${server.port}`;

  function connect(extraHeaders?: Record<string, string>, address = here()) {
    const options = { transports: ["websocket"], forceNew: true, extraHeaders, rejectUnauthorized: false };
    const phone: Phone = io(address, options);
    phones.push(phone);
    return new Promise<Phone>((resolve) => phone.once("connect", () => resolve(phone)));
  }

  const nextCall = (phone: Phone) =>
    new Promise<Parameters<ServerToClient["call"]>[0]>((resolve) => phone.once("call", resolve));

  /** Signs in over the running server, as a page or an app would. */
  async function signedIn(username: string, address = here()) {
    const response = await fetch(`${address}/api/auth/sign-in/username`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: address },
      body: JSON.stringify({ username, password: PASSWORD }),
      tls: { rejectUnauthorized: false },
    });
    expect(response.status).toBe(200);
    return cookieFrom(response);
  }

  test("tell the people in them who is signed in, until they sign out", async () => {
    const cookie = await signedIn("koki");
    // As a browser connects, and as a React Native app does.
    const browser = await connect({ cookie, origin: here() });
    const native = await connect({ cookie });
    const guest = await connect();
    const onlooker = await connect();

    for (const caller of [browser, native]) {
      const { id, key } = (await caller.emitWithAck("create", "Koki"))!;
      await caller.emitWithAck("rejoin", id, key);
      const answered = (await guest.emitWithAck("answer", id, "Sam", "a".repeat(32), null))!;
      expect(answered.view.others).toEqual([{ seat: 0, name: "Koki", here: true, username: "koki" }]);
      // Someone who only has the link learns the names typed for the call, and no more.
      expect(await onlooker.emitWithAck("open", id)).toMatchObject({ people: [{ name: "Koki" }, { name: "Sam" }] });
      expect(JSON.stringify(await onlooker.emitWithAck("open", id))).not.toContain("username");
    }

    const { id, key } = (await browser.emitWithAck("create", "Koki"))!;
    await browser.emitWithAck("rejoin", id, key);
    await guest.emitWithAck("answer", id, "Sam", "b".repeat(32), null);

    // Signing out drops the connection, and the phone comes back as a guest.
    const back = new Promise<void>((resolve) => browser.once("connect", () => resolve()));
    const signOut = await fetch(`${here()}/api/auth/sign-out`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: here(), Cookie: cookie },
      body: "{}",
    });
    expect(signOut.status).toBe(200);
    await back;
    const update = nextCall(guest);
    await browser.emitWithAck("rejoin", id, key);
    expect((await update).others).toEqual([{ seat: 0, name: "Koki", here: true }]);
  });

  test.skipIf(!Bun.which("openssl"))("know who is signed in over HTTPS too", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ringtype-tls-"));
    const [cert, key] = [join(dir, "cert.pem"), join(dir, "key.pem")];
    const made = Bun.spawnSync(
      ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-subj", "/CN=localhost"].concat([
        "-keyout",
        key,
        "-out",
        cert,
      ]),
    );
    expect(made.exitCode).toBe(0);
    const secure = app.serve(0, { cert: Bun.file(cert), key: Bun.file(key) });
    const address = `https://localhost:${secure.port}`;

    const cookie = await signedIn("koki", address);
    const caller = await connect({ cookie, origin: address }, address);
    const guest = await connect(undefined, address);
    const { id } = (await caller.emitWithAck("create", "Koki"))!;
    const answered = (await guest.emitWithAck("answer", id, "Sam", "c".repeat(32), null))!;
    expect(answered.view.others[0]!.username).toBe("koki");

    void secure.stop(true);
    rmSync(dir, { recursive: true });
  });
});

test("keeps its secret between starts, readable only by this computer's user", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "ringtype-")), "data");
  const first = openData(dir);
  const second = openData(dir);
  expect(second.secret).toBe(first.secret);
  expect(first.secret.length).toBeGreaterThanOrEqual(32);
  expect(statSync(dir).mode & 0o777).toBe(0o700);
  expect(statSync(join(dir, "secret")).mode & 0o777).toBe(0o600);
  first.database.close();
  second.database.close();
  rmSync(join(dir, ".."), { recursive: true });
});
