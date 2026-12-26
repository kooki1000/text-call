import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "app",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    // In development the Bun server still handles the calls.
    proxy: { "/socket.io": { target: "http://localhost:3000", ws: true } },
  },
});
