import { resolve } from "node:path";
import stylex from "@stylexjs/unplugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { config } from "./server/config";

// A path as a glob that matches only itself.
const literal = (path: string) => path.replace(/[()[\]{}*?!+@|]/g, "\\$&");

/** StyleX has to run before React. The demo's page is built the same way. */
export const styling = (dev: boolean) =>
  // The package types declare only the default export.
  // oxlint-disable-next-line import/no-named-as-default-member
  stylex.vite({
    dev,
    // Astryx's class names start with "x". A shared class would lift its style above the theme.
    classNamePrefix: "rt",
    // Astryx's layers come first, so the app's own styles win over the library's.
    useCSSLayers: { before: ["reset", "astryx-base", "astryx-theme"] },
  });

// Astryx colors use light-dark(). Older targets would rewrite it and break dark mode.
export const cssTarget = ["chrome123", "edge123", "firefox120", "safari17.5"];

export default defineConfig(({ command }) => ({
  root: "app",
  plugins: [
    styling(command === "serve"),
    // The main page is written out as HTML at build time. A call link can't be,
    // so it opens an empty shell that the browser fills in.
    tanstackStart({
      // Any address but "/" will do for the shell, which holds no page of its own.
      spa: { enabled: true, maskPath: "/call", prerender: { outputPath: "/_shell.html" } },
      prerender: { enabled: true, crawlLinks: false, autoStaticPathsDiscovery: false },
      pages: [{ path: "/" }],
    }),
    react(),
  ],
  build: {
    // Absolute, or the step that writes out the pages looks a folder too high.
    outDir: resolve(import.meta.dirname, "dist"),
    emptyOutDir: true,
    cssTarget,
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // This server is open to the network and can read the whole repo, so the accounts
    // and the sign-in secret are refused. The rest are Vite's own, which this list replaces.
    fs: {
      deny: [
        `${literal(config.dataDir)}/**`,
        ".env",
        ".env.*",
        "*.{crt,pem,key,p12,pfx,cer,der}",
        ".npmrc",
        ".yarnrc.yml",
        "**/.git/**",
      ],
    },
    // In development the Bun server still handles the calls and sign-in. Its proxy entries
    // keep the Host header, which sign-in checks.
    proxy: {
      "/socket.io": { target: "http://localhost:3000", ws: true },
      "/api/auth": { target: "http://localhost:3000" },
    },
  },
}));
