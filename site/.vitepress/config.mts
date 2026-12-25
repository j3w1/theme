import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfigWithTheme, type HeadConfig } from "vitepress";
import type { J3DocsThemeConfig } from "@j3w1/ui/docs/vitepress";
import { agentFilesTransformHead, emitAgentFiles } from "../lib/agent-files.mjs";
import { emitFontLicences } from "../lib/font-licences.mjs";
import { ICON_LINKS } from "../lib/mark.mjs";
import { buildSearchItems, buildSidebarGroups, buildVersions } from "../lib/docs-data.mjs";
import { playgroundPlugin } from "../lib/playground.mjs";
import { buildDetailedRoutes, SITE_BASE, TOP_TABS } from "../lib/routes.mjs";
import { buildHeadForPage, emitSeoArtifacts } from "../lib/seo.mjs";

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const detailed = await buildDetailedRoutes();

export default defineConfigWithTheme<J3DocsThemeConfig>({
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
    ...ICON_LINKS.map(({ href, ...link }): [string, Record<string, string>] => ["link", { ...link, href: `${SITE_BASE}${href}` }]),
  ],
  themeConfig: {
    brand: { name: "j3w1 / theme", icon: "j3w1" },
    repository: "https://github.com/j3w1/theme",
    versions: buildVersions(detailed),
    tabs: TOP_TABS,
    sidebarGroups: buildSidebarGroups(detailed),
    searchItems: buildSearchItems(detailed),
  },
  transformHtml(code, _id, ctx) {
    if (ctx.page === "404.md" && ctx.content) {
      return code.replace('<div id="app"></div>', `<div id="app">${ctx.content}</div>`);
    }
  },
  async transformHead(context) {
    const [agentHead, seoHead] = await Promise.all([
      agentFilesTransformHead(context),
      buildHeadForPage(context),
    ]);
    // Every page draws its first text in these two faces; loading them with the page keeps the text from jumping.
    const fontHead: HeadConfig[] = context.assets
      .filter((file) => /\/HackNerdFont-(?:Regular|Bold)\.[^/]*woff2$/.test(file))
      .map((href) => ["link", { rel: "preload", as: "font", type: "font/woff2", href, crossorigin: "" }]);
    return [...fontHead, ...agentHead, ...seoHead];
  },
  async buildEnd(siteConfig) {
    await emitAgentFiles({ distDir: siteConfig.outDir });
    await emitSeoArtifacts(siteConfig.outDir);
    await emitFontLicences(siteConfig.outDir);
  },
  vite: {
    plugins: [playgroundPlugin()],
    publicDir: path.join(siteDir, "public"),
    // Lightning CSS rounds the v5 text sizes (0.7187496875rem becomes 0.71875rem), which moves glyphs by a pixel.
    build: { cssMinify: "esbuild" },
  },
});
