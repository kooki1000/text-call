import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { staticFiles } from "./static";

const parent = mkdtempSync(join(tmpdir(), "ringtype-static-"));
const root = join(parent, "dist");
mkdirSync(join(root, "assets"), { recursive: true });
writeFileSync(join(root, "index.html"), "app");
writeFileSync(join(root, "assets", "main.js"), "code");
writeFileSync(join(parent, "secret.txt"), "secret");
afterAll(() => rmSync(parent, { recursive: true }));

const serve = staticFiles(root);
const get = (path: string) => serve(new Request(`http://phone.test${path}`));

describe("staticFiles", () => {
  test("serves built files", async () => {
    const response = await get("/assets/main.js");
    expect(await response.text()).toBe("code");
    expect(response.headers.get("Cache-Control")).toContain("immutable");
  });

  test("opens the app for a call link", async () => {
    expect(await (await get("/c/k7f2q9xm")).text()).toBe("app");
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
