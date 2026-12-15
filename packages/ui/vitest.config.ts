import path from "node:path";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: pkgRoot,
  plugins: [vue()],
  test: {
    environment: "happy-dom",
    include: ["tests/**/*.test.ts"],
  },
});
