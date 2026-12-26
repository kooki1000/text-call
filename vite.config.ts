import stylex from "@stylexjs/unplugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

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
    // The icon, manifest and service worker that let a phone install the app.
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "Ringtype",
        short_name: "Ringtype",
        description: "A phone call, made of typing.",
        display: "standalone",
        theme_color: "#FFFFFF",
        background_color: "#FFFFFF",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          // The drawing stays clear of the edges, so Android can crop it to any shape.
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
      },
    }),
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
