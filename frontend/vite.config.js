import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Resolve the repository's canonical path. This avoids Vite/Rollup producing
// mixed paths when the project is opened through a Windows directory junction.
const projectRoot = realpathSync(fileURLToPath(new URL(".", import.meta.url)));
if (process.cwd() !== projectRoot) {
  process.chdir(projectRoot);
}

export default defineConfig({
  root: projectRoot,
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: process.env.VITE_API_URL || "http://localhost:8080",
        changeOrigin: true
      }
    }
  }
});
