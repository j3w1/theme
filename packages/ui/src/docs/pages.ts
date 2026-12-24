// What the docs theme works out for a plain Markdown page. The layout and the config helper both use it, so it runs in
// Node and in the browser and imports no component.
import type { PageData } from "vitepress";
import type { J3SidebarNavEntry, J3SidebarNavValue } from "../metadata/sidebar-nav";
import { isGroup, itemLabel, itemValue } from "../metadata/sidebar-nav";
import type { J3DocsPage, J3DocsThemeConfig } from "./vitepress-types";

export interface SiteAddress {
  base: string;
  title: string;
  cleanUrls?: boolean;
}

/** A link that leaves the site or stays on its page; neither is a page of its own. */
const elsewhere = /^(?:[a-z][a-z\d+.-]*:|\/\/)|#/i;

/** A page of the sidebar, in reading order, with the labels of the groups around it. */
export interface SidebarPage {
  id: J3SidebarNavValue;
  label: string;
  href: string;
  groups: string[];
}

export function sidebarPages(entries: readonly J3SidebarNavEntry[] = [], groups: string[] = []): SidebarPage[] {
  return entries.flatMap((entry) => {
    if (isGroup(entry)) return sidebarPages(entry.items, [...groups, entry.label]);
    if (typeof entry === "string" || !("label" in entry) || !entry.href || entry.disabled || elsewhere.test(entry.href)) return [];
    return [{ id: itemValue(entry), label: itemLabel(entry), href: entry.href, groups }];
  });
}

/** An address without its query, #section and .html, so that two spellings of one page compare equal. */
export function plainAddress(href: string): string {
  const path = href.replace(/[?#].*$/, "").replace(/(^|\/)index(?:\.html)?$/, "$1").replace(/\.html$/, "");
  try {
    return decodeURI(path);
  } catch {
    return path; // Not a valid escape, so it is compared as written.
  }
}

/** A file name as it stands in an address: a # or ? in it is part of the name. */
export const fileAddress = (relativePath: string) => encodeURI(relativePath).replace(/[?#]/g, encodeURIComponent);

export function pageAddress(relativePath: string, { base, cleanUrls }: Pick<SiteAddress, "base" | "cleanUrls">): string {
  return base + fileAddress(relativePath).replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, cleanUrls ? "" : ".html");
}

const inside = (address: string, folder: string) => address === folder || address.startsWith(folder.endsWith("/") ? folder : `${folder}/`);

/** The page of the sidebar at this address, and its place in the reading order. */
function findPage(relativePath: string, theme: J3DocsThemeConfig, site: SiteAddress) {
  const address = plainAddress(pageAddress(relativePath, site));
  const pages = sidebarPages(theme.sidebarGroups);
  const at = pages.findIndex(({ href }) => plainAddress(href) === address);
  return { address, pages, at, here: at < 0 ? undefined : pages[at] };
}

/** VitePress has no title for a page without a heading or a title in its frontmatter. */
export const pageTitle = (page: PageData, theme: J3DocsThemeConfig, site: SiteAddress) =>
  page.title || findPage(page.relativePath, theme, site).here?.label || site.title;

export function describePage(page: PageData & { markdown?: string }, theme: J3DocsThemeConfig, site: SiteAddress): J3DocsPage {
  const { address, pages, at, here } = findPage(page.relativePath, theme, site);
  const title = pageTitle(page, theme, site);
  // The home tab holds every page, so the tab with the longest address wins.
  const tab = (theme.tabs ?? [])
    .map(({ label, path }) => ({ label, address: plainAddress(site.base + path.replace(/^\//, "")) }))
    .filter((entry) => inside(address, entry.address))
    .sort((a, b) => b.address.length - a.address.length)[0];
  const neighbour = (index: number) => (here && pages[index] ? { label: pages[index].label, href: pages[index].href } : undefined);
  return {
    id: here?.id ?? page.relativePath,
    title,
    lead: page.description || undefined,
    tab: tab?.label,
    breadcrumbs: here ? [...here.groups, title].map((label) => ({ label })) : undefined,
    outline: page.headers.filter(({ level }) => level === 2).map(({ slug, title }) => ({ id: slug, label: title })),
    previous: neighbour(at - 1),
    next: neighbour(at + 1),
    markdown: page.markdown,
    editHref: page.filePath ? theme.editLink?.pattern.replaceAll(":path", page.filePath) : undefined,
    // The server and the reader's browser may be in different time zones, and both must write the same day.
    updated: page.lastUpdated ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(page.lastUpdated) : undefined,
  };
}
