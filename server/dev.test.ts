import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { get } from "node:http";
import { join } from "node:path";
import { createServer, type ViteDevServer } from "vite";

const root = join(import.meta.dir, "..");
// Inside the repo, where the dev server can read, as data/ is.
const dir = mkdtempSync(join(root, "node_modules", ".data-test-"));
const SECRET = "not for the network";
let server: ViteDevServer;

beforeAll(async () => {
  writeFileSync(join(dir, "secret"), SECRET);
  const before = process.env.DATA_DIR;
  process.env.DATA_DIR = dir;
  server = await createServer({
    configFile: join(root, "vite.config.ts"),
    server: { port: 0, host: "localhost" },
    logLevel: "silent",
  });
  if (before === undefined) delete process.env.DATA_DIR;
  else process.env.DATA_DIR = before;
  await server.listen(0);
}, 30_000);

afterAll(async () => {
  await server?.close();
  rmSync(dir, { recursive: true, force: true });
});

/** Asks for a path exactly as written, which fetch would tidy up first. */
function ask(path: string) {
  const { port } = server.httpServer!.address() as { port: number };
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    get({ host: "localhost", port, path }, (response) => {
      let body = "";
      response.on("data", (chunk) => (body += chunk));
      response.on("end", () => resolve({ status: response.statusCode!, body }));
    }).on("error", reject);
  });
}

test("the dev server won't hand out the accounts or the secret", async () => {
  const file = join(dir, "secret");
  const name = file.slice(root.length + 1);
  const spellings = [
    `/@fs${file}`,
    `/@fs${file}?raw`,
    `/@fs${file}?import&raw`,
    `/@fs${file.toUpperCase()}`,
    `/@fs${root}/app/../${name}`,
    `/../${name}`,
    `/%2e%2e/${name}`,
  ];
  for (const path of spellings) expect((await ask(path)).body, path).not.toContain(SECRET);
  expect((await ask(`/@fs${file}`)).status).toBe(403);
  // The rest of the repo is still served.
  expect((await ask(`/@fs${root}/shared/app.ts`)).status).toBe(200);
});
