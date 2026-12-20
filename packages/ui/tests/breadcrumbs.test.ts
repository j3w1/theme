import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Breadcrumbs, J3Provider, type J3BreadcrumbItem } from "../src/index";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const trail: J3BreadcrumbItem[] = [{ label: "Home", href: "#home" }, { label: "Projects" }, { label: "Theme", href: "#theme" }];
const linkedTrail: J3BreadcrumbItem[] = [
  { label: "Theme", href: "#components" },
  { label: "Forms", href: "#forms" },
  { label: "J3TimePicker" },
];

/** A matchMedia that answers (pointer: coarse) with the given value and records its listeners. */
function pointer(coarse: boolean) {
  const listeners = new Set<() => void>();
  const query = { matches: coarse, media: "(pointer: coarse)", addEventListener: (_: string, fn: () => void) => listeners.add(fn), removeEventListener: (_: string, fn: () => void) => listeners.delete(fn) };
  vi.stubGlobal("matchMedia", (media: string) => media === "(pointer: coarse)" ? query : { matches: false, media, addEventListener() {}, removeEventListener() {} });
  return { listeners, set(value: boolean) { query.matches = value; for (const fn of listeners) fn(); } };
}

/** The levels of a trail, as text with the element that holds each one (marking visually-hidden items). */
const levels = (wrapper: ReturnType<typeof mount>) => wrapper.findAll("li").map(li => {
  const node = li.element.firstElementChild!;
  const sr = li.element.classList.contains("j3-breadcrumbs-sr-only") ? "[sr]" : "";
  return `${node.tagName.toLowerCase()}${node.getAttribute("aria-current") ? "[current]" : ""}${sr}:${node.textContent || node.getAttribute("aria-label")}`;
});

