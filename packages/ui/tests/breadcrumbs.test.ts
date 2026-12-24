import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import UI, { J3Breadcrumbs, J3Menu, J3Provider, type J3BreadcrumbItem } from "../src/index";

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
    expect(nav.attributes()).toEqual({ class: "j3-breadcrumbs", "aria-label": "Breadcrumb", "data-j3-cmp": "J3Breadcrumbs", "data-j3-selectable": "false" });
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
    expect(levels(wrapper)).toEqual(["span:Bad", "a:Docs (opens in a new tab)", "span[current]:Here"]);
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

  const deep: J3BreadcrumbItem[] = [
    { label: "Theme", href: "#components" },
    { hidden: [{ label: "Components", href: "#c" }, { label: "Group" }, "Inputs"] },
    { label: "Forms", href: "#forms" },
    { label: "J3TimePicker" },
  ];
  /** Opens the "…" menu and returns its rows. jsdom has no layout, and a popup whose trigger has no box closes. */
  const openMore = async (wrapper: ReturnType<typeof mount>) => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(300, 200, 80, 24));
    await wrapper.get(".j3-breadcrumbs-more button").trigger("click");
    await nextTick();
    return wrapper.findAll('[role="menuitem"]');
  };

  it("collapses the levels an item hides into one … button with a menu of them, in path order", async () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: deep }, attachTo: document.body });
    const items = wrapper.findAll("li");
    expect(items).toHaveLength(4);
    expect(wrapper.findAll(".j3-breadcrumbs-separator")).toHaveLength(3);
    const button = items[1]!.get("button");
    expect(button.attributes()).toMatchObject({ "aria-label": "Show 3 hidden levels", "aria-haspopup": "menu", "aria-expanded": "false" });
    expect(button.text()).toBe("");
    expect(button.findAll("circle")).toHaveLength(3);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);

    const rows = await openMore(wrapper);
    expect(button.attributes("aria-expanded")).toBe("true");
    expect(wrapper.get('[role="menu"]').attributes("aria-label")).toBe("Show 3 hidden levels");
    expect(rows.map(row => [row.element.tagName, row.text(), row.attributes("href")])).toEqual([
      ["A", "Components", "#c"], ["BUTTON", "Group", undefined], ["BUTTON", "Inputs", undefined],
    ]);
    // Opening is no selection; a chosen row reports the app's own level, once.
    expect(wrapper.emitted("select")).toBeUndefined();
    await rows[0]!.trigger("click");
    await (await openMore(wrapper))[2]!.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[{ label: "Components", href: "#c" }], ["Inputs"]]);
    expect(wrapper.find('[role="menu"]').exists()).toBe(false);
    wrapper.unmount();
  });

  it("names the … button by its item's label, or by one hidden level", () => {
    const name = (item: J3BreadcrumbItem) => mount(J3Breadcrumbs, { props: { items: ["Root", item, "Here"] } })
      .get(".j3-breadcrumbs-more button").attributes("aria-label");
    expect(name({ label: "Earlier levels", hidden: ["A", "B"] })).toBe("Earlier levels");
    expect(name({ hidden: ["A"] })).toBe("Show 1 hidden level");
  });

  it("collapses nothing by itself: a long trail that hides no level renders them all", () => {
    const items = Array.from({ length: 12 }, (_, index) => `Level ${index + 1}`);
    const wrapper = mount(J3Breadcrumbs, { props: { items } });
    expect(wrapper.findAll("li")).toHaveLength(12);
    expect(wrapper.find("button").exists()).toBe(false);
  });

  it("leaves out an empty hidden list and never collapses the current page", () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: ["Root", { hidden: [] }, { label: "Here", hidden: ["Below"] }] } });
    expect(levels(wrapper)).toEqual(["span:Root", "span[current]:Here"]);
    expect(wrapper.find("button").exists()).toBe(false);
    // The current page stays, also with an empty list, and the level before it keeps its link.
    const last = mount(J3Breadcrumbs, { props: { items: [{ label: "Projects", href: "#p" }, { label: "Here", hidden: [] }] } });
    expect(levels(last)).toEqual(["a:Projects", "span[current]:Here"]);
  });

  it("sends a plain press on a hidden route level through the router and leaves a modified one to the browser", async () => {
    const push = vi.fn();
    const $router = { resolve: (to: { name: string }) => ({ href: `/named/${to.name}` }), push };
    const docs = { label: "Docs", to: { name: "docs" } };
    const wrapper = mount(J3Breadcrumbs, {
      props: { items: ["Home", { hidden: [docs] }, "Here"] }, global: { config: { globalProperties: { $router } } }, attachTo: document.body,
    });
    const click = (row: Element, init: MouseEventInit = {}) => {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
      row.dispatchEvent(event);
      return event;
    };
    let row = (await openMore(wrapper))[0]!;
    expect(row.attributes("href")).toBe("/named/docs");
    expect(click(row.element, { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(push).not.toHaveBeenCalled();
    expect(wrapper.emitted("select")).toBeUndefined();
    await nextTick();
    row = (await openMore(wrapper))[0]!;
    expect(click(row.element).defaultPrevented).toBe(true);
    expect(push.mock.calls).toEqual([[{ name: "docs" }]]);
    expect(wrapper.emitted("select")).toEqual([[docs]]);
    wrapper.unmount();
  });

  it("keeps a chosen hidden level when the app renders the trail again before the click arrives", async () => {
    const wrapper = mount(J3Breadcrumbs, { props: { items: deep }, attachTo: document.body });
    const row = (await openMore(wrapper))[2]!;
    // The menu has reported the row; a new items array renders before the same choice's click reaches the root.
    wrapper.getComponent(J3Menu).vm.$emit("select", { label: "Inputs", value: 2 });
    await wrapper.setProps({ items: [...deep] });
    row.element.parentElement!.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(wrapper.emitted("select")).toEqual([["Inputs"]]);
    wrapper.unmount();
  });

  it("keeps two collapsed groups apart, and an item slot draws every item itself", async () => {
    const two: J3BreadcrumbItem[] = ["Root", { hidden: ["A", "B"] }, "Middle", { hidden: ["C"] }, "Here"];
    const wrapper = mount(J3Breadcrumbs, { props: { items: two }, attachTo: document.body });
    expect(wrapper.findAll(".j3-breadcrumbs-more button").map(button => button.attributes("aria-label"))).toEqual(["Show 2 hidden levels", "Show 1 hidden level"]);
    await (await openMore(wrapper))[1]!.trigger("click");
    expect(wrapper.emitted("select")).toEqual([["B"]]);
    wrapper.unmount();
    const drawn = mount(J3Breadcrumbs, { props: { items: two }, slots: { item: ({ item }: { item: J3BreadcrumbItem }) => typeof item === "string" ? item : "more" } });
    expect(drawn.find("button").exists()).toBe(false);
    expect(drawn.findAll("li").map(li => li.text())).toEqual(["Root", "more", "Middle", "more", "Here"]);
  });

  it("on a coarse pointer, shows the last hidden level when it is the parent", async () => {
    pointer(true);
    const wrapper = mount(J3Breadcrumbs, { props: { items: ["Root", { hidden: ["A", { label: "B", href: "#b" }] }, "Here"] } });
    await nextTick();
    expect(levels(wrapper)).toEqual(["a:B", "span[current][sr]:Here"]);
    await wrapper.get("a").trigger("click");
    expect(wrapper.emitted("select")).toEqual([[{ label: "B", href: "#b" }]]);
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
    expect(html).toMatch(/^<nav class="j3-breadcrumbs" aria-label="Breadcrumb" data-j3-cmp="J3Breadcrumbs" data-j3-selectable="false"><ol class="j3-breadcrumbs-list"><li class="j3-breadcrumbs-item"><a class="j3-breadcrumbs-link" href="#components">Theme<\/a><span class="j3-icon j3-breadcrumbs-separator" [^>]*aria-hidden="true"[^>]*>.*?<\/span><\/li><li class="j3-breadcrumbs-item"><a class="j3-breadcrumbs-link" href="#forms">Forms<\/a><span class="j3-icon j3-breadcrumbs-separator" [^>]*aria-hidden="true"[^>]*>.*?<\/span><\/li><li class="j3-breadcrumbs-item"><span class="j3-breadcrumbs-current" aria-current="page">J3TimePicker<\/span><\/li><\/ol><\/nav>$/);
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

  it("supports vue-router to items with $router, leaves modified clicks native, gives href precedence, and works without a router", async () => {
    const push = vi.fn();
    const resolve = vi.fn((to: string | Record<string, unknown>) => ({
      href: typeof to === "string" ? `/app${to}` : `/named/${String(to.name)}`,
    }));
    const $router = { resolve, push };
    const items = [
      { label: "Projects", to: "/projects" },
      { label: "Theme", to: { name: "theme" } },
      { label: "Both", to: "/ignored", href: "/explicit" },
      { label: "Here", to: "/here" },
    ] as J3BreadcrumbItem[];
    const wrapper = mount(J3Breadcrumbs, {
      props: { items },
      global: { config: { globalProperties: { $router } } },
    });
    const links = wrapper.findAll("a.j3-breadcrumbs-link");
    expect(links.map(a => [a.text(), a.attributes("href")])).toEqual([
      ["Projects", "/app/projects"],
      ["Theme", "/named/theme"],
      ["Both", "/explicit"],
    ]);
    expect(wrapper.get('[aria-current="page"]').element.tagName).toBe("SPAN");
    // Current page never resolves its route; explicit href wins over to without calling resolve.
    expect(resolve.mock.calls.map(args => args[0])).toEqual(["/projects", { name: "theme" }]);

    // Modified clicks stay native: no router.push, no select emission.
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { shiftKey: true }, { button: 1 }]) {
      const event = new MouseEvent("click", { bubbles: true, cancelable: true, ...init });
      links[0]!.element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(push).not.toHaveBeenCalled();
    expect(wrapper.emitted("select")).toBeUndefined();

    // Plain left click prevents default, calls router.push(to), and emits select.
    const plain = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    links[0]!.element.dispatchEvent(plain);
    await nextTick();
    expect(plain.defaultPrevented).toBe(true);
    expect(push).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/projects");
    expect(wrapper.emitted("select")).toEqual([[items[0]]]);

    const objClick = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    links[1]!.element.dispatchEvent(objClick);
    await nextTick();
    expect(objClick.defaultPrevented).toBe(true);
    expect(push).toHaveBeenLastCalledWith({ name: "theme" });

    // Explicit href wins: clicking Both stays native and does not call router.push.
    push.mockClear();
    const explicitClick = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    links[2]!.element.dispatchEvent(explicitClick);
    await nextTick();
    expect(explicitClick.defaultPrevented).toBe(false);
    expect(push).not.toHaveBeenCalled();

    // Coarse pointer parent item with to resolves through $router too.
    pointer(true);
    const coarse = mount(J3Breadcrumbs, {
      props: { items: [{ label: "Home", to: "/" }, { label: "Docs", to: { name: "docs" } }, { label: "Here" }] as J3BreadcrumbItem[] },
      global: { config: { globalProperties: { $router } } },
    });
    await nextTick();
    const parentLink = coarse.get(".j3-breadcrumbs-parent-item a");
    expect(parentLink.attributes("href")).toBe("/named/docs");
    const parentClick = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    parentLink.element.dispatchEvent(parentClick);
    await nextTick();
    expect(parentClick.defaultPrevented).toBe(true);
    expect(push).toHaveBeenLastCalledWith({ name: "docs" });

    // Without $router: explicit href (even alongside to) renders a plain <a href> with no warning;
    // to-only falls back to plain text on fine pointer and warns in development.
    vi.unstubAllGlobals();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const noRouterHref = mount(J3Breadcrumbs, {
      props: { items: [{ label: "Docs", href: "/docs" }, { label: "Both", to: "/ignored", href: "/explicit" }, { label: "Here" }] as J3BreadcrumbItem[] },
    });
    expect(noRouterHref.findAll("a").map(a => a.attributes("href"))).toEqual(["/docs", "/explicit"]);
    expect(warn).not.toHaveBeenCalled();

    // Without a router a safe string `to` is a native link (route-link's a5.4 contract); an object location
    // cannot be resolved, so it falls back to text and warns in dev.
    const noRouterTo = mount(J3Breadcrumbs, {
      props: { items: [{ label: "RouteOnly", to: "/projects" }, { label: "Here" }] as J3BreadcrumbItem[] },
    });
    expect(levels(noRouterTo)).toEqual(["a:RouteOnly", "span[current]:Here"]);
    expect(noRouterTo.find("a").attributes("href")).toBe("/projects");
    expect(warn).not.toHaveBeenCalled();

    const noRouterObject = mount(J3Breadcrumbs, {
      props: { items: [{ label: "RouteOnly", to: { name: "projects" } }, { label: "Here" }] as J3BreadcrumbItem[] },
    });
    expect(levels(noRouterObject)).toEqual(["span:RouteOnly", "span[current]:Here"]);
    expect(warn.mock.calls.some(args => /router/i.test(String(args[0])))).toBe(true);
  });

  it("resolves vue-router to links during SSR with $router, hydrates cleanly, and renders plain href anchors without a router", async () => {
    const push = vi.fn();
    const resolve = vi.fn((to: string | Record<string, unknown>) => ({
      href: typeof to === "string" ? `/app${to}` : `/named/${String(to.name)}`,
    }));
    const $router = { resolve, push };
    const routeItems = [
      { label: "Projects", to: "/projects" },
      { label: "Theme", to: { name: "theme" } },
      { label: "Here", to: "/here" },
    ] as J3BreadcrumbItem[];
    const tree = () => h(J3Breadcrumbs, { items: routeItems });

    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let routerHtml: string;
    let plainHtml: string;
    try {
      const ssrWithRouter = createSSRApp(tree).use(UI);
      ssrWithRouter.config.globalProperties.$router = $router;
      routerHtml = await renderToString(ssrWithRouter);

      const ssrPlain = createSSRApp(() => h(J3Breadcrumbs, {
        items: [{ label: "Docs", href: "/docs" }, { label: "Both", to: "/ignored", href: "/explicit" }, { label: "Here" }] as J3BreadcrumbItem[],
      })).use(UI);
      plainHtml = await renderToString(ssrPlain);
    } finally {
      vi.unstubAllGlobals();
    }

    expect(routerHtml).toContain('<a class="j3-breadcrumbs-link" href="/app/projects">Projects</a>');
    expect(routerHtml).toContain('<a class="j3-breadcrumbs-link" href="/named/theme">Theme</a>');
    expect(routerHtml).toContain('<span class="j3-breadcrumbs-current" aria-current="page">Here</span>');
    expect(routerHtml.match(/<!--.*?-->/g)).toBeNull();
    expect(plainHtml).toContain('<a class="j3-breadcrumbs-link" href="/docs">Docs</a>');
    expect(plainHtml).toContain('<a class="j3-breadcrumbs-link" href="/explicit">Both</a>');

    // Hydrate with $router and verify no mismatch plus router navigation works.
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = routerHtml;
    const nav = host.firstElementChild;
    const clientApp = createSSRApp(tree).use(UI);
    clientApp.config.globalProperties.$router = $router;
    clientApp.mount(host);
    expect(host.firstElementChild).toBe(nav);
    expect([...warn.mock.calls, ...error.mock.calls].map(String).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
    const first = host.querySelector("a.j3-breadcrumbs-link")!;
    const click = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    first.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(push).toHaveBeenCalledWith("/projects");
    host.remove();
  });

  it("draws an aria-hidden external-link arrow and (opens in a new tab) suffix on external links only, across slots, coarse pointer and SSR", async () => {
    const items: J3BreadcrumbItem[] = [
      { label: "Home", href: "#home" },
      { label: "Docs", href: "https://example.com/docs" },
      { label: "Here", href: "https://example.com/here" },
    ];
    const wrapper = mount(J3Breadcrumbs, { props: { items } });
    const [internal, external] = wrapper.findAll("a.j3-breadcrumbs-link");
    expect(internal!.find(".j3-breadcrumbs-out").exists()).toBe(false);
    expect(internal!.find(".j3-breadcrumbs-sr-only").exists()).toBe(false);
    expect(wrapper.get('[aria-current="page"]').find(".j3-breadcrumbs-out").exists()).toBe(false);

    const arrow = external!.get("svg.j3-breadcrumbs-out");
    expect(arrow.attributes()).toMatchObject({
      "aria-hidden": "true",
      focusable: "false",
      viewBox: "0 -2.5714 17.1429 17.1429",
      width: "1em",
      height: "1em",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.6",
      "stroke-linejoin": "round",
    });
    expect(arrow.get("path").attributes("d")).toBe("M1 11L11 1M2 1h9v9");
    expect(external!.get("span.j3-breadcrumbs-sr-only").element.textContent).toBe(" (opens in a new tab)");
    expect(external!.text()).toBe("Docs (opens in a new tab)");

    // Custom item slot keeps its rendered content and still receives the external arrow and sr-only suffix.
    const slotted = mount(J3Breadcrumbs, {
      props: { items },
      slots: { item: ({ item }: { item: J3BreadcrumbItem }) => h("em", typeof item === "string" ? item : item.label ?? "") },
    });
    const slottedExternal = slotted.get("a.j3-breadcrumbs-link--external");
    expect(slottedExternal.get("em").text()).toBe("Docs");
    expect(slottedExternal.find("svg.j3-breadcrumbs-out").exists()).toBe(true);
    expect(slottedExternal.get("span.j3-breadcrumbs-sr-only").element.textContent).toBe(" (opens in a new tab)");

    // Coarse pointer parent link gets the arrow and sr-only suffix too.
    pointer(true);
    const coarse = mount(J3Breadcrumbs, { props: { items } });
    await nextTick();
    const parentExternal = coarse.get(".j3-breadcrumbs-parent-item a.j3-breadcrumbs-link--external");
    expect(parentExternal.find("svg.j3-breadcrumbs-out").exists()).toBe(true);
    expect(parentExternal.get("span.j3-breadcrumbs-sr-only").element.textContent).toBe(" (opens in a new tab)");
    expect(parentExternal.text()).toBe("Docs (opens in a new tab)");
    vi.unstubAllGlobals();

    // SSR output includes the inline arrow SVG and sr-only suffix without comments.
    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let html: string;
    try {
      html = await renderToString(createSSRApp(() => h(J3Breadcrumbs, { items })).use(UI));
    } finally {
      vi.unstubAllGlobals();
    }
    expect(html).toContain('class="j3-breadcrumbs-out"');
    expect(html).toContain('<span class="j3-breadcrumbs-sr-only"> (opens in a new tab)</span>');
    expect(html.match(/<!--.*?-->/g)).toBeNull();
  });

  it("marks the nav root with data-j3-cmp=J3Breadcrumbs across desktop, coarse pointer and SSR", async () => {
    const desktop = mount(J3Breadcrumbs, { props: { items: trail } });
    expect(desktop.element.tagName).toBe("NAV");
    expect(desktop.attributes("data-j3-cmp")).toBe("J3Breadcrumbs");

    pointer(true);
    const coarse = mount(J3Breadcrumbs, { props: { items: trail } });
    await nextTick();
    expect(coarse.attributes("data-j3-cmp")).toBe("J3Breadcrumbs");
    vi.unstubAllGlobals();

    vi.stubGlobal("window", undefined);
    vi.stubGlobal("document", undefined);
    let html: string;
    try {
      html = await renderToString(createSSRApp(() => h(J3Breadcrumbs, { items: trail })).use(UI));
    } finally {
      vi.unstubAllGlobals();
    }
    expect(html).toContain('<nav class="j3-breadcrumbs" aria-label="Breadcrumb" data-j3-cmp="J3Breadcrumbs"');
  });

  it("types the item slot payload as { item: J3BreadcrumbItem } and rejects misspelled properties", () => {
    type ItemSlot = NonNullable<InstanceType<typeof J3Breadcrumbs>["$slots"]["item"]>;
    type Payload = Parameters<ItemSlot>[0];
    const checkValid = (slot: ItemSlot) => slot({ item: trail[0]! });
    const checkBad = (slot: ItemSlot) => {
      // @ts-expect-error misspelled slot payload property must fail to compile
      slot({ itme: trail[0]! });
    };
    const payload: Payload = { item: "Home" };
    expect(typeof checkValid).toBe("function");
    expect(typeof checkBad).toBe("function");
    expect(payload.item).toBe("Home");
  });
});
