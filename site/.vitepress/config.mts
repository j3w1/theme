import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfigWithTheme } from "vitepress";
import { SITE_BASE, TOP_TABS } from "../lib/routes.mjs";
import { acquireVitePressBuildLock, buildHeadForPage, emitSeoArtifacts } from "../lib/seo.mjs";

interface SiteThemeConfig {
  tabs: ReadonlyArray<{ label: string; id: string; path: string }>;
}

const siteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export default async (env?: { command?: string }) => {
  const releaseBuildLock = env?.command === "build" ? await acquireVitePressBuildLock() : null;

  return defineConfigWithTheme<SiteThemeConfig>({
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
    vite: {
      publicDir: path.join(siteDir, "public"),
    },
    async transformHead(ctx) {
      return buildHeadForPage(ctx);
    },
    async buildEnd(siteConfig) {
      try {
        await emitSeoArtifacts(siteConfig.outDir);
      } finally {
        releaseBuildLock?.();
      }
    },
  });
};
