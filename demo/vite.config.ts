/** Builds the demo's page, which isn't part of the website. */

import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { cssTarget, styling } from "../vite.config";

export default defineConfig(({ command }) => ({
  root: resolve(import.meta.dirname, "page"),
  publicDir: false,
  plugins: [styling(command === "serve"), react()],
  build: { outDir: resolve(import.meta.dirname, "dist"), emptyOutDir: true, cssTarget },
}));
