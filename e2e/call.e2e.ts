/**
 * A whole call between two browsers, with one of them cut off in the middle. It uses
 * only what's on the screens, so how the phones and the server talk can change.
 * Run it with `bun run test:browser`, which builds the website first.
 */

import { afterAll, beforeAll, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { connect, createServer, type AddressInfo, type Socket } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { expect } from "playwright/test";

const root = join(import.meta.dir, "..");
const dataDir = mkdtempSync(join(tmpdir(), "ringtype-e2e-"));

/** The friend's way to the server, which can be cut like a lost Wi-Fi signal. */
function createWifi(serverPort: number) {
  const open = new Set<Socket>();
  let cut = false;
  const proxy = createServer((phone) => {
    if (cut) return void phone.destroy();
    const server = connect(serverPort, "127.0.0.1");
    for (const end of [phone, server]) {
      open.add(end);
      end.on("error", () => {});
      end.on("close", () => {
        open.delete(end);
        phone.destroy();
        server.destroy();
      });
    }
    phone.pipe(server).pipe(phone);
  });
  return {
    proxy,
    cut() {
      cut = true;
      for (const end of open) end.destroy();
    },
    restore() {
      cut = false;
    },
  };
}

function freePort() {
  const probe = Bun.serve({ port: 0, fetch: () => new Response() });
  const port = probe.port!;
  void probe.stop(true);
  return port;
}

const port = freePort();
const wifi = createWifi(port);
let server: Bun.Subprocess;
let browser: Browser;

beforeAll(async () => {
  await new Promise<void>((resolve) => wifi.proxy.listen(0, "127.0.0.1", resolve));
  server = Bun.spawn(["bun", "server/index.ts"], {
    cwd: root,
    env: {
      ...process.env,
      HTTP_PORT: String(port),
      HTTPS_PORT: "0",
      DATA_DIR: dataDir,
      // Call links go through the friend's Wi-Fi, which is how theirs can be cut.
      LINK_HOST: "localhost",
      DEV_APP_PORT: String((wifi.proxy.address() as AddressInfo).port),
    },
    stdout: "ignore",
    stderr: "inherit",
  });
  const answers = () =>
    fetch(`http://localhost:${port}/call`).then(
      (response) => response.ok,
      () => false,
    );
  await expect.poll(answers, { timeout: 15_000 }).toBe(true);
  browser = await chromium.launch();
}, 30_000);

afterAll(async () => {
  await browser?.close();
  server?.kill();
  wifi.cut();
  wifi.proxy.close();
  rmSync(dataDir, { recursive: true, force: true });
});

/** A phone-sized browser of its own, sharing nothing with the other. */
async function openPhone() {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    permissions: ["clipboard-read", "clipboard-write"],
    serviceWorkers: "block",
  });
  return context.newPage();
}

const typing = (page: Page) => page.getByRole("textbox", { name: /^Your words/ });
/** The part of the call screen that shows someone else's words. */
const theirs = (page: Page, name: string) => page.getByRole("region", { name });
const receiptRow = (page: Page, label: string) => page.getByRole("row").filter({ hasText: label }).getByRole("cell");
/** The headline, names, times and numbers, word for word. The buttons under them are left out. */
const receiptText = async (page: Page) => (await page.getByRole("main").innerText()).split("Share receipt")[0];

test("a call catches up after a dropped connection, and both get the same receipt", async () => {
  const mia = await openPhone();
  const sam = await openPhone();

  await mia.goto(`http://localhost:${port}/call`);
  await mia.getByLabel("Your name").fill("Mia");
  await mia.getByRole("button", { name: "New call" }).click();
  await mia.getByRole("button", { name: "Copy" }).click();
  await expect(mia.getByRole("button", { name: "Copied" })).toBeVisible();

  await sam.goto(await mia.evaluate<string>("navigator.clipboard.readText()"));
  await sam.getByLabel("Your name").fill("Sam");
  await sam.getByRole("button", { name: "Answer" }).click();

  // Both ways, with a letter taken back.
  await typing(mia).pressSequentially("Can you hear me?");
  await expect(theirs(sam, "Mia")).toContainText("Can you hear me?");
  await typing(sam).pressSequentially("Loud and clearr");
  await typing(sam).press("Backspace");
  await expect(theirs(mia, "Sam")).toContainText("Loud and clear");

  wifi.cut();
  await expect(sam.getByText("You're offline. Reconnecting…")).toBeVisible();
  await expect(theirs(mia, "Sam").getByText("Reconnecting…")).toBeVisible({ timeout: 15_000 });

  // Neither can be reached, and both go on typing.
  await typing(mia).press("Enter");
  await typing(mia).pressSequentially("Still there?");
  await typing(sam).press("Enter");
  await typing(sam).pressSequentially("Typed with no signall");
  await typing(sam).press("Backspace");
  await expect(theirs(mia, "Sam")).not.toContainText("no signal");
  await expect(theirs(sam, "Mia")).not.toContainText("Still there?");

  wifi.restore();
  await expect(theirs(mia, "Sam")).toContainText("Typed with no signal", { timeout: 15_000 });
  await expect(theirs(sam, "Mia")).toContainText("Still there?", { timeout: 15_000 });
  await expect(mia.getByText("Reconnecting…")).toBeHidden();

  await mia.getByRole("button", { name: "End call" }).click();
  for (const page of [mia, sam]) {
    await expect(page.getByText("Call receipt")).toBeVisible();
    // Everything typed is counted, including what was typed with no connection.
    await expect(receiptRow(page, "Letters typed")).toHaveText(["28", "36"]);
    await expect(receiptRow(page, "Letters taken back")).toHaveText(["0", "2"]);
  }
  expect(await receiptText(sam)).toBe(await receiptText(mia));
}, 60_000);
