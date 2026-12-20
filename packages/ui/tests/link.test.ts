import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h } from "vue";
import UI, { J3Link, J3Provider } from "../src/index";
import { isExternal, safeUrl } from "../src/primitives/url";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const css = readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/index.css"), "utf8");

describe("J3Link", () => {
  it("renders a link whose label sits in the ink span, from the default slot or label", async () => {
    const wrapper = mount(J3Link, { props: { href: "#tokens", label: "Tokens reference" } });
    const link = wrapper.get("a");
    expect(link.classes()).toEqual(["j3-link"]);
    expect(link.attributes("href")).toBe("#tokens");
    expect(link.attributes("target")).toBeUndefined();
    expect(link.get(".j3-link-label > .j3-link-ink").text()).toBe("Tokens reference");
    expect(link.find(".j3-link-out").exists()).toBe(false);
    await link.trigger("click");
    expect(wrapper.emitted("click")).toHaveLength(1);
    const slotted = mount(J3Link, { props: { href: "/x", label: "Unused" }, slots: { default: "Slotted" } });
    expect(slotted.get(".j3-link-ink").text()).toBe("Slotted");
  });

  it("opens absolute http and https in a new tab with the ↗ mark and a hidden note, as v1.38 decides external", () => {
    const wrapper = mount(J3Link, { props: { href: "https://github.com/j3w1/theme/releases", label: "GitHub releases" } });
    const link = wrapper.get("a");
    expect(link.classes()).toContain("j3-link--external");
    expect(link.attributes()).toMatchObject({ target: "_blank", rel: "noopener noreferrer" });
    expect(link.get(".j3-link-out").attributes("aria-hidden")).toBe("true");
    expect(link.get(".j3-link-sr").text()).toBe("(opens in a new tab)");
    expect(link.text()).toBe("GitHub releases (opens in a new tab)");
    const forced = mount(J3Link, { props: { href: "/notes", label: "Notes", external: true } }).get("a");
    expect(forced.attributes("target")).toBe("_blank");
    expect(forced.find(".j3-link-out").exists()).toBe(true);
  });

  it("keeps a disabled link in place without a destination, so it takes no focus and emits no click", async () => {
    const wrapper = mount(J3Link, { props: { href: "#tokens", label: "Archived link", disabled: true }, attachTo: document.body });
    const link = wrapper.get("a");
    expect(link.classes()).toContain("j3-link--disabled");
    expect(link.attributes("href")).toBeUndefined();
    expect(link.attributes()).toMatchObject({ role: "link", "aria-disabled": "true" });
    // No href and no tabindex: not a tab stop (the browser spec walks Tab past it).
    expect(link.attributes("tabindex")).toBeUndefined();
    await link.trigger("click");
    expect(wrapper.emitted("click")).toBeUndefined();
    wrapper.unmount();
  });

  it("renders a refused destination as plain text", () => {
    for (const href of ["javascript:alert(1)", " javascript:alert(1)", "data:text/html,x", "//evil.example", "\\\\host", "ftp://x", "mailto:", undefined]) {
      const wrapper = mount(J3Link, { props: { href, label: "Plain" } });
      expect(wrapper.find("a").exists(), String(href)).toBe(false);
      expect(wrapper.get("span.j3-link.j3-link--plain").text()).toBe("Plain");
    }
  });

  it("allows the destinations v1.38's link rule allows", () => {
    for (const href of ["https://x.org/a", "HTTP://x.org", "mailto:a@b.c", "#anchor", "?q=1", "/root", "./dot", "../up", "bare/path.md"]) {
      expect(safeUrl(href), href).toBe(href);
    }
    expect(safeUrl("  /trimmed  ")).toBe("/trimmed");
    expect(safeUrl("https:///nohost")).toBeNull();
    expect(safeUrl("/a\u0007b")).toBeNull();
    expect(isExternal("https://x.org")).toBe(true);
    expect(isExternal("/x")).toBe(false);
  });

  it("follows the provider's selection and defaults to on for content", () => {
    expect(mount(J3Link, { props: { href: "/x", label: "Alone" } }).attributes("data-j3-selectable")).toBe("true");
    const wrapper = mount(() => h(J3Provider, { selectable: false }, () => [
      h(J3Link, { href: "/x", label: "One" }),
      h(J3Link, { href: "/x", label: "Two", selectable: "all" }),
    ]));
    expect(wrapper.findAll(".j3-link").map(link => link.attributes("data-j3-selectable"))).toEqual(["false", "all"]);
  });

  it("renders on the server with no comments and hydrates without mismatch warnings", async () => {
    const tree = () => h("p", [
      h(J3Link, { href: "#tokens", label: "Tokens" }),
      h(J3Link, { href: "https://github.com/j3w1/theme", label: "Theme" }),
      h(J3Link, { href: "#tokens", label: "Archived", disabled: true }),
      h(J3Link, { href: "javascript:void 0", label: "Plain" }),
    ]);
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    const html = await renderToString(createSSRApp(tree).use(UI));
    vi.unstubAllGlobals();
    expect(html).not.toContain("<!--");
    expect(html.match(/<a /g)).toHaveLength(3);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const app = createSSRApp(tree).use(UI);
    app.mount(host);
    expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
    app.unmount();
    host.remove();
  });

  it("writes every J3Link text size and line height in rem (D-056, A16) and colours from v5 roles", () => {
    const rules = [...css.matchAll(/\n  [^{\n]*\.j3-link[\w-]*[^{]*\{([^}]*)\}/g)].map(match => match[1]);
    expect(rules.length).toBeGreaterThan(0);
    const text = rules.flatMap(body => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
    expect(text.length).toBeGreaterThan(0);
    for (const declaration of text) expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
    // v1.38's 12 px text on an 18 px line (0.923077rem / 1.384615rem at its 13 px root).
    expect(css.match(/\n  \.j3-link \{[^}]*font-size: ([\d.]+)rem/)?.[1]).toBe("0.75");
    expect(css.match(/\n  \.j3-link \{[^}]*line-height: ([\d.]+)rem/)?.[1]).toBe("1.125");
    for (const body of rules) for (const value of body.match(/(?:^|\s)(?:color|background-color|outline):[^;]+;/g) ?? []) {
      expect(value).toMatch(/var\(--color-v5-|inherit|transparent|currentColor/);
    }
  });
});

describe("J3Link screen pixel", () => {
  it("sets --_j3-pixel on the root to one device pixel when a link mounts, and follows a new pixel ratio", async () => {
    vi.resetModules();
    const listeners: Array<() => void> = [];
    const queries: string[] = [];
    vi.stubGlobal("devicePixelRatio", 1.25);
    vi.stubGlobal("matchMedia", (query: string) => {
      queries.push(query);
      return { matches: true, media: query, addEventListener: (_: string, fn: () => void) => listeners.push(fn), removeEventListener: () => undefined };
    });
    const { J3Link: Fresh } = await import("../src/index");
    const root = document.documentElement;
    root.style.removeProperty("--_j3-pixel");
    mount(Fresh, { props: { href: "/x", label: "One" } });
    mount(Fresh, { props: { href: "/x", label: "Two" } });
    expect(root.style.getPropertyValue("--_j3-pixel")).toBe("0.8");
    expect(queries.filter(query => query.startsWith("(resolution"))).toEqual(["(resolution: 1.25dppx)"]);
    vi.stubGlobal("devicePixelRatio", 1.5);
    listeners.at(-1)?.();
    expect(root.style.getPropertyValue("--_j3-pixel")).toBe(String(1 / 1.5));
    expect(queries.at(-1)).toBe("(resolution: 1.5dppx)");
    root.style.removeProperty("--_j3-pixel");
  });
});