describe("J3Breadcrumbs", () => {
  it("is a navigation landmark named Breadcrumb holding an ordered list with one item per level", () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: trail } });
    const nav = wrapper.get("nav");
    expect(wrapper.element).toBe(nav.element);
    expect(nav.attributes()).toEqual({ class: "j3-breadcrumbs", "aria-label": "Breadcrumb", "data-j3-selectable": "false" });
    expect(nav.element.children).toHaveLength(1);
    const list = nav.get("ol");
    expect(list.classes()).toEqual(["j3-breadcrumbs-list"]);
    expect([...list.element.children].map(child => child.tagName)).toEqual(["LI", "LI", "LI"]);
    expect(levels(wrapper)).toEqual(["a:Home", "span:Projects", "span[current]:Theme"]);
  });

  it("takes the page's own landmark name when a second trail needs one", () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: trail }, attrs: { "aria-label": "Example breadcrumb" } });
    expect(wrapper.element.tagName).toBe("NAV");
    expect(wrapper.attributes("aria-label")).toBe("Example breadcrumb");
  });

  it("marks the last level as the current page, never a link, even with an href", () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: trail } });
    const current = wrapper.findAll("li").at(-1)!.get("span:not(.j3-breadcrumbs-separator)");
    expect(current.attributes()).toEqual({ class: "j3-breadcrumbs-current", "aria-current": "page" });
    expect(wrapper.findAll("[aria-current]")).toHaveLength(1);
    expect(wrapper.findAll("a").map(a => a.text())).toEqual(["Home"]);
    expect(wrapper.get("a").attributes()).toEqual({ class: "j3-breadcrumbs-link", href: "#home" });
  });

  it("hides the separators from assistive technology: one chevron after every level but the last", () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: trail } });
    const items = wrapper.findAll("li");
    expect(items.at(-1)!.find(".j3-breadcrumbs-separator").exists()).toBe(false);
    for (const item of items.slice(0, -1)) {
      expect(item.element.children).toHaveLength(2);
      const separator = item.element.lastElementChild!;
      expect(separator.classList.contains("j3-breadcrumbs-separator")).toBe(true);
      expect(separator.getAttribute("aria-hidden")).toBe("true");
      expect(separator.getAttribute("data-j3-cmp")).toBe("J3Icon");
      expect(separator.textContent).toBe("");
      expect(separator.querySelector("path")!.getAttribute("d")).toBe("M9 6l6 6-6 6");
      expect((separator as HTMLElement).style.width).toBe("10px");
    }
    expect(wrapper.findAll(".j3-breadcrumbs-separator")).toHaveLength(2);
    // Nothing a screen reader reads separates the levels.
    expect(wrapper.text()).toBe("HomeProjectsTheme");
  });

  it("renders a refused destination as plain text and opens an external one in a new tab", () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: [
      { label: "Bad", href: "javascript:alert(1)" }, { label: "Docs", href: "https://example.com/docs" }, { label: "Here" },
    ] } });
    expect(levels(wrapper)).toEqual(["span:Bad", "a:Docs", "span[current]:Here"]);
    expect(wrapper.get("a").attributes()).toEqual({
      class: "j3-breadcrumbs-link j3-breadcrumbs-link--external", href: "https://example.com/docs", target: "_blank", rel: "noopener noreferrer",
    });
  });

  it("takes strings and v1.38's title and name as labels", () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: ["Root", { title: "Titled", href: "#t" }, { name: "Named" }] as J3BreadcrumbItem[] } });
    expect(levels(wrapper)).toEqual(["span:Root", "a:Titled", "span[current]:Named"]);
  });

  it("fires select with the item when a level is pressed", async () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: trail } });
    await wrapper.get("a").trigger("click");
    await wrapper.findAll("li")[1]!.get(".j3-breadcrumbs-text").trigger("click");
    await wrapper.get("[aria-current]").trigger("click");
    expect(wrapper.emitted("select")).toEqual([[trail[0]], [trail[1]], [trail[2]]]);
  });

  it("never renders a held collapse button; always renders the full trail while collapsing is held for J3Menu (C2-12)", () => {
    const withHidden = [
      { label: "Theme", href: "#components" },
      { label: "Earlier levels", hidden: [{ label: "Components", href: "#c" }, { label: "Inputs", href: "#i" }] },
      { label: "Forms", href: "#forms" },
      { label: "J3TimePicker" },
    ] as unknown as J3BreadcrumbItem[];
    const wrapper = mount(J3Breadcrumbs, { props: { items: withHidden } });
    expect(wrapper.find(".j3-breadcrumbs-more").exists()).toBe(false);
    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.get("ol").classes()).toEqual(["j3-breadcrumbs-list"]);
    expect(levels(wrapper)).toEqual(["a:Theme", "span:Earlier levels", "a:Forms", "span[current]:J3TimePicker"]);
  });

  it("keeps the current page in the landmark with aria-current=page on a coarse pointer, visually hidden", async () => {
    pointer(true);
    const wrapper = mount(J3Breadcrumbs, { props: { items: trail } });
    await nextTick();
    const current = wrapper.find('[aria-current="page"]');
    expect(current.exists()).toBe(true);
    expect(current.text()).toBe("Theme");
    expect(current.element.closest("li")?.classList.contains("j3-breadcrumbs-sr-only")).toBe(true);
    expect(wrapper.findAll("li")).toHaveLength(2);
    expect(wrapper.get("button.j3-breadcrumbs-parent").text()).toBe("Projects");
  });

  it("renders the coarse-pointer parent and hidden current page through the item slot so accessible names are kept", async () => {
    pointer(true);
    const keyed = [
      { href: "#home", id: "home" },
      { href: "#docs", id: "docs" },
      { id: "here" },
    ] as unknown as J3BreadcrumbItem[];
    const wrapper = mount(J3Breadcrumbs, {
      props: { items: keyed },
      slots: { item: ({ item }: { item: J3BreadcrumbItem }) => h("span", (item as { id: string }).id.toUpperCase()) },
    });
    await nextTick();
    const parentLink = wrapper.get(".j3-breadcrumbs-parent-item a");
    expect(parentLink.text()).toBe("DOCS");
    expect(parentLink.attributes("href")).toBe("#docs");
    const current = wrapper.get('[aria-current="page"]');
    expect(current.text()).toBe("HERE");

    // Also when the parent has no href and renders as a button.
    const plainParent = mount(J3Breadcrumbs, {
      props: { items: [{ id: "home" }, { id: "section" }, { id: "here" }] as unknown as J3BreadcrumbItem[] },
      slots: { item: ({ item }: { item: J3BreadcrumbItem }) => h("span", (item as { id: string }).id.toUpperCase()) },
    });
    await nextTick();
    expect(plainParent.get("button.j3-breadcrumbs-parent").text()).toBe("SECTION");
    expect(plainParent.get('[aria-current="page"]').text()).toBe("HERE");
  });

  it("renders every item through the item slot", () => {
    const wrapper = mount(J3Breadcrumbs, {
      props: { items: linkedTrail },
      slots: { item: ({ item }: { item: J3BreadcrumbItem }) => h("em", typeof item === "string" ? item : item.label ?? "") },
    });
    expect(wrapper.find("button").exists()).toBe(false);
    expect(wrapper.get("ol").classes()).toEqual(["j3-breadcrumbs-list"]);
    expect(wrapper.findAll("li").map(li => li.element.firstElementChild!.outerHTML)).toEqual([
      '<a class="j3-breadcrumbs-link" href="#components"><em>Theme</em></a>',
      '<a class="j3-breadcrumbs-link" href="#forms"><em>Forms</em></a>',
      '<span class="j3-breadcrumbs-current" aria-current="page"><em>J3TimePicker</em></span>',
    ]);
  });

  it("takes selection from selectable or the provider", () => {
    const own = mount(J3Breadcrumbs, { props: { items: linkedTrail, selectable: true } });
    expect(own.get("nav").attributes("data-j3-selectable")).toBe("true");
    const provided = mount(J3Provider, { props: { selectable: "all" }, slots: { default: () => h(J3Breadcrumbs, { items: linkedTrail }) } });
    expect(provided.get("nav").attributes("data-j3-selectable")).toBe("all");
  });

  it("shows only the parent level visually on a coarse pointer while keeping the current page, and the full trail again on a fine one", async () => {
    const media = pointer(true);
    const wrapper = mount(J3Breadcrumbs, { props: { items: trail } });
    await nextTick();
    expect(levels(wrapper)).toEqual(["button:Projects", "span[current][sr]:Theme"]);
    const parent = wrapper.get("button");
    expect(parent.attributes()).toEqual({ type: "button", class: "j3-breadcrumbs-parent" });
    expect(wrapper.find(".j3-breadcrumbs-separator").exists()).toBe(false);
    await parent.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[trail[1]]]);
    media.set(false);
    await nextTick();
    expect(levels(wrapper)).toEqual(["a:Home", "span:Projects", "span[current]:Theme"]);
    wrapper.unmount();
    expect(media.listeners.size).toBe(0);
  });

  it("on a coarse pointer, shows a linked parent as its link and keeps a single-level trail as the current page", async () => {
    pointer(true);
    const linked = mount(J3Breadcrumbs, { props: { items: linkedTrail } });
    await nextTick();
    expect(levels(linked)).toEqual(["a:Forms", "span[current][sr]:J3TimePicker"]);
    expect(linked.get("ol").classes()).toEqual(["j3-breadcrumbs-list"]);
    await linked.get("a").trigger("click");
    expect(linked.emitted("select")).toEqual([[linkedTrail[1]]]);
    // A single level is the trail itself.
    const single = mount(J3Breadcrumbs, { props: { items: [{ label: "Home" }] } });
    await nextTick();
    expect(levels(single)).toEqual(["span[current]:Home"]);
  });

  it("renders the whole trail on the server without a window or document, and hydrates without a mismatch on any pointer", async () => {
    const tree = () => h(J3Breadcrumbs, { items: linkedTrail });
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let html: string;
    try {
      html = await renderToString(createSSRApp(tree).use(UI));
    } finally {
      vi.unstubAllGlobals();
    }
    expect(html).toMatch(/^<nav class="j3-breadcrumbs" aria-label="Breadcrumb" data-j3-selectable="false"><ol class="j3-breadcrumbs-list"><li class="j3-breadcrumbs-item"><a class="j3-breadcrumbs-link" href="#components">Theme<\/a><span class="j3-icon j3-breadcrumbs-separator" [^>]*aria-hidden="true"[^>]*>.*?<\/span><\/li><li class="j3-breadcrumbs-item"><a class="j3-breadcrumbs-link" href="#forms">Forms<\/a><span class="j3-icon j3-breadcrumbs-separator" [^>]*aria-hidden="true"[^>]*>.*?<\/span><\/li><li class="j3-breadcrumbs-item"><span class="j3-breadcrumbs-current" aria-current="page">J3TimePicker<\/span><\/li><\/ol><\/nav>$/);
    // No comment nodes in server-rendered markup.
    expect(html.match(/<!--.*?-->/g)).toBeNull();
    for (const coarse of [false, true]) {
      pointer(coarse);
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      const host = document.body.appendChild(document.createElement("div"));
      host.innerHTML = html;
      const nav = host.firstElementChild;
      createSSRApp(tree).use(UI).mount(host);
      expect(host.firstElementChild).toBe(nav);
      expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydration|mismatch/i.test(text)), `coarse ${coarse}`).toEqual([]);
      await nextTick();
      // Once mounted, a coarse pointer renders the parent item and the visually-hidden current page.
      expect(host.querySelectorAll("li")).toHaveLength(coarse ? 2 : 3);
      expect(host.querySelector('[aria-current="page"]')?.textContent).toBe("J3TimePicker");
      vi.restoreAllMocks();
      host.remove();
    }
  });
});
