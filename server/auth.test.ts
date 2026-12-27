import { beforeAll, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAuth } from "./auth";
import { openData } from "./data";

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

// Each request comes from its own address unless a test says otherwise, so only one meets the rate limit.
let addresses = 0;

function request(path: string, body: unknown, options: Options = {}) {
  const { base = HERE, cookie, origin = base, ip = `10.0.0.${++addresses}` } = options;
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

const codeOf = async (response: Promise<Response>) => ((await (await response).json()) as { code?: string }).code;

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
    expect((await signUp("nobody", {}, { username: undefined })).status).toBe(400);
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
      statuses.push((await signIn("koki", { ip: "10.9.9.9", headers }, "not the password at all")).status);
    }
    expect(statuses).toEqual([401, 401, 401, 429]);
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
