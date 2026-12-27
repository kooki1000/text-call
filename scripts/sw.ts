// Writes the service worker, which keeps a copy of the app on the phone. It runs
// after `vite build`, once every page has been written out.
import { join } from "node:path";
import { generateSW } from "workbox-build";

const dist = join(import.meta.dir, "..", "dist", "client");

const { count, size, warnings } = await generateSW({
  globDirectory: dist,
  globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"],
  swDest: join(dist, "sw.js"),
  // Call links aren't files. They get the same shell the server sends.
  navigateFallback: "/_shell.html",
  navigateFallbackDenylist: [/^\/socket\.io\//, /^\/api\//],
  // Files under assets/ have a hash in their name already.
  dontCacheBustURLsMatching: /^assets\//,
  // A rebuild takes over on the next load.
  skipWaiting: true,
  clientsClaim: true,
  cleanupOutdatedCaches: true,
  inlineWorkboxRuntime: true,
  sourcemap: false,
});

for (const warning of warnings) console.warn(warning);
console.log(`Service worker keeps ${count} files (${Math.round(size / 1024)} KB)`);
