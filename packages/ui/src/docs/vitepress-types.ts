import type { J3BreadcrumbItem } from "../metadata/breadcrumbs";
import type { J3CommandPaletteItem } from "../metadata/command-palette";
import type { J3DocsOutlineItem, J3PagerLink } from "../metadata/docs-kit";
import type { J3SidebarNavGroup, J3SidebarNavValue } from "../metadata/sidebar-nav";
import type { J3VersionOptionObject } from "../metadata/version-switch";

/** What an app sets once for its whole site, in VitePress' themeConfig. */
export interface J3DocsThemeConfig {
  /** The name in the top bar, by default the site title, and the icon before it. */
  brand?: { name?: string; icon?: string };
  /** Section tabs in the top bar. The paths are without the site's base. */
  tabs?: readonly { id: string; label: string; path: string }[];
  /** The sidebar and its drawer. Links are full addresses, with the site's base. */
  sidebarGroups?: readonly J3SidebarNavGroup[];
  /** Pages the search finds; an item with an href opens it. */
  searchItems?: readonly (J3CommandPaletteItem & { href?: string })[];
  /** The version switch, with the version on screen first. */
  versions?: readonly J3VersionOptionObject[];
  /** The address of a Markdown page's source for "Edit on GitHub", with :path in place of the file. */
  editLink?: { pattern: string };
  /** The GitHub address of the repository, for the GitHub link and "Report an issue". */
  repository?: string;
}

/** What the layout draws around one page. */
export interface J3DocsPage {
  /** The value or id of the page's sidebar link. */
  id: J3SidebarNavValue;
  title: string;
  /** The sentence under the title. */
  lead?: string;
  /** The label of the page's section tab. */
  tab?: string;
  breadcrumbs?: J3BreadcrumbItem[];
  /** The sections for "On this page" and the Contents menu. */
  outline?: J3DocsOutlineItem[];
  previous?: J3PagerLink | null;
  next?: J3PagerLink | null;
  /** The page as Markdown, for "Copy page" and "View as Markdown"; without it the page has no actions. */
  markdown?: string;
  editHref?: string;
  sourceHref?: string;
  /** Plain, version-pinned links to machine-readable exports for this page and the agents entry file. */
  agentLinks?: readonly { label: string; href: string }[];
  /** Passed to J3PageActions' playground. */
  playground?: string;
  /** The date of the last change, written short ("Dec 24"). */
  updated?: string | null;
}
