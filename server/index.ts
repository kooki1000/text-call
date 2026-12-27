import { existsSync } from "node:fs";
import { APP_NAME } from "../shared/app";
import { createApp } from "./app";
import { createAuth } from "./auth";
import { config } from "./config";
import { openData } from "./data";
import { createFriends } from "./friends";
import { lanAddresses, ownHosts } from "./network";

// Looked up each time, so a new call still works after the computer changes network.
const host = () => config.linkHost ?? lanAddresses()[0] ?? "localhost";

// Friends open the call link over plain HTTP, so they need no certificate.
const linkBase = () => `http://${host()}:${config.devAppPort ?? config.httpPort}`;
const data = openData(config.dataDir);
const auth = await createAuth({ ...data, hosts: ownHosts(config.linkHost) });
const friends = createFriends(data.database);
const app = createApp({ distDir: config.distDir, linkBase, auth, friends });
app.serve(config.httpPort);

// The share sheet and home screen install only work over HTTPS.
const hasCertificate = existsSync(config.certFile) && existsSync(config.keyFile);
if (hasCertificate) {
  app.serve(config.httpsPort, { cert: Bun.file(config.certFile), key: Bun.file(config.keyFile) });
}

console.log(`${APP_NAME} on this computer: http://localhost:${config.httpPort}`);
if (hasCertificate) console.log(`Open on your phone: https://${host()}:${config.httpsPort}`);
else console.log("No certificate found, so only HTTP is running. To add HTTPS: bun run cert");
