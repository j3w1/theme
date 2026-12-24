/* Shared TypeScript models for D2-09 docs chrome and page templates. */

export interface DocsLink {
  id: string;
  label: string;
  href: string;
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

export interface DocsVersionOption {
  id: string;
  label: string;
  href: string;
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
  versions: DocsVersionOption[];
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
    onPhones: string;
    anatomy: {
      parts: { tag: "b" | "code" | null; text: string }[][];
      note: string | null;
    };
  };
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
    tokens: string[];
  };
  related: {
    components: DocsLink[];
    guides: DocsLink[];
  };
  change: string | null;
  sections: readonly DocsSectionRef[];
}

export interface DocPageSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets: string[];
  links: DocsLink[];
}

export interface DocPageModel {
  kind: string;
  id: string;
  title: string;
  description: string;
  sections: DocPageSection[];
  related: DocsLink[];
}
