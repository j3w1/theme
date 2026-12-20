// @vitest-environment node
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h } from "vue";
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

  // Without a router on SSR, items with to and no href render as buttons and warn in dev.
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const withoutRouter = createSSRApp(() => h(J3SidebarNav, {
    label: "Workspace",
    items: [{ label: "Overview", to: "/overview" }, { label: "Explicit", to: "/ignored", href: "/explicit" }],
    scrollKey: "ssr/flat",
  })).use(UI);
  const fallbackHtml = await renderToString(withoutRouter);
  expect(fallbackHtml).toContain("<button");
  expect(fallbackHtml).toContain('href="/explicit"');
  expect(fallbackHtml).not.toContain('href="/overview"');
  expect(warn.mock.calls.some((args) => /router/i.test(String(args[0])))).toBe(true);
  warn.mockRestore();

  // Direct routeLink call in SSR without window.
  expect(routeLink(undefined, "/safe")).toEqual({ href: "/safe" });
});
