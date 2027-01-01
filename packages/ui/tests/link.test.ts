import { mount } from "@vue/test-utils";
import { readUiStyles } from "./helpers/styles";
import { renderToString } from "@vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import UI, { J3Link, J3Provider, type J3RouteLocation } from "../src/index";
import { isExternal, safeUrl } from "../src/primitives/url";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const css = readUiStyles();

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

  it("takes a vue-router to through route-link: resolves it, routes plain left clicks, leaves modified clicks native, and lets href win", async () => {
    const push = vi.fn();
    const resolve = vi.fn((to: string | Record<string, unknown>) => ({
      href: typeof to === "string" ? `/app${to}` : `/named/${String(to.name)}`,
    }));
    const global = { config: { globalProperties: { $router: { resolve, push } } } };
    const routed = mount(J3Link, { props: { to: "/projects", label: "Projects" }, global, attachTo: document.body });
    const link = routed.get("a");
    expect(link.attributes("href")).toBe("/app/projects");
    expect(link.attributes("target")).toBeUndefined();
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { shiftKey: true }, { button: 1 }]) {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
      link.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(push).not.toHaveBeenCalled();
    const plain = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.element.dispatchEvent(plain);
    await nextTick();
    expect(plain.defaultPrevented).toBe(true);
    expect(push).toHaveBeenCalledWith("/projects");
    // The click is emitted first, so a handler that prevents it keeps the router out.
    expect(routed.emitted("click")).toHaveLength(6);
    routed.unmount();

    push.mockClear();
    const named = mount(J3Link, { props: { to: { name: "theme" }, label: "Theme" }, global });
    expect(named.get("a").attributes("href")).toBe("/named/theme");
    const guarded = mount(J3Link, { props: { to: "/held", label: "Held", onClick: (event: MouseEvent) => event.preventDefault() }, global });
    guarded.get("a").element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    expect(push).not.toHaveBeenCalled();

    // An explicit href wins over to; a forced new tab is the browser's, not the router's.
    resolve.mockClear();
    const both = mount(J3Link, { props: { to: "/ignored", href: "/explicit", label: "Both" }, global });
    expect(both.get("a").attributes("href")).toBe("/explicit");
    expect(resolve).not.toHaveBeenCalled();
    const forced = mount(J3Link, { props: { to: "/report", external: true, label: "Report" }, global });
    const forcedClick = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    forced.get("a").element.dispatchEvent(forcedClick);
    expect(forcedClick.defaultPrevented).toBe(false);
    expect(forced.get("a").attributes("target")).toBe("_blank");
    expect(push).not.toHaveBeenCalled();
  });

  it("without a router takes a safe string to as a plain link and renders an object to or a refused one as plain text", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(mount(J3Link, { props: { to: "/docs", label: "Docs" } }).get("a").attributes("href")).toBe("/docs");
    const outside = mount(J3Link, { props: { to: "https://x.org", label: "Out" } }).get("a");
    expect(outside.attributes()).toMatchObject({ href: "https://x.org", target: "_blank", rel: "noopener noreferrer" });
    for (const to of [{ name: "theme" }, "javascript:alert(1)"]) {
      const wrapper = mount(J3Link, { props: { to, label: "Plain" } });
      expect(wrapper.find("a").exists()).toBe(false);
      expect(wrapper.get("span.j3-link.j3-link--plain").text()).toBe("Plain");
    }
    expect(warn.mock.calls.some(args => String(args[0]).includes("requires a router"))).toBe(true);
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
    const dest: J3RouteLocation = "/docs";
    const tree = () => h("p", [
      h(J3Link, { href: "#tokens", label: "Tokens" }),
      h(J3Link, { to: dest, label: "Docs" }),
      h(J3Link, { href: "https://github.com/j3w1/theme", label: "Theme" }),
      h(J3Link, { href: "#tokens", label: "Archived", disabled: true }),
      h(J3Link, { href: "javascript:void 0", label: "Plain" }),
    ]);
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    const html = await renderToString(createSSRApp(tree).use(UI));
    vi.unstubAllGlobals();
    expect(html).not.toContain("<!--");
    expect(html.match(/<a /g)).toHaveLength(4);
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
    expect(css.match(/\n  \.j3-link \{[^}]*font-size: ([^;]+);/)?.[1]).toBe("calc(0.923077rem * 0.8125)");
    expect(css.match(/\n  \.j3-link \{[^}]*line-height: ([\d.]+)rem/)?.[1]).toBe("1.125");
    for (const body of rules) for (const value of body.match(/(?:^|\s)(?:color|background-color|outline):[^;]+;/g) ?? []) {
      expect(value).toMatch(/var\(--color-v5-|inherit|transparent|currentColor/);
    }
  });
});

