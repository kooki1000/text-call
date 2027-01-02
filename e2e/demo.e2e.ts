/**
 * The two-phone demo in a browser, from what's on the screen: typing reaches the
 * other phone, a switched-off phone catches up, and Start over gives a new call.
 * Run it with `bun run test:browser`, which builds the website and the demo first.
 */

import { afterAll, beforeAll, test } from "bun:test";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { expect } from "playwright/test";
import { startDemo } from "../demo/server";

const root = join(import.meta.dir, "..");
let demo: Awaited<ReturnType<typeof startDemo>>;
let browser: Browser;

beforeAll(async () => {
  demo = await startDemo({ siteDir: join(root, "dist", "client"), pageDir: join(root, "demo", "dist"), port: 0 });
  browser = await chromium.launch();
}, 30_000);

afterAll(async () => {
  await browser?.close();
  await demo?.stop();
});

const phone = (page: Page, name: string) => page.frameLocator(`iframe[title="The call on ${name}’s phone"]`);
const typing = (page: Page, name: string) => phone(page, name).getByRole("textbox", { name: /^Your words/ });
const theirs = (page: Page, name: string, other: string) => phone(page, name).getByRole("region", { name: other });
const server = (page: Page) => page.getByRole("region", { name: "The server" });
const wifi = (page: Page, name: string) =>
  page.getByRole("region", { name: `${name}’s phone` }).getByRole("switch", { name: "Wi-Fi" });

test("two phones on one page talk, drop and catch up", async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(demo.url);

  // What they had typed already, unlocked by the phones.
  await expect(theirs(page, "Mia", "Sam")).toContainText("running five late", { timeout: 15_000 });
  await expect(theirs(page, "Sam", "Mia")).toContainText("i’ll get us coffee", { timeout: 15_000 });

  // The keyboard starts on Mia's phone.
  await expect(typing(page, "Mia")).toBeFocused();
  await page.keyboard.type(" and a bun");
  await expect(theirs(page, "Sam", "Mia")).toContainText("coffee and a bun");
  // The server's list has only locked text.
  await expect(server(page).getByRole("listitem").last()).toContainText("Mia");
  await expect(server(page)).not.toContainText("coffee and a bun");

  await wifi(page, "Sam").click();
  await expect(phone(page, "Sam").getByText("You're offline. Reconnecting…")).toBeVisible();
  await expect(server(page)).toContainText("Sam is offline");
  // The switch leaves the keyboard where it was.
  await page.keyboard.type(", too");
  await expect(server(page)).toContainText("Kept for Sam");

  await wifi(page, "Sam").click();
  await expect(theirs(page, "Sam", "Mia")).toContainText("a bun, too", { timeout: 15_000 });

  await page.getByRole("button", { name: "Start over" }).click();
  await expect(theirs(page, "Sam", "Mia")).toContainText("i’ll get us coffee", { timeout: 15_000 });
  await expect(theirs(page, "Sam", "Mia")).not.toContainText("a bun");

  await phone(page, "Mia").getByRole("button", { name: "End call" }).click();
  await expect(server(page)).toContainText("The call ended. Start over for a new one.");
  await expect(phone(page, "Sam").getByText("Call receipt")).toBeVisible();
}, 90_000);
