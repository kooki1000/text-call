import { join } from "node:path";

const root = join(import.meta.dir, "..");

export const config = {
  httpPort: Number(process.env.HTTP_PORT ?? 3000),
  httpsPort: Number(process.env.HTTPS_PORT ?? 3443),
  distDir: join(root, "dist", "client"),
  certFile: join(root, "certs", "cert.pem"),
  keyFile: join(root, "certs", "key.pem"),
  /** In development the app is served by Vite, so call links point there. */
  devAppPort: process.env.DEV_APP_PORT,
  /** The address phones use to reach this computer. Found automatically unless set. */
  linkHost: process.env.LINK_HOST,
};
