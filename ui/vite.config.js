
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({
  root: resolve(import.meta.dirname),

  plugins: [
    react(),
    tailwindcss(),
     visualizer({
    filename: "../frontend-dist/stats.html",
    open: true,
    gzipSize: true,
    brotliSize: true,
  }),
  ],

  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/admin": "http://127.0.0.1:8000",
      "/health": "http://127.0.0.1:8000",
    },
  },

  build: {
    outDir: resolve(import.meta.dirname, "../frontend-dist"),
    emptyOutDir: true,
    sourcemap: false,

    // JavaScript chunk warning threshold
    chunkSizeWarningLimit: 500,
  },
});
