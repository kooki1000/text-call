/** What the server writes to disk: the accounts database and the secret that signs sessions. */

import { Database } from "bun:sqlite";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** Made on the first start and kept, so restarting doesn't sign everyone out. */
function keptSecret(file: string) {
  try {
    writeFileSync(file, randomBytes(32).toString("base64"), { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  return readFileSync(file, "utf8").trim();
}

export function openData(dir: string) {
  // Only this computer's user may look inside.
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const database = new Database(join(dir, "ringtype.sqlite"));
  database.run("PRAGMA journal_mode = WAL");
  // SQLite leaves these off, and deleting an account should take its sessions with it.
  database.run("PRAGMA foreign_keys = ON");
  return { database, secret: process.env.BETTER_AUTH_SECRET || keptSecret(join(dir, "secret")) };
}