describe("J3Link A29 hairline, forced-colors and reduced-motion", () => {
  it("uses CSS-only --hair from foundations (A29) without a runtime --_j3-pixel setter", () => {
    expect(css).toContain("linear-gradient(var(--_j3-link-ink) 0 var(--hair), transparent var(--hair))");
    expect(css).not.toContain("--_j3-pixel");
    expect(css).not.toContain("--_j3-link-hair");
    const root = document.documentElement;
    root.style.removeProperty("--_j3-pixel");
    mount(J3Link, { props: { href: "/x", label: "One" } });
    expect(root.style.getPropertyValue("--_j3-pixel")).toBe("");
  });

  it("renders an inline SVG arrow masked only when forced-colors is none and restores underline in forced-colors active", () => {
    const wrapper = mount(J3Link, { props: { href: "https://github.com/j3w1/theme", label: "Theme" } });
    const arrow = wrapper.get(".j3-link-out");
    expect(arrow.element.tagName.toLowerCase()).toBe("svg");
    expect(arrow.attributes("aria-hidden")).toBe("true");
    expect(css).toMatch(/@media \(forced-colors: none\)\s*\{\s*\.j3-link > \.j3-link-out\s*\{[^}]*mask:/s);
    const activeBlock = css.slice(css.indexOf("@media (forced-colors: active) {\n    .j3-link {"));
    expect(activeBlock).toMatch(/\.j3-link:not\(\.j3-link--plain\) > \.j3-link-label > \.j3-link-ink\s*\{[^}]*text-decoration:\s*underline/s);
  });

  it("disables J3Link transitions under prefers-reduced-motion even outside J3Provider", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.j3-link\s*\{\s*transition:\s*none;/s);
    expect(css).toMatch(/:where\(\.j3-provider\[data-j3-motion="reduce"\]\) \.j3-link\s*\{\s*transition:\s*none;/s);
  });
});

describe("J3Link native navigation", () => {
  it.each([
    { attrs: { target: "_blank" }, newTab: true },
    { attrs: { target: "_BLANK", rel: "author noopener" }, newTab: true },
    { attrs: { target: "report" }, newTab: false },
    { attrs: { rel: "external" }, newTab: false },
  ])("lets the browser handle $attrs", ({ attrs, newTab }) => {
    const push = vi.fn();
    const wrapper = mount(J3Link, {
      props: { to: "/report", label: "Report" }, attrs,
      global: { config: { globalProperties: { $router: { resolve: () => ({ href: "/app/report" }), push } } } },
    });
    const anchor = wrapper.get("a");
    for (const ctrlKey of [false, true]) {
      const click = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey });
      anchor.element.dispatchEvent(click);
      expect(click.defaultPrevented).toBe(false);
    }
    expect(push).not.toHaveBeenCalled();
    expect(anchor.attributes()).toMatchObject(attrs);
    expect(wrapper.find(".j3-link-sr").exists()).toBe(newTab);
    if (newTab && !attrs.rel) expect(anchor.attributes("rel")).toBe("noopener noreferrer");
    wrapper.unmount();
  });
});

describe("J3Link effective anchor attributes", () => {
  it.each([undefined, null, "_self", "_blank", "_BLANK", "named"])(
    "keeps routed and absolute target %s consistent with the rendered announcement", target => {
      const push = vi.fn();
      const global = { config: { globalProperties: { $router: { resolve: () => ({ href: "#report" }), push } } } };
      for (const props of [{ to: "/report", external: true }, { href: "https://example.org/report" }]) {
        const wrapper = mount(J3Link, { props: { ...props, label: "Report" }, attrs: { target, rel: undefined, title: "May" }, global });
        const anchor = wrapper.get("a");
        const effective = target ?? "_blank";
        expect(anchor.attributes("target")).toBe(effective);
        const blank = effective.toLowerCase() === "_blank";
        expect(wrapper.find(".j3-link-sr").exists()).toBe(blank);
        expect(anchor.attributes("rel")).toBe(blank ? "noopener noreferrer" : undefined);
        expect(anchor.attributes("title")).toBe("May");
        if (props.to) {
          for (const shiftKey of [true, false]) {
            let intercepted = false;
            anchor.element.addEventListener("click", e => {
              intercepted = e.defaultPrevented;
              e.preventDefault();
            }, { once: true });
            anchor.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey }));
            expect(intercepted).toBe(!shiftKey && target === "_self");
          }
        }
        wrapper.unmount();
      }
      expect(push).toHaveBeenCalledTimes(target === "_self" ? 1 : 0);
    },
  );

  it.each(["aria-label", "aria-labelledby"])("preserves %s and adds a new-tab description", attr => {
    const wrapper = mount(J3Link, {
      props: { to: "/report", label: "Report" },
      attrs: { target: "_blank", [attr]: "May", "aria-describedby": "detail", rel: "author noopener" },
    });
    const anchor = wrapper.get("a");
    expect(anchor.attributes(attr)).toBe("May");
    expect(anchor.attributes("rel")).toBe("author noopener");
    const id = wrapper.get(".j3-link-sr").attributes("id");
    expect(id).toBeTruthy();
    expect(anchor.attributes("aria-describedby")).toBe("detail " + id);
    wrapper.unmount();
  });
});

