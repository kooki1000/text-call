import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { staticFiles } from "./static";

const parent = mkdtempSync(join(tmpdir(), "ringtype-static-"));
const root = join(parent, "dist");
mkdirSync(join(root, "assets"), { recursive: true });
writeFileSync(join(root, "_shell.html"), "app");
writeFileSync(join(root, "index.html"), "main page");
writeFileSync(join(root, "assets", "main.js"), "code");
writeFileSync(join(parent, "secret.txt"), "secret");
afterAll(() => rmSync(parent, { recursive: true }));

const serve = staticFiles(root);
const get = (path: string, headers?: Record<string, string>) =>
  serve(new Request(`http://phone.test${path}`, { headers }));
const browser = { "Accept-Encoding": "gzip, deflate, br" };
const unzip = async (response: Response) =>
  new TextDecoder().decode(Bun.gunzipSync(new Uint8Array(await response.arrayBuffer())));

describe("staticFiles", () => {
  test("serves built files", async () => {
    const response = await get("/assets/main.js");
    expect(await response.text()).toBe("code");
    expect(response.headers.get("Cache-Control")).toContain("immutable");
  });

  test("compresses text for a browser that takes it", async () => {
    const response = await get("/assets/main.js", browser);
    expect(response.headers.get("Content-Encoding")).toBe("gzip");
    expect(response.headers.get("Content-Type")).toContain("javascript");
    expect(response.headers.get("Vary")).toBe("Accept-Encoding");
    expect(await unzip(response)).toBe("code");
    expect(await unzip(await get("/c/k7f2q9xm", browser))).toBe("app");
  });

  test("leaves images as they are", async () => {
    writeFileSync(join(root, "icon.png"), "image");
    const response = await get("/icon.png", browser);
    expect(response.headers.get("Content-Encoding")).toBeNull();
    expect(await response.text()).toBe("image");
  });

  test("compresses a rebuilt file again", async () => {
    const page = join(root, "page.html");
    writeFileSync(page, "before");
    expect(await unzip(await get("/page.html", browser))).toBe("before");
    writeFileSync(page, "after");
    utimesSync(page, new Date(), new Date(Date.now() + 5000));
    expect(await unzip(await get("/page.html", browser))).toBe("after");
  });

  test("opens the app for a call link", async () => {
    expect(await (await get("/c/k7f2q9xm")).text()).toBe("app");
    expect(await (await get("/call")).text()).toBe("app");
  });

  test("serves the main page at the root", async () => {
    expect(await (await get("/")).text()).toBe("main page");
  });

  test("never leaves the build folder", async () => {
    for (const path of ["/..%2Fsecret.txt", "/assets/..%2F..%2Fsecret.txt", "/%2e%2e%2fsecret.txt"]) {
      expect(await (await get(path)).text()).not.toBe("secret");
    }
  });

  test("refuses a path the file system can't take", async () => {
    expect((await get("/%00")).status).toBe(400);
    expect((await get(`/${"a".repeat(5000)}`)).status).toBe(400);
  });

  test("reports a missing file", async () => {
    expect((await get("/assets/gone.js")).status).toBe(404);
  });
});
