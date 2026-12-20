import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfigWithTheme } from "vitepress";
import { agentFilesTransformHead, emitAgentFiles } from "../lib/agent-files.mjs";
import { SITE_BASE, TOP_TABS } from "../lib/routes.mjs";

interface SiteThemeConfig {
  tabs: ReadonlyArray<{ label: string; id: string; path: string }>;
}

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export default defineConfigWithTheme<SiteThemeConfig>({
  lang: "en",
  title: "j3w1/theme",
  description: "Compact black-and-red UI kit for Vue 3.5: components, design tokens and app themes.",
  base: SITE_BASE,
  srcDir: "./pages",
  outDir: "../dist",
  cacheDir: "../.cache/vitepress",
  appearance: false,
  cleanUrls: false,
  markdown: {
    anchor: {
      level: [2, 6],
    },
  },
  head: [
    ["meta", { name: "color-scheme", content: "dark" }],
    ["link", { rel: "icon", type: "image/svg+xml", href: `${SITE_BASE}favicon.svg` }],
  ],
  themeConfig: {
    tabs: TOP_TABS,
  },
  transformHead(context) {
    return agentFilesTransformHead(context);
  },
  async buildEnd(siteConfig) {
    await emitAgentFiles({ distDir: siteConfig.outDir });
  },
  vite: {
    publicDir: path.join(siteDir, "public"),
  },
});
