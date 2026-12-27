import { resolve } from "node:path";
import stylex from "@stylexjs/unplugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  root: "app",
  plugins: [
    // StyleX has to run before React.
    // The package types declare only the default export.
    // oxlint-disable-next-line import/no-named-as-default-member
    stylex.vite({
      dev: command === "serve",
      // Astryx's class names start with "x". A shared class would lift its style above the theme.
      classNamePrefix: "rt",
      // Astryx's layers come first, so the app's own styles win over the library's.
      useCSSLayers: { before: ["reset", "astryx-base", "astryx-theme"] },
    }),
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
    // Astryx colors use light-dark(). Older targets would rewrite it and break dark mode.
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // In development the Bun server still handles the calls and sign-in. Its proxy entries
    // keep the Host header, which sign-in checks.
    proxy: {
      "/socket.io": { target: "http://localhost:3000", ws: true },
      "/api/auth": { target: "http://localhost:3000" },
    },
  },
}));
