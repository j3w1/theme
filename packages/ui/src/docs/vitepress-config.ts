// The VitePress settings the docs theme needs (@j3w1/ui/docs/vitepress-config, #703). It runs in Node, in an app's
// .vitepress/config file, so it imports no component and no stylesheet.
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { MarkdownRenderer, PageData, UserConfig } from "vitepress";
import { fileAddress, pageAddress, pageTitle, plainAddress, sidebarPages } from "./pages";
import type { J3DocsThemeConfig } from "./vitepress-types";

type Rule = NonNullable<MarkdownRenderer["renderer"]["rules"][string]>;

/** What VitePress' own plugins leave in the environment of one page's render. */
interface PageEnv {
  relativePath?: string;
  content?: string;
  sfcBlocks?: { scripts: { content: string }[]; styles: { content: string }[] };
}

interface MarkdownPage {
  title: string;
  description: string;
  markdown: string;
}

const attribute = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\r?\n/g, "&#10;");

function lineNumbers(ranges = ""): number[] {
  return ranges.split(",").flatMap((range) => {
    const [first, last = first] = range.split("-").map(Number);
    return first > 0 && last >= first ? Array.from({ length: last - first + 1 }, (_, index) => first + index) : [];
  });
}

/** A code block becomes a J3Code. It understands VitePress' ```ts:line-numbers {1,3-5} [file.ts]. */
const drawFence = (numbered: boolean): Rule => (tokens, index) => {
  const info = tokens[index].info.trim();
  const lang = /^[\w-]+/.exec(info)?.[0].replace(/-vue$/, "");
  const label = /\[(.+)\]/.exec(info)?.[1] ?? lang;
  const highlights = lineNumbers(/\{([\d,\s-]+)\}/.exec(info)?.[1]);
  const withNumbers = numbered ? !/:no-line-numbers\b/.test(info) : /:line-numbers\b/.test(info);
  return `<J3Code class="docs-code"${lang ? ` lang="${attribute(lang)}"` : ""}${label ? ` label="${attribute(label)}"` : ""}${
    withNumbers ? " line-numbers" : ""}${highlights.length ? ` :highlights="[${highlights}]"` : ""} text="${
    attribute(tokens[index].content.replace(/\n$/, ""))}" />\n`;
};

const NOTES = {
  note: ["note", "Note"],
  info: ["note", "Info"],
  important: ["note", "Important"],
  tip: ["tip", "Tip"],
  warning: ["warning", "Warning"],
  danger: ["danger", "Danger"],
  caution: ["danger", "Caution"],
} as const;
type NoteName = keyof typeof NOTES;

/** ::: tip and > [!TIP] become a J3Callout, and the files of a code group stand below each other. */
function drawNotes(md: MarkdownRenderer, labels: Partial<Record<`${NoteName}Label`, string>> = {}) {
  const { rules } = md.renderer;
  const open = (name: string, title: string) => {
    const known = (name in NOTES ? name : "note") as NoteName;
    const [kind, label] = NOTES[known];
    // A callout's title is plain text, so `code` and **bold** in it lose their marks.
    const text = title && md.parseInline(title, {})[0]?.children?.map(({ content }) => content).join("");
    return `<J3Callout class="docs-note" kind="${kind}" title="${attribute(text || labels[`${known}Label`] || label)}">\n`;
  };
  for (const name of Object.keys(NOTES)) {
    rules[`container_${name}_open`] = (tokens, index) => open(name, tokens[index].info.trim().slice(name.length).trim());
    rules[`container_${name}_close`] = () => "</J3Callout>\n";
  }
  rules.github_alert_open = (tokens, index) => {
    const { type, title } = tokens[index].meta as { type: string; title: string };
    return open(type, title.toLowerCase() === type ? "" : title);
  };
  rules.github_alert_close = () => "</J3Callout>\n";
  rules["container_code-group_open"] = () => "";
  rules["container_code-group_close"] = () => "";
}

/**
 * A page's Markdown for readers outside the site: with the code a <<< line loads in place of that line, and without the
 * page's scripts and styles and the marks VitePress leaves around an included file, which name a folder of this machine.
 */
