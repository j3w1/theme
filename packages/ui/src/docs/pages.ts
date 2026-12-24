// What the docs theme works out for a plain Markdown page. The layout and the config helper both use it, so it runs in
// Node and in the browser and imports no component.
import type { PageData } from "vitepress";
import type { J3SidebarNavEntry } from "../metadata/sidebar-nav";
import { isGroup, itemLabel, itemValue } from "../metadata/sidebar-nav";
import type { J3DocsPage, J3DocsThemeConfig } from "./vitepress-types";

export interface SiteAddress {
  base: string;
  cleanUrls?: boolean;
}

/** A page of the sidebar, in reading order, with the labels of the groups around it. */
export interface SidebarPage {
  id: string;
  label: string;
  href: string;
  groups: string[];
}

export function sidebarPages(entries: readonly J3SidebarNavEntry[] = [], groups: string[] = []): SidebarPage[] {
  return entries.flatMap((entry) => {
    if (isGroup(entry)) return sidebarPages(entry.items, [...groups, entry.label]);
    if (typeof entry === "string" || !("label" in entry) || !entry.href) return [];
    return [{ id: String(itemValue(entry)), label: itemLabel(entry), href: entry.href, groups }];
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

export function pageAddress(relativePath: string, { base, cleanUrls }: SiteAddress): string {
  return base + relativePath.replace(/(^|\/)index\.md$/, "$1").replace(/\.md$/, cleanUrls ? "" : ".html");
}

const inside = (address: string, folder: string) => address === folder || address.startsWith(folder.endsWith("/") ? folder : `${folder}/`);

export function describePage(page: PageData & { markdown?: string }, theme: J3DocsThemeConfig, site: SiteAddress): J3DocsPage {
  const address = plainAddress(pageAddress(page.relativePath, site));
  const pages = sidebarPages(theme.sidebarGroups);
  const at = pages.findIndex(({ href }) => plainAddress(href) === address);
  const here = pages[at];
  // The home tab holds every page, so the tab with the longest address wins.
  const tab = (theme.tabs ?? [])
    .map(({ label, path }) => ({ label, address: plainAddress(site.base + path.replace(/^\//, "")) }))
    .filter((entry) => inside(address, entry.address))
    .sort((a, b) => b.address.length - a.address.length)[0];
  const neighbour = (index: number) => (here && pages[index] ? { label: pages[index].label, href: pages[index].href } : undefined);
  return {
    id: here?.id ?? page.relativePath,
    title: page.title,
    lead: page.description || undefined,
    tab: tab?.label,
    breadcrumbs: here ? [...here.groups, page.title].map((label) => ({ label })) : undefined,
    outline: page.headers.filter(({ level }) => level === 2).map(({ slug, title }) => ({ id: slug, label: title })),
    previous: neighbour(at - 1),
    next: neighbour(at + 1),
    markdown: page.markdown,
    editHref: page.filePath ? theme.editLink?.pattern.replaceAll(":path", page.filePath) : undefined,
    // The server and the reader's browser may be in different time zones, and both must write the same day.
    updated: page.lastUpdated ? new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(page.lastUpdated) : undefined,
  };
}
