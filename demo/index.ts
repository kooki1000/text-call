/** Starts the demo. `bun run demo` builds the website and the demo's page first. */

import { existsSync } from "node:fs";
import { join } from "node:path";
import { APP_NAME } from "../shared/app";
import { config } from "../server/config";
import { startDemo } from "./server";

const pageDir = join(import.meta.dir, "dist");
if (!existsSync(join(config.distDir, "_shell.html")) || !existsSync(join(pageDir, "index.html"))) {
  console.error("The demo isn't built yet. Run: bun run demo");
  process.exit(1);
}

const demo = await startDemo({ siteDir: config.distDir, pageDir, port: Number(process.env.DEMO_PORT ?? 4000) });

console.log(`${APP_NAME} on two phones: ${demo.url}`);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => void demo.stop().then(() => process.exit()));
}