function publicMarkdown(tokens: Parameters<Rule>[0], env: PageEnv): string {
  const lines = (env.content ?? "").split(/\r?\n/);
  for (const { type, map, meta, info, content } of tokens) {
    if (type !== "fence" || !map || !(meta as { src?: string } | null)?.src) continue;
    const indent = /^\s*/.exec(lines[map[0]])?.[0] ?? "";
    const marks = "`".repeat(Math.max(3, ...[...content.matchAll(/`{3,}/g)].map(([run]) => run.length + 1)));
    lines[map[0]] = [`${marks}${info.trim()}`, ...content.replace(/\n$/, "").split(/\r?\n/), marks].map((line) => indent + line).join("\n");
  }
  const text = lines.join("\n").replace(/^[ \t]*<!-- @include-(?:start: .*|end) -->[ \t]*\n?/gm, "");
  const code = [...(env.sfcBlocks?.scripts ?? []), ...(env.sfcBlocks?.styles ?? [])];
  return code.reduce((left, block) => left.replace(block.content.replace(/\r\n/g, "\n"), () => ""), text).trim();
}

/**
 * Wraps an app's VitePress config for the docs theme. Code blocks and notes in Markdown become kit components, and the
 * build writes each page's Markdown beside it (guide/start.md) and an llms.txt. The app's own settings and hooks are kept.
 * With `extends`, wrap the base config: VitePress keeps only one of two hooks with the same name.
 */
export function defineDocsConfig<ThemeConfig extends J3DocsThemeConfig = J3DocsThemeConfig>(
  config: UserConfig<ThemeConfig> = {},
): UserConfig<ThemeConfig> {
  const sources = new Map<string, { text: string; titled: boolean }>();
  const pages = new Map<string, MarkdownPage>();
  const { markdown = {}, vite = {} } = config;

  function readPages(md: MarkdownRenderer) {
    const render = md.renderer.render.bind(md.renderer);
    // VitePress' own plugins wrap this later, so they have read the title and the headings by now.
    md.renderer.render = (tokens, options, env: PageEnv) => {
      if (!env?.relativePath || env.content === undefined) return render(tokens, options, env);
      // The layout draws the title itself.
      const title = tokens.findIndex(({ type, tag }) => type === "heading_open" && tag === "h1");
      const html = render(title < 0 ? tokens : tokens.toSpliced(title, 3), options, env);
      // Rendering has loaded the code of <<< lines and collected the page's scripts by now.
      sources.set(env.relativePath, { text: publicMarkdown(tokens, env), titled: title >= 0 });
      return html;
    };
  }

  const external = vite.ssr?.noExternal;
  return {
    ...config,
    appearance: config.appearance ?? false,
    markdown: {
      ...markdown,
      // J3Code draws and colours the code, so VitePress' highlighter need not load.
      highlight: markdown.highlight ?? ((code) => code),
      preWrapper: false,
      anchor: markdown.anchor === false ? false : { permalink: undefined, ...(markdown.anchor === true ? {} : markdown.anchor) },
      headers: markdown.headers || { level: [2, 2] },
      async preConfig(md) {
        md.renderer.rules.fence = drawFence(Boolean(markdown.lineNumbers));
        readPages(md);
        await markdown.preConfig?.(md);
      },
      async config(md) {
        drawNotes(md, typeof markdown.container === "object" ? markdown.container : {});
        await markdown.config?.(md);
      },
    },
    vite: {
      ...vite,
      // The kit's modules import stylesheets and VitePress' client, which only Vite can load.
      ssr: { ...vite.ssr, noExternal: external === true ? true : ["@j3w1/ui", ...(external ? [external].flat() : [])] },
      optimizeDeps: { ...vite.optimizeDeps, exclude: ["@j3w1/ui", ...(vite.optimizeDeps?.exclude ?? [])] },
    },
    async transformPageData(data, context) {
      const extra = await config.transformPageData?.(data, context);
      const page = { ...data, ...extra } as PageData;
      const source = sources.get(data.relativePath);
      if (!source) return extra;
      const { site, cleanUrls } = context.siteConfig;
      const title = pageTitle(page, site.themeConfig as J3DocsThemeConfig, { base: site.base, title: site.title, cleanUrls });
      const text = source.titled ? source.text : `# ${title}\n\n${source.text}`;
      pages.set(data.relativePath, { title, description: page.description, markdown: text });
      return { ...extra, markdown: text };
    },
    async buildEnd(site) {
      const { base, title, description, themeConfig } = site.site;
      const address = { base, cleanUrls: site.cleanUrls };
      const order = sidebarPages((themeConfig as J3DocsThemeConfig).sidebarGroups);
      const link = (file: string) => (config.sitemap?.hostname ? new URL(base + file, config.sitemap.hostname).href : base + file);
      const groups = new Map<string, string[]>();
      const listed = [...pages].map(([file, page]) => {
        const at = order.findIndex(({ href }) => plainAddress(href) === plainAddress(pageAddress(file, address)));
        return { file, page, at: at < 0 ? order.length : at, group: order[at]?.groups[0] ?? "Pages" };
      }).sort((a, b) => a.at - b.at || a.file.localeCompare(b.file, "en"));
      for (const { file, page, group } of listed) {
        const target = path.join(site.outDir, file);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, `${page.markdown}\n`);
        const line = `- [${page.title}](${link(fileAddress(file))})${page.description ? `: ${page.description}` : ""}`;
        groups.set(group, [...(groups.get(group) ?? []), line]);
      }
      // An app's own public/llms.txt wins.
      const index = path.join(site.outDir, "llms.txt");
      if (!existsSync(index)) {
        const sections = [...groups].map(([group, lines]) => `## ${group}\n\n${lines.join("\n")}`);
        await writeFile(index, `${[`# ${title}`, ...(description ? [`> ${description}`] : []), ...sections].join("\n\n")}\n`);
      }
      await config.buildEnd?.(site);
    },
  };
}
