import { mkdirSync } from "node:fs";
import { hostname } from "node:os";
import { dirname } from "node:path";
import { config } from "../server/config";
import { lanAddresses } from "../server/network";

const mkcert = Bun.which("mkcert");
if (!mkcert) {
  console.error("mkcert isn't installed. On a Mac: brew install mkcert");
  process.exit(1);
}

const run = (...args: string[]) => {
  const { exitCode } = Bun.spawnSync([mkcert, ...args], { stdio: ["inherit", "inherit", "inherit"] });
  if (exitCode !== 0) process.exit(exitCode);
};

const localName = hostname().endsWith(".local") ? hostname() : `${hostname()}.local`;
const hosts = ["localhost", "127.0.0.1", "::1", localName.toLowerCase(), ...lanAddresses()];
if (config.linkHost) hosts.push(config.linkHost);

mkdirSync(dirname(config.certFile), { recursive: true });
run("-install");
run("-cert-file", config.certFile, "-key-file", config.keyFile, ...hosts);

const { stdout } = Bun.spawnSync([mkcert, "-CAROOT"]);
console.log(`
To trust this certificate on a test phone, send it this file:
  ${stdout.toString().trim()}/rootCA.pem

iPhone:  AirDrop it, install it under Settings > General > VPN & Device Management,
         then switch it on under Settings > General > About > Certificate Trust Settings.
Android: copy it over, then Settings > Security > Encryption & credentials >
         Install a certificate > CA certificate. Menu names vary by phone.

Never send anyone rootCA-key.pem. Run this again if your computer's address changes.`);
