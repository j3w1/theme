import path from "node:path";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vite";

const pkgRoot = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: pkgRoot,
  plugins: [vue()],
  // Fixtures load by dynamic import, so pre-bundle what they use; a late discovery reloads every open page.
  optimizeDeps: { include: ["vue", "@vue/server-renderer"] },
});
