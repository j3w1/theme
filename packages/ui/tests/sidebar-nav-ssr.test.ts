// @vitest-environment node
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, useId } from "vue";
import { expect, it, vi } from "vitest";
import UI, { J3SidebarNav, type J3SidebarNavGroup } from "../src/index";
import { routeLink } from "../src/primitives/route-link";

const groups: J3SidebarNavGroup[] = [
  {
    id: "workspace", label: "Workspace", items: [
      { label: "Overview", value: "overview", to: "/overview" },
      { label: "Named", value: "named", to: { name: "releases" } },
      { label: "Explicit", value: "explicit", to: "/ignored", href: "/explicit" },
    ],
  },
  { id: "settings", label: "Settings", items: [{ label: "Profile", value: "profile" }] },
];

it("renders a keyed J3SidebarNav and items with to on the server without window access", async () => {
  expect(typeof window).toBe("undefined");
  const resolve = (to: string | Record<string, unknown>) => ({
    href: typeof to === "string" ? `/ssr${to}` : `/ssr/${String(to.name)}`,
  });
  const withRouter = createSSRApp(() => h(J3SidebarNav, {
    label: "Workspace",
    groups,
    modelValue: "overview",
    scrollKey: "ssr/sidebar",
  })).use(UI);
  withRouter.config.globalProperties.$router = { resolve, push: () => undefined };
  const html = await renderToString(withRouter);
  expect(html).toContain('href="/ssr/overview"');
  expect(html).toContain('href="/ssr/releases"');
  expect(html).toContain('href="/explicit"');
  expect(html).toContain('aria-current="page"');

  // Without a router on SSR, a safe string to renders a native anchor without warning; an object to or unsafe URL
  // renders a button (object warns in dev); explicit href still wins.
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const withoutRouter = createSSRApp(() => h(J3SidebarNav, {
    label: "Workspace",
    items: [
      { label: "Overview", to: "/overview" },
      { label: "External", to: "https://example.com/docs" },
      { label: "Unsafe", to: "javascript:alert(1)" },
      { label: "Named", to: { name: "releases" } },
      { label: "Explicit", to: "/ignored", href: "/explicit" },
    ],
    scrollKey: "ssr/flat",
  })).use(UI);
  const fallbackHtml = await renderToString(withoutRouter);
  expect(fallbackHtml).toContain('href="/overview"');
  expect(fallbackHtml).toContain('href="https://example.com/docs"');
  expect(fallbackHtml).toContain('target="_blank"');
  expect(fallbackHtml).toContain('rel="noopener noreferrer"');
  expect(fallbackHtml).toContain('href="/explicit"');
  expect(fallbackHtml).toContain("<button");
  expect(fallbackHtml).not.toContain("javascript:");
  expect(warn.mock.calls.some((args) => /router/i.test(String(args[0])))).toBe(true);
  warn.mockRestore();

  // Direct routeLink call in SSR without window: safe string to and explicit href both resolve to anchors.
  expect(routeLink(undefined, "/safe")).toEqual({ href: "/safe" });
  expect(routeLink("/overview")).toEqual({ href: "/overview" });
  expect(routeLink("javascript:alert(1)")).toBeNull();
});

it("J3SidebarNav's group ids differ from the ids Vue makes inside an async part of the page", async () => {
  const Part = defineComponent(() => {
    const id = useId();
    return () => h("p", { id });
  });
  const AsyncPart = defineComponent({ async setup() { return () => [h(Part), h(Part), h(Part)]; } });
  const html = await renderToString(createSSRApp(() => h("div", [h(J3SidebarNav, { label: "Workspace", groups }), h(AsyncPart)])).use(UI));
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
  expect(ids).toContain("v-0-1"); // Vue's own form, which the sidebar's first group had too
  expect(new Set(ids).size).toBe(ids.length);
});
