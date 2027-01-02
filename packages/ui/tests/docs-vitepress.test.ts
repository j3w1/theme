import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick, ref, shallowRef } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { J3DocsPage, J3DocsThemeConfig } from "../src/docs/vitepress-types";

const site = ref({ title: "Acme", base: "/docs/" });
const theme = shallowRef<J3DocsThemeConfig>({});
const page = shallowRef<Record<string, unknown>>({ relativePath: "start.md", isNotFound: false });
const router = { go: vi.fn(), onBeforeRouteChange: undefined as undefined | ((to: string) => unknown), onAfterRouteChange: undefined as undefined | ((to: string) => unknown) };
vi.mock("vitepress", () => ({
  Content: { render: () => h("div", [h("p", { id: "markdown" }, "From Markdown")]) },
  useData: () => ({ site, theme, page }),
  useRoute: () => ({ path: window.location.pathname }),
  useRouter: () => router,
  withBase: (path: string) => `/docs${path}`,
}));
const { default: DocsTheme, Layout } = await import("../src/docs/vitepress");

const start: J3DocsPage = {
  id: "start", title: "Start", lead: "First steps.", tab: "Docs", markdown: "# Start",
  breadcrumbs: [{ label: "Guide" }, { label: "Start" }],
  outline: [{ id: "install", label: "Install" }],
  next: { label: "Usage", href: "/docs/usage/" }, updated: "Dec 24", sourceHref: "https://github.com/acme/ui/blob/v1/start.md",
};
let wrapper: ReturnType<typeof draw> | undefined;
const draw = (props: Record<string, unknown> = {}, slots = {}) => mount(Layout, { props, slots, attachTo: document.body });

beforeEach(() => {
  page.value = { relativePath: "start.md", isNotFound: false };
  theme.value = {
    brand: { name: "Acme / docs", icon: "j3w1" },
    tabs: [{ id: "docs", label: "Docs", path: "/" }, { id: "api", label: "API", path: "/api/" }],
    sidebarGroups: [{ id: "guide", label: "Guide", items: [{ id: "start", label: "Start", href: "/docs/start/" }] }],
    versions: [{ id: "1.2.0", label: "1.2.0 · current", href: "/docs/" }],
    repository: "https://github.com/acme/ui",
  };
});
afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  window.location.hash = "";
});

it("the docs theme draws the app's own name, tabs, versions and links around a page", async () => {
  wrapper = draw({ page: start, mainClass: "guide" }, { default: ({ page: shown }: { page: J3DocsPage }) => h("p", { id: "body" }, shown.id) });
  await flushPromises();
  expect(wrapper.get(".docs-brand").text()).toBe("Acme / docs");
  expect(wrapper.findAll(".docs-tabs > a").map((tab) => [tab.text(), tab.attributes("href"), tab.attributes("aria-current")]))
    .toEqual([["Docs", "/docs/", "page"], ["API", "/docs/api/", undefined]]);
  expect(wrapper.get("h1").text()).toBe("Start");
  expect(wrapper.get(".docs-lead").text()).toBe("First steps.");
  expect(wrapper.get("main").classes()).toEqual(["docs-main", "guide"]);
  expect(wrapper.get("#body").text()).toBe("start");
  expect(wrapper.get(".docs-side-foot").text()).toBe("1.2.0");
  expect(wrapper.get(".docs-footer-meta").text()).toContain("Last updated Dec 24");
  expect(wrapper.get(".docs-github-link").attributes("href")).toBe("https://github.com/acme/ui");
  expect(wrapper.findAll(".docs-rail-link").map((link) => link.attributes("href")))
    .toEqual(["https://github.com/acme/ui/issues/new", "https://github.com/acme/ui/blob/v1/start.md"]);
});

it("the docs theme leaves out what the app does not set", async () => {
  theme.value = {};
  wrapper = draw({ page: { id: "start", title: "Start" } });
  await flushPromises();
  expect(wrapper.get(".docs-brand").text()).toBe("Acme");
  for (const part of [".docs-brand-mark", ".docs-tabs", ".docs-version", ".docs-github-link", ".docs-side-foot", ".docs-lead", ".docs-rail-link", ".docs-contents-menu", ".docs-search", ".docs-nav-toggle", ".j3-page-actions"]) {
    expect(wrapper.find(part).exists(), part).toBe(false);
  }
});

it("the docs theme has a 404 page of its own that an app can replace", async () => {
  page.value = { relativePath: "404.md", isNotFound: true };
  wrapper = draw();
  await flushPromises();
  expect(wrapper.get("h1").text()).toBe("Page not found");
  expect(wrapper.get(".docs-not-found a").attributes("href")).toBe("/docs/");
  expect(wrapper.find(".docs-nav-toggle").exists()).toBe(false);
  wrapper.unmount();
  wrapper = draw({}, { "not-found": () => h("h1", { id: "not-found-title" }, "Gone") });
  expect(wrapper.get(".docs-not-found").text()).toBe("Gone");
});

it("the docs theme asks for the wide view on mount, after a navigation and on updateWide", async () => {
  const wide = () => window.location.hash === "#all";
  wrapper = draw({ page: start, wide }, { default: (scope: { wide: boolean }) => h("p", { id: "body" }, String(scope.wide)) });
  await flushPromises();
  expect(wrapper.get("#body").text()).toBe("false");
  window.location.hash = "#all";
  (wrapper.vm as unknown as { updateWide(): void }).updateWide();
  await nextTick();
  expect(wrapper.get("#body").text()).toBe("true");
  expect(wrapper.find(".docs-shell--wide").exists()).toBe(true);
  window.location.hash = "";
  router.onAfterRouteChange?.(window.location.href);
  await nextTick();
  expect(wrapper.get("#body").text()).toBe("false");
  wrapper.unmount();
  window.location.hash = "#all";
  wrapper = draw({ page: start, wide }, { default: (scope: { wide: boolean }) => h("p", { id: "body" }, String(scope.wide)) });
  await nextTick();
  expect(wrapper.get("#body").text()).toBe("true");
});

