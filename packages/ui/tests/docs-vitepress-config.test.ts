// @vitest-environment node
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createMarkdownRenderer, type PageData, type SiteConfig } from "vitepress";
import { defineDocsConfig } from "../src/docs/vitepress-config";
import { describePage, plainAddress, sidebarPages } from "../src/docs/pages";

const themeConfig = {
  tabs: [{ id: "docs", label: "Docs", path: "/" }, { id: "api", label: "API", path: "/api/" }],
  sidebarGroups: [
    { id: "guide", label: "Guide", items: [{ id: "home", label: "Home", href: "/docs/" }, { id: "start", label: "Start", href: "/docs/guide/start.html" }] },
    { id: "api", label: "API", items: [{ id: "button", label: "Button", href: "/docs/api/button.html" }] },
  ],
};
const transformPageData = vi.fn(async (_page: PageData) => ({ frontmatter: { checked: true } }));
const buildEnd = vi.fn();
const config = defineDocsConfig({ themeConfig, transformPageData, buildEnd, markdown: { headers: { level: [2, 3] } }, vite: { ssr: { noExternal: "acme" } } });

let dir = "";
let md: Awaited<ReturnType<typeof createMarkdownRenderer>>;
beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "docs-config-"));
  md = await createMarkdownRenderer(dir, config.markdown, "/docs/");
});
afterAll(() => rm(dir, { recursive: true, force: true }));

// As VitePress renders one page: the Markdown first, then the page's data.
async function page(relativePath: string, source: string, data: Partial<PageData> = {}) {
  const env: Record<string, unknown> = { path: path.join(dir, relativePath), relativePath, realPath: path.join(dir, relativePath), includes: [] };
  const html = await md.renderAsync(source, env);
  const extra = await config.transformPageData?.(
    { relativePath, filePath: relativePath, title: env.title, description: "", headers: env.headers, frontmatter: {}, ...data } as PageData,
    { siteConfig: { cleanUrls: false, site: { base: "/docs/", title: "Acme", themeConfig } } } as never,
  );
  return { html, env, extra: extra as { markdown?: string; frontmatter?: unknown } };
}

it("draws code blocks as J3Code with their language, name and lines", async () => {
  const { html } = await page("code.md", '# Code\n\n```ts:line-numbers {1,3-4} [app.ts]\nconst a = "<b>";\n{{ raw }}\n```\n\n```\nplain\n```\n\n``` js\nspaced\n```\n');
  expect(html).toContain('<J3Code class="docs-code" lang="ts" label="app.ts" line-numbers :highlights="[1,3,4]" text="const a = &quot;&lt;b&gt;&quot;;&#10;{{ raw }}" />');
  expect(html).toContain('<J3Code class="docs-code" text="plain" />');
  expect(html).toContain('<J3Code class="docs-code" lang="js" label="js" text="spaced" />');
  expect(html).not.toMatch(/<pre|header-anchor|<button/);
});

it("draws files loaded into a page and code groups as J3Code too", async () => {
  await writeFile(path.join(dir, "sample.ts"), "export const loaded = 1;\n");
  const { html, extra } = await page("group.md", "# Group\n\n<<< @/sample.ts\n\n::: code-group\n```sh [npm]\nnpm i\n```\n```sh [pnpm]\npnpm i\n```\n:::\n");
  expect(html).toContain('text="export const loaded = 1;"');
  expect(html).toContain('label="npm" text="npm i"');
  expect(html).toContain('label="pnpm" text="pnpm i"');
  expect(html).not.toMatch(/<input|vp-code-group/);
  expect(extra.markdown).toContain("# Group\n\n```ts [sample.ts]\nexport const loaded = 1;\n```\n");
});

it("draws notes as J3Callout", async () => {
  const { html } = await page("notes.md", "# Notes\n\n::: tip\nOne\n:::\n\n::: danger Stop `here`\nTwo\n:::\n\n> [!WARNING]\n> Three\n");
  expect(html).toContain('<J3Callout class="docs-note" kind="tip" title="Tip">');
  expect(html).toContain('<J3Callout class="docs-note" kind="danger" title="Stop here">');
  expect(html).toContain('<J3Callout class="docs-note" kind="warning" title="Warning">');
  expect(html.match(/<\/J3Callout>/g)).toHaveLength(3);
  expect(html).not.toContain("custom-block");
});