describe("J3Link forwarding boundaries", () => {
  it.each(["", "may.pdf"])("downloads natively with download %j whatever the target (#543)", download => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const target of ["_self", "_blank"]) {
      const push = vi.fn();
      const wrapper = mount(J3Link, {
        props: { to: "/report", label: "Report" }, attrs: { download, target },
        global: { config: { globalProperties: { $router: { resolve: () => ({ href: "#report" }), push } } } },
      });
      const anchor = wrapper.get("a");
      expect(anchor.attributes("download")).toBe(download);
      expect(anchor.attributes("target")).toBeUndefined();
      expect(wrapper.find(".j3-link-sr").exists()).toBe(false);
      anchor.element.addEventListener("click", e => e.preventDefault(), { once: true });
      anchor.element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
      expect(push).not.toHaveBeenCalled();
      wrapper.unmount();
    }
    expect(warning).not.toHaveBeenCalled();
  });

  it.each(["title", "aria-description"])("keeps the %s when describing a new tab", key => {
    const link = mount(J3Link, {
      props: { href: "#report", label: "Report", external: true },
      attrs: { "aria-label": "May report", [key]: "PDF, 5 MB" },
    });
    expect(link.get(".j3-link-sr").text()).toBe("PDF, 5 MB (opens in a new tab)");
    link.unmount();
  });

  it.each(["tabindex", "tabIndex"])("drops %s while disabled and restores it when enabled", async key => {
    const wrapper = mount(J3Link, { props: { href: "#report", disabled: true }, attrs: { [key]: 0 } });
    expect(wrapper.get("a").attributes("tabindex")).toBeUndefined();
    await wrapper.setProps({ disabled: false });
    expect(wrapper.get("a").attributes("tabindex")).toBe("0");
    wrapper.unmount();
  });
});

