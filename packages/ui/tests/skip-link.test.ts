import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, withModifiers } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Provider, J3SkipLink } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

/** A page with the skip link first and the given target after it. */
function page(target: string, props: Record<string, unknown> = {}) {
  document.body.innerHTML = `<div id="app"></div>${target}`;
  return mount(J3SkipLink, { props, attachTo: "#app" });
}

describe("J3SkipLink", () => {
  it("renders one link to #main named Skip to content by default, as chrome that is not selectable", () => {
    const wrapper = mount(J3SkipLink);
    const link = wrapper.get("a");
    expect(link.attributes()).toEqual({ class: "j3-skip-link", href: "#main", "data-j3-selectable": "false" });
    expect(link.text()).toBe("Skip to content");
    expect(wrapper.element).toBe(link.element);
  });

  it("takes its destination and text from href and label, and selection from selectable or the provider", () => {
    const own = mount(J3SkipLink, { props: { href: "#results", label: "Skip to results", selectable: true } });
    expect(own.get("a").attributes()).toMatchObject({ href: "#results", "data-j3-selectable": "true" });
    expect(own.text()).toBe("Skip to results");
    const provided = mount(J3Provider, { props: { selectable: "all" }, slots: { default: () => h(J3SkipLink) } });
    expect(provided.get(".j3-skip-link").attributes("data-j3-selectable")).toBe("all");
    // An empty href or label falls back to the defaults, as v1.38's p.href||'#main' does.
    const empty = mount(J3SkipLink, { props: { href: "", label: "" } });
    expect(empty.get("a").attributes("href")).toBe("#main");
    expect(empty.text()).toBe("Skip to content");
  });

  it("renders the text without a link when the link rule refuses the destination", () => {
    for (const href of ["javascript:alert(1)", " JavaScript:void(0)", "data:text/html,x", "//evil.test/x", "vbscript:x"]) {
      const wrapper = mount(J3SkipLink, { props: { href } });
      expect(wrapper.find("a").exists(), href).toBe(false);
      expect(wrapper.element.tagName).toBe("SPAN");
      expect(wrapper.classes()).toEqual(["j3-skip-link", "j3-skip-link--plain"]);
      expect(wrapper.text()).toBe("Skip to content");
    }
  });

  it("opens an external destination in a new tab without an opener", () => {
    const wrapper = mount(J3SkipLink, { props: { href: "https://example.com/main" } });
    expect(wrapper.get("a").attributes()).toMatchObject({
      href: "https://example.com/main", target: "_blank", rel: "noopener noreferrer", class: "j3-skip-link j3-skip-link--external",
    });
  });

  it("moves focus to a target that takes no focus, with tabindex -1 only until it loses focus", async () => {
    const wrapper = page('<main id="main"><h1>Workboard</h1></main><button id="after">After</button>');
    const main = document.getElementById("main")!;
    await wrapper.get("a").trigger("click");
    expect(document.activeElement).toBe(main);
    expect(main.getAttribute("tabindex")).toBe("-1");
    document.getElementById("after")!.focus();
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapper.unmount();
  });

  it("focuses a focusable target as it is, and leaves its own tabindex alone", async () => {
    const wrapper = page('<section id="results" tabindex="0">Results</section>', { href: "#results" });
    const results = document.getElementById("results")!;
    await wrapper.get("a").trigger("click");
    expect(document.activeElement).toBe(results);
    expect(results.getAttribute("tabindex")).toBe("0");
    results.blur();
    expect(results.getAttribute("tabindex")).toBe("0");
    const field = page('<input id="search" />', { href: "#search" });
    await field.get("a").trigger("click");
    expect(document.activeElement).toBe(document.getElementById("search"));
    expect(document.getElementById("search")!.hasAttribute("tabindex")).toBe(false);
  });

  it("finds a target whose id needs escaping in the fragment", async () => {
    const wrapper = page('<main id="main content">Main</main>', { href: "#main%20content" });
    await wrapper.get("a").trigger("click");
    expect(document.activeElement).toBe(document.getElementById("main content"));
  });

  it("honours a consumer's @click.prevent and leaves focus alone when navigation is cancelled", async () => {
    document.body.innerHTML = '<button id="before">Before</button><div id="app"></div><main id="main">Main</main>';
    const btn = document.getElementById("before") as HTMLButtonElement;
    const main = document.getElementById("main")!;
    const handler = vi.fn();
    const wrapper = mount(J3SkipLink, {
      attrs: { onClick: withModifiers(handler, ["prevent"]) },
      attachTo: "#app",
    });
    btn.focus();
    await wrapper.get("a").trigger("click");
    expect(handler).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(btn);
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapper.unmount();

    // Also when bound through a parent render function (the shape @click.prevent compiles to) and when not prevented.
    const parentPrevent = vi.fn();
    const wrapped = mount({ render: () => h(J3SkipLink, { onClick: withModifiers(parentPrevent, ["prevent"]) }) }, { attachTo: "#app" });
    btn.focus();
    await wrapped.get("a").trigger("click");
    expect(parentPrevent).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(btn);
    expect(main.hasAttribute("tabindex")).toBe(false);
    wrapped.unmount();

    const allowed = vi.fn();
    const unprevented = mount(J3SkipLink, { attrs: { onClick: allowed }, attachTo: "#app" });
    btn.focus();
    await unprevented.get("a").trigger("click");
    expect(allowed).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(main);
    unprevented.unmount();
  });

  it("keeps focus where it is on a modified click, a click with no target, and a link to another page", async () => {
    const before = document.body.appendChild(document.createElement("button"));
    const check = async (props: Record<string, unknown>, init: MouseEventInit = {}) => {
      const wrapper = page('<main id="main">Main</main>', props);
      document.body.appendChild(before);
      before.focus();
      wrapper.get("a").element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init }));
      expect(document.activeElement).toBe(before);
      expect(document.getElementById("main")!.hasAttribute("tabindex")).toBe(false);
      wrapper.unmount();
    };
    await check({}, { ctrlKey: true });
    await check({}, { metaKey: true });
    await check({}, { shiftKey: true });
    await check({ href: "#missing" });
    await check({ href: "/docs#main" });
  });

  it("renders on the server without a window or document, exactly the anchor, and hydrates without a mismatch", async () => {
    const tree = () => h(J3SkipLink, { href: "#main", label: "Skip to content" });
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let html: string;
    try {
      html = await renderToString(createSSRApp(tree).use(UI));
      expect(html).toBe('<a class="j3-skip-link" href="#main" data-j3-selectable="false">Skip to content</a>');
      expect(await renderToString(createSSRApp(() => h(J3SkipLink, { href: "javascript:x" })).use(UI)))
        .toBe('<span class="j3-skip-link j3-skip-link--plain" data-j3-selectable="false">Skip to content</span>');
    } finally {
      vi.unstubAllGlobals();
    }
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    document.body.insertAdjacentHTML("beforeend", '<main id="main">Main</main>');
    const anchor = host.firstElementChild;
    createSSRApp(tree).use(UI).mount(host);
    expect(host.firstElementChild).toBe(anchor);
    expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
    // Hydrated, the link moves focus.
    (anchor as HTMLAnchorElement).click();
    expect(document.activeElement).toBe(document.getElementById("main"));
  });
});
