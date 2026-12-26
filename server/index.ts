import { existsSync } from "node:fs";
import { APP_NAME } from "../shared/app";
import { config } from "./config";
import { lanAddresses } from "./network";
import { staticFiles } from "./static";

const serveApp = staticFiles(config.distDir);
const host = config.linkHost ?? lanAddresses()[0] ?? "localhost";

// Friends open the call link over plain HTTP, so they need no certificate.
Bun.serve({ port: config.httpPort, development: false, fetch: serveApp });

// The share sheet, copying and home screen install only work over HTTPS.
const hasCertificate = existsSync(config.certFile) && existsSync(config.keyFile);
if (hasCertificate) {
  Bun.serve({
    port: config.httpsPort,
    // Bun's error page would show source lines and file paths to anyone on the Wi-Fi.
    development: false,
    tls: { cert: Bun.file(config.certFile), key: Bun.file(config.keyFile) },
    fetch: serveApp,
  });
}

console.log(`${APP_NAME} on this computer: http://localhost:${config.httpPort}`);
if (hasCertificate) console.log(`Open on your phone: https://${host}:${config.httpsPort}`);
else console.log("No certificate found, so only HTTP is running. To add HTTPS: bun run cert");