// Vue's .attr and .prop binding modifiers reach a component as ^name and .name keys and lose the prefix only in the
// DOM, so these mount compiled templates and read the result from the DOM (review a6).
describe("J3Link binding modifiers", () => {
  const compiled = (attrs: string, global = {}) => mount(
    { components: { J3Link }, template: `<J3Link label="Report" ${attrs} />` },
    { attachTo: document.body, global },
  );

  it.each([`:download.attr="'report.pdf'"`, `:download.prop="'report.pdf'"`])("downloads with %s", binding => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrapper = compiled(`href="/report.pdf" ${binding}`);
    expect(wrapper.get("a").element.getAttribute("download")).toBe("report.pdf");
    expect(warn).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it.each([`:tabindex.attr="0"`, `:tabIndex.prop="0"`])("leaves %s out of a disabled link and keeps it on an enabled one", binding => {
    const off = compiled(`href="/report" disabled ${binding}`);
    expect(off.get("a").element.hasAttribute("tabindex")).toBe(false);
    off.unmount();
    const on = compiled(`href="/report" ${binding}`);
    expect(on.get("a").attributes("tabindex")).toBe("0");
    on.unmount();
  });

  it.each([`:aria-description.attr="'CSV'"`, `:ariaDescription.prop="'CSV'"`, `:title.attr="'CSV'"`, `:title.prop="'CSV'"`])("keeps the description from %s with the new-tab note", binding => {
    const wrapper = compiled(`href="/report" external aria-label="May report" ${binding}`);
    const id = wrapper.get("a").attributes("aria-describedby");
    expect(document.getElementById(id ?? "")?.textContent).toBe("CSV (opens in a new tab)");
    wrapper.unmount();
  });

  it.each([`:target.attr="'_blank'"`, `:target.prop="'_blank'"`])("treats %s as the link's one target: note, rel and native navigation", async binding => {
    const push = vi.fn();
    const $router = { resolve: (to: string) => ({ href: to }), push };
    const wrapper = compiled(`to="/report" ${binding}`, { config: { globalProperties: { $router } } });
    const link = wrapper.get("a");
    expect(link.attributes("target")).toBe("_blank");
    expect(link.attributes("rel")).toBe("noopener noreferrer");
    expect(link.text()).toContain("(opens in a new tab)");
    link.element.addEventListener("click", event => event.preventDefault());
    await link.trigger("click");
    expect(push).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it.each([`:href.attr="next"`, `:href.prop="next"`])("never lets an updated %s past the destination rule or the disabled state", async binding => {
    for (const [disabled, expected] of [[false, "/report"], [true, null]] as const) {
      const wrapper = mount({
        components: { J3Link }, data: () => ({ next: "/first", disabled }),
        template: `<J3Link label="Report" href="/report" :disabled="disabled" ${binding} />`,
      });
      await wrapper.setData({ next: "javascript:alert(1)" });
      expect(wrapper.get("a").element.getAttribute("href")).toBe(expected);
      wrapper.unmount();
    }
  });
});

describe("J3Link navigation variant", () => {
  it("adds j3-link--navigation while keeping default variant unchanged and preserving aria-current, routing, external, labels and disabled", async () => {
    const def = mount(J3Link, { props: { href: "#tokens", label: "Tokens" } });
    expect(def.get("a").classes()).toEqual(["j3-link"]);

    const push = vi.fn();
    const resolve = vi.fn((to: string) => ({ href: `/app${to}` }));
    const global = { config: { globalProperties: { $router: { resolve, push } } } };

    const nav = mount(J3Link, {
      props: { variant: "navigation", to: "/tokens", label: "Tokens" },
      attrs: { "aria-current": "page" },
      global,
    });
    const anchor = nav.get("a");
    expect(anchor.classes()).toEqual(["j3-link", "j3-link--navigation"]);
    expect(anchor.attributes("href")).toBe("/app/tokens");
    expect(anchor.attributes("aria-current")).toBe("page");

    // Modified clicks stay native; plain left click routes.
    const modified = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
    anchor.element.dispatchEvent(modified);
    expect(modified.defaultPrevented).toBe(false);
    expect(push).not.toHaveBeenCalled();

    const plain = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    anchor.element.dispatchEvent(plain);
    await nextTick();
    expect(plain.defaultPrevented).toBe(true);
    expect(push).toHaveBeenCalledWith("/tokens");

    // External arrow, accessible label, and disabled behave as today.
    const ext = mount(J3Link, {
      props: { variant: "navigation", href: "https://github.com/j3w1/theme", label: "GitHub" },
      attrs: { "aria-label": "Theme repository" },
    });
    expect(ext.get("a").classes()).toContain("j3-link--navigation");
    expect(ext.get("a").classes()).toContain("j3-link--external");
    expect(ext.find(".j3-link-out").exists()).toBe(true);
    expect(ext.get("a").attributes("aria-label")).toBe("Theme repository");

    const disabled = mount(J3Link, {
      props: { variant: "navigation", href: "#archive", label: "Archive", disabled: true },
    });
    expect(disabled.get("a").classes()).toEqual(["j3-link", "j3-link--navigation", "j3-link--disabled"]);
    expect(disabled.get("a").attributes("href")).toBeUndefined();
    expect(disabled.get("a").attributes()).toMatchObject({ role: "link", "aria-disabled": "true" });
    await disabled.get("a").trigger("click");
    expect(disabled.emitted("click")).toBeUndefined();
  });

  it("renders navigation variant on the server without comments and hydrates cleanly", async () => {
    const tree = () => h("nav", { "aria-label": "Primary" }, [
      h(J3Link, { variant: "navigation", href: "#overview", label: "Overview", "aria-current": "page" }),
      h(J3Link, { variant: "navigation", href: "#tokens", label: "Tokens" }),
      h(J3Link, { variant: "navigation", href: "#archive", label: "Archive", disabled: true }),
    ]);
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    const html = await renderToString(createSSRApp(tree).use(UI));
    vi.unstubAllGlobals();
    expect(html).not.toContain("<!--");
    expect(html).toContain("j3-link--navigation");
    expect(html).toContain('aria-current="page"');
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const app = createSSRApp(tree).use(UI);
    app.mount(host);
    expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
    app.unmount();
    host.remove();
  });

  it("styles navigation links in v5 text without underline and v5 heading when current, hovered or pressed", () => {
    expect(css).toMatch(/\.j3-link--navigation\s*\{[^}]*color:\s*var\(--color-v5-text\);/s);
    expect(css).toMatch(/\.j3-link--navigation > \.j3-link-label > \.j3-link-ink\s*\{[^}]*background-image:\s*none;/s);
    expect(css).toMatch(/\.j3-link--navigation\[aria-current="page"\]\s*\{[^}]*color:\s*var\(--color-v5-heading\);/s);
    expect(css).toMatch(/\.j3-link--navigation\[href\]:hover\s*\{[^}]*color:\s*var\(--color-v5-heading\);/s);
    expect(css).toMatch(/\.j3-link--navigation\[href\]:active\s*\{[^}]*color:\s*var\(--color-v5-heading\);/s);
  });
});
