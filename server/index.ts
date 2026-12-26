import { existsSync } from "node:fs";
import { APP_NAME } from "../shared/app";
import { createApp } from "./app";
import { config } from "./config";
import { lanAddresses } from "./network";

// Looked up each time, so a new call still works after the computer changes network.
const host = () => config.linkHost ?? lanAddresses()[0] ?? "localhost";

// Friends open the call link over plain HTTP, so they need no certificate.
const linkBase = () => `http://${host()}:${config.devAppPort ?? config.httpPort}`;
const app = createApp({ distDir: config.distDir, linkBase });
app.serve(config.httpPort);

// The share sheet, copying and home screen install only work over HTTPS.
const hasCertificate = existsSync(config.certFile) && existsSync(config.keyFile);
if (hasCertificate) {
  app.serve(config.httpsPort, { cert: Bun.file(config.certFile), key: Bun.file(config.keyFile) });
}

console.log(`${APP_NAME} on this computer: http://localhost:${config.httpPort}`);
if (hasCertificate) console.log(`Open on your phone: https://${host()}:${config.httpsPort}`);
else console.log("No certificate found, so only HTTP is running. To add HTTPS: bun run cert");
