import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfigWithTheme } from "vitepress";
import { agentFilesTransformHead, emitAgentFiles } from "../lib/agent-files.mjs";
import { ICON_LINKS } from "../lib/mark.mjs";
import { buildRedirectContext, writeRedirectPages } from "../lib/redirects.mjs";
import { buildSearchItems, buildSidebarGroups } from "../lib/docs-data.mjs";
import { SITE_BASE, TOP_TABS } from "../lib/routes.mjs";
import { buildHeadForPage, emitSeoArtifacts } from "../lib/seo.mjs";

interface SiteRouteIndex {
  base: string;
  components: ReadonlyArray<string>;
  legacyComponents: Readonly<Record<string, string>>;
}

interface SiteThemeConfig {
  tabs: ReadonlyArray<{ label: string; id: string; path: string }>;
  routeIndex: SiteRouteIndex;
  sidebarGroups: ReturnType<typeof buildSidebarGroups>;
  searchItems: ReturnType<typeof buildSearchItems>;
}

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { routeIndex, detailed } = await buildRedirectContext();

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
    ...ICON_LINKS.map(({ href, ...link }): [string, Record<string, string>] => ["link", { ...link, href: `${SITE_BASE}${href}` }]),
  ],
  themeConfig: {
    tabs: TOP_TABS,
    routeIndex,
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
    return [...agentHead, ...seoHead];
  },
  async buildEnd(siteConfig) {
    await writeRedirectPages(siteConfig.outDir);
    await emitAgentFiles({ distDir: siteConfig.outDir });
    await emitSeoArtifacts(siteConfig.outDir);
  },
  vite: {
    publicDir: path.join(siteDir, "public"),
  },
});