it("publishes an included file without the folder it came from", async () => {
  await writeFile(path.join(dir, "part.md"), "Shared text.\n");
  const { html, extra } = await page("include.md", "# Include\n\n<!--@include: ./part.md-->\n\nAfter.\n");
  expect(html).toContain("Shared text.");
  expect(extra.markdown).toMatch(/^# Include\n+Shared text\.\n+After\.$/);
  expect(extra.markdown).not.toContain(dir);
});

it("takes the title out of the article, and keeps the page's Markdown without its scripts", async () => {
  const { html, env, extra } = await page("guide/start.md", "---\ndescription: First steps.\n---\n<script setup>\nconst x = 1\n</script>\n\n# Start\n\n## Install\n\nText.\n\n### Later\n", { description: "First steps." });
  expect(env.title).toBe("Start");
  expect(html).not.toContain("<h1");
  expect(html).toContain('id="install"');
  expect((env.headers as { slug: string }[]).map(({ slug }) => slug)).toEqual(["install"]);
  expect(extra).toEqual({ frontmatter: { checked: true }, markdown: "# Start\n\n## Install\n\nText.\n\n### Later" });
  expect((await page("index.md", "Welcome.", { title: "" })).extra.markdown, "a page without a title takes its sidebar label").toBe("# Home\n\nWelcome.");
  expect((await page("loose.md", "Text.\r\n\r\n<style>\r\n.a { gap: 0 }\r\n</style>\r\n", { title: "" })).extra.markdown, "and outside the sidebar the site's title").toBe("# Acme\n\nText.");
});

it("writes the Markdown pages and llms.txt in the sidebar's order, and never over the app's own llms.txt", async () => {
  const outDir = await mkdtemp(path.join(dir, "out-"));
  const site = { outDir, cleanUrls: false, site: { base: "/docs/", title: "Acme", description: "The kit.", themeConfig } } as unknown as SiteConfig<typeof themeConfig>;
  await config.buildEnd?.(site);
  expect(await readFile(path.join(outDir, "guide/start.md"), "utf8")).toBe("# Start\n\n## Install\n\nText.\n\n### Later\n");
  const index = await readFile(path.join(outDir, "llms.txt"), "utf8");
  expect(index.startsWith("# Acme\n\n> The kit.\n\n## Guide\n\n- [Home](/docs/index.md)\n- [Start](/docs/guide/start.md): First steps.\n\n## Pages\n\n- [Code](/docs/code.md)\n")).toBe(true);
  expect(buildEnd).toHaveBeenCalledWith(site);
  await writeFile(path.join(outDir, "llms.txt"), "own");
  await config.buildEnd?.(site);
  expect(await readFile(path.join(outDir, "llms.txt"), "utf8")).toBe("own");
});

it("keeps the app's own settings", () => {
  expect(config.vite?.ssr?.noExternal).toEqual(["@j3w1/ui", "acme"]);
  expect(config.vite?.optimizeDeps?.exclude).toEqual(["@j3w1/ui"]);
  expect(config.appearance).toBe(false);
  expect(defineDocsConfig({ vite: { ssr: { noExternal: true } } }).vite?.ssr?.noExternal).toBe(true);
  expect(defineDocsConfig({ appearance: "dark" }).appearance).toBe("dark");
});

it("finds a page's place, tab and neighbours by its address", () => {
  expect(["/docs/a.html", "/docs/a#b", "/docs/a?c=1", "/docs/%61"].map(plainAddress)).toEqual(["/docs/a", "/docs/a", "/docs/a", "/docs/a"]);
  expect(["/docs/index.html", "/docs/", "/docs/%"].map(plainAddress)).toEqual(["/docs/", "/docs/", "/docs/%"]);
  expect(sidebarPages(themeConfig.sidebarGroups).map(({ id, groups }) => [id, ...groups])).toEqual([["home", "Guide"], ["start", "Guide"], ["button", "API"]]);
  expect(sidebarPages([
    { label: "Site", href: "https://acme.test/" }, { label: "Later", href: "/docs/later", disabled: true }, { label: "Part", href: "/docs/a#b" }, { label: "One", value: 1, href: "/docs/one" },
  ]).map(({ id }) => id), "only pages count, and a number stays a number").toEqual([1]);
  const data = { title: "Button", description: "", headers: [], frontmatter: {}, filePath: "", relativePath: "api/button.md" } as PageData;
  expect(describePage(data, themeConfig, { base: "/docs/", title: "Acme", cleanUrls: true })).toMatchObject({
    id: "button", tab: "API", breadcrumbs: [{ label: "API" }, { label: "Button" }], previous: { label: "Start", href: "/docs/guide/start.html" }, next: undefined, editHref: undefined,
  });
  expect(describePage({ ...data, title: "", relativePath: "api/button.md" }, themeConfig, { base: "/docs/", title: "Acme" }).title).toBe("Button");
  expect(describePage({ ...data, title: "", relativePath: "a#b?.md" }, themeConfig, { base: "/docs/", title: "Acme" })).toMatchObject({ id: "a#b?.md", title: "Acme" });
  expect(describePage({ ...data, relativePath: "extra.md" }, themeConfig, { base: "/docs/", title: "Acme" })).toMatchObject({ id: "extra.md", tab: "Docs", breadcrumbs: undefined, previous: undefined, next: undefined });
});
