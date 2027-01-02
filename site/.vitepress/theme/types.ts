/* Shared TypeScript models for D2-09 docs chrome and page templates. */

export interface DocsLink {
  id: string;
  label: string;
  href: string;
}

/** A related component with the facts its card shows. */
export interface RelatedComponentLink extends DocsLink {
  group: string;
  purpose: string;
  props: string[];
  importSnippet: string;
}

export interface DocsIconLink extends DocsLink {
  icon?: string;
}

export interface DocsSectionRef {
  id: string;
  title: string;
}

export interface DocsOutlineItem {
  id: string;
  label: string;
  text: string;
  href: string;
}

export interface DocsBreadcrumbItem {
  label: string;
  href?: string;
}

export interface DocsPager {
  previous: DocsLink | null;
  next: DocsLink | null;
}

export interface DocsPageActionsModel {
  markdownHref: string;
  editHref: string;
  sourceHref: string;
  playgroundHref?: string;
}

export interface DocsChromeModel {
  routeId: string;
  kind: string;
  title: string;
  description: string;
  activeTab: string;
  breadcrumbs: DocsBreadcrumbItem[];
  outline: DocsOutlineItem[];
  pager: DocsPager;
  actions: DocsPageActionsModel;
  agentLinks: DocsLink[];
  updated: string | null;
}

export interface DocsCodeTab {
  label: string;
  lang: string;
  text: string;
}

export interface ComponentPageModel {
  kind: "component";
  id: string;
  name: string;
  title: string;
  purpose: string;
  metaDescription: string;
  importPath: string;
  importSnippet: string;
  example: {
    label: string;
    source: string;
    tabs?: DocsCodeTab[];
    playgroundHref: string;
  };
  usage: {
    summary: string;
    doAndDont: {
      do: string[];
      dont: string[];
    };
    note: { title: string; paragraphs: string[] } | null;
    onPhones: string;
    anatomy: {
      parts: ({ tag: "b" | "code" | null; text: string } | { tag: "a"; text: string; href: string })[][];
      note: string | null;
    };
  };
  exampleTitle: string | null;
  examplesTitle: string;
  states: string[];
  accessibility: {
    keys: [string, string][];
    notes: string[];
    fallback: string;
  };
  api: {
    name: string;
    rows: [string, string, string][];
    contract: { title: string; rows: [string, string, string][] } | null;
    tokens: string[];
  };
  related: {
    components: RelatedComponentLink[];
    guides: DocsLink[];
    gallery: string | null;
  };
  change: string | null;
  sections: readonly DocsSectionRef[];
}

export interface DocPageTable {
  label: string;
  columns: string[];
  rows: string[][];
}

export interface DocPageSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets: string[];
  tables: DocPageTable[];
  /** The code sample of the section, which the page's own component draws. */
  code?: { lang: string; label: string; text: string };
  links: DocsIconLink[];
}

export interface DocPageModel {
  kind: string;
  id: string;
  title: string;
  description: string;
  /** The sentence under the title. */
  lead: string;
  sections: DocPageSection[];
  related: DocsLink[];
}

export interface GalleryPageSection extends DocPageSection {
  component: string | null;
}

export interface GalleryPageModel extends DocPageModel {
  sections: GalleryPageSection[];
  groups: DocsIconLink[];
}