it("the docs theme keeps the app's own route hook and gives it back", async () => {
  const own = vi.fn();
  router.onAfterRouteChange = own;
  router.onBeforeRouteChange = () => false;
  wrapper = draw({ page: start });
  await flushPromises();
  expect(router.onAfterRouteChange).not.toBe(own);
  router.onAfterRouteChange?.("/docs/start/");
  expect(own).toHaveBeenCalledWith("/docs/start/");
  expect(router.onBeforeRouteChange?.("/docs/start/"), "the app can still stop a navigation").toBe(false);
  wrapper.unmount();
  wrapper = undefined;
  expect(router.onAfterRouteChange).toBe(own);
  router.onAfterRouteChange = undefined;
  router.onBeforeRouteChange = undefined;
});

it("the docs theme draws a plain Markdown page from its own data and the themeConfig", async () => {
  theme.value = {
    ...theme.value,
    editLink: { pattern: "https://github.com/acme/ui/edit/main/docs/:path" },
    sidebarGroups: [{ id: "guide", label: "Guide", items: [
      { id: "home", label: "Home", href: "/docs/" },
      { caption: "Basics" },
      { id: "basics", label: "Basics", open: true, items: [{ id: "begin", label: "Start", href: "/docs/start.html" }, { id: "use", label: "Usage", href: "/docs/usage/" }] },
    ] }],
  };
  page.value = {
    relativePath: "start.md", filePath: "start.md", isNotFound: false, title: "Start here", description: "First steps.", markdown: "# Start here",
    headers: [{ level: 2, slug: "install", title: "Install", link: "#install", children: [] }], lastUpdated: Date.UTC(2026, 11, 24, 23, 30),
  };
  wrapper = draw();
  await flushPromises();
  expect(wrapper.get("h1").text()).toBe("Start here");
  expect(wrapper.get(".docs-lead").text()).toBe("First steps.");
  expect(wrapper.get("#markdown").text()).toBe("From Markdown");
  expect(wrapper.get('.docs-tabs [aria-current="page"]').text()).toBe("Docs");
  expect(wrapper.get(".docs-side-nav [aria-current]").text()).toBe("Start");
  expect(wrapper.get(".docs-page-head").text()).toMatch(/Guide.*Basics.*Start here/s);
  expect(wrapper.findAll(".docs-footer a").map((link) => link.attributes("href"))).toEqual(["/docs/", "/docs/usage/"]);
  expect(wrapper.get(".j3-page-actions-edit").attributes("href")).toBe("https://github.com/acme/ui/edit/main/docs/start.md");
  expect(wrapper.get(".docs-footer-meta").text()).toContain("Last updated Dec 24");
});

it("the docs theme says when the version switch opens and draws the list it gets then", async () => {
  const later = [{ id: "1.3.0", label: "1.3.0 · current", href: "/docs/" }, { id: "1.2.0", label: "1.2.0", href: "/docs/v/1.2.0/" }];
  wrapper = draw({ page: start });
  await flushPromises();
  const options = () => wrapper?.getComponent({ name: "J3VersionSwitch" }).props("options");
  expect(options()).toEqual(theme.value.versions);
  expect(wrapper.emitted("openVersions")).toBeUndefined();
  await wrapper.get(".docs-version button").trigger("click");
  expect(wrapper.emitted("openVersions")).toHaveLength(1);
  await wrapper.setProps({ versions: later });
  expect(options()).toEqual(later);
  expect(wrapper.get(".docs-side-foot").text()).toBe("1.2.0");
});

it("the docs theme installs the kit", () => {
  const use = vi.fn();
  const component = vi.fn();
  void DocsTheme.enhanceApp?.({ app: { use, component } } as never);
  expect(use).toHaveBeenCalledTimes(1);
  expect(component).toHaveBeenCalledWith("J3Callout", expect.anything());
});

it("renders optional agentLinks in static nav without altering footer pager links", async () => {
  const withAgentLinks: J3DocsPage = {
    ...start,
    agentLinks: [
      { label: "Component brief", href: "https://github.com/acme/ui/blob/v1.2.0/exports/ui/briefs/j3button.md" },
      { label: "Agent guide", href: "https://github.com/acme/ui/blob/v1.2.0/agents/consume.md" },
    ],
  };
  wrapper = draw({ page: withAgentLinks });
  await flushPromises();
  expect(wrapper.findAll(".docs-agent-links a").map((link) => link.attributes("href"))).toEqual([
    "https://github.com/acme/ui/blob/v1.2.0/exports/ui/briefs/j3button.md",
    "https://github.com/acme/ui/blob/v1.2.0/agents/consume.md",
  ]);
  expect(wrapper.findAll(".docs-footer a").map((link) => link.attributes("href"))).toEqual(["/docs/usage/"]);
});

it("keeps .docs-agent-links touch targets at least 24 px tall with 8 px row gap", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../src/docs/vitepress.css", import.meta.url), "utf8");
  expect(css).toMatch(/\.docs-agent-links\s*\{[^}]*gap:\s*var\(--v5-size-space-8\)/);
  expect(css).toMatch(/\.docs-agent-links a\s*\{[^}]*min-height:\s*24px/);
});
