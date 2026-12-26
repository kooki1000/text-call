import stylex from "@stylexjs/unplugin";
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
    react(),
  ],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    // Astryx colors use light-dark(). Older targets would rewrite it and break dark mode.
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // In development the Bun server still handles the calls.
    proxy: { "/socket.io": { target: "http://localhost:3000", ws: true } },
  },
}));
