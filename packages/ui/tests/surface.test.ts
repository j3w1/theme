import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createApp, createSSRApp, h, nextTick } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { components, J3Card, J3Panel, J3Provider } from "../src/index";
import { heldKeys } from "../src/primitives/scroll-keys";

afterEach(() => vi.restoreAllMocks());

const parts = {
  header: () => h("h2", "Packing list"),
  default: () => [h("p", "Labels"), h("p", "Receipts")],
  footer: () => h("button", { type: "button" }, "Review"),
};

it("exports and registers J3Panel and J3Card", () => {
  expect(Object.keys(components)).toContain("J3Panel");
  expect(Object.keys(components)).toContain("J3Card");
  expect(J3Panel.name ?? J3Panel.__name).toBe("J3Panel");
  expect(J3Card.name ?? J3Card.__name).toBe("J3Card");
  expect(components.J3Panel).toBe(J3Panel);
  expect(components.J3Card).toBe(J3Card);
  const app = createApp({ render: () => null }).use(UI);
  expect(app.component("J3Panel")).toBe(J3Panel);
  expect(app.component("J3Card")).toBe(J3Card);
});

it("renders the panel as a section with its header, content and footer in source order", async () => {
  const wrapper = mount(J3Panel, { slots: parts });
  const root = wrapper.element as HTMLElement;
  expect(root.tagName).toBe("SECTION");
  expect(wrapper.classes()).toEqual(["j3-panel"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Panel");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.attributes("role")).toBeUndefined();
  expect(wrapper.attributes("tabindex")).toBeUndefined();
  expect([...root.children].map(child => child.tagName + (child.className ? "." + child.className : "")))
    .toEqual(["H2", "P", "P", "FOOTER.j3-panel-footer"]);
  expect(wrapper.find(".j3-panel-body").exists()).toBe(false);
  await wrapper.setProps({ compact: true, selectable: false });
  expect(wrapper.classes()).toEqual(["j3-panel", "j3-panel--compact"]);
  expect(wrapper.attributes("data-j3-selectable")).toBe("false");
  wrapper.unmount();
});

it("draws no footer without a footer slot", () => {
  for (const component of [J3Panel, J3Card]) {
    const wrapper = mount(component, { slots: { default: () => "Body" } });
    expect(wrapper.find("footer").exists()).toBe(false);
    expect(wrapper.text()).toBe("Body");
    wrapper.unmount();
  }
});

it("scrolls the content of a panel with a height through v-j3-scroll, named by label", async () => {
  const wrapper = mount(J3Panel, { attachTo: document.body, props: { height: 120 }, slots: parts, global: { plugins: [UI] } });
  await nextTick();
  const body = wrapper.get(".j3-panel-body").element as HTMLElement;
  expect(body.style.height).toBe("120px");
  expect([...body.children].map(child => child.textContent)).toEqual(["Labels", "Receipts"]);
  expect(body.getAttribute("role")).toBeNull();
  // The directive's overlay is the content's next sibling, before the footer.
  expect(body.nextElementSibling?.className).toBe("j3-scroll-overlay");
  expect(body.nextElementSibling?.nextElementSibling?.tagName).toBe("FOOTER");
  await wrapper.setProps({ height: "40vh", label: "Packing list" });
  expect(body.style.height).toBe("40vh");
  expect(body.getAttribute("role")).toBe("region");
  expect(body.getAttribute("aria-label")).toBe("Packing list");
  for (const height of [-1, Number.NaN, Number.POSITIVE_INFINITY, " "]) {
    await wrapper.setProps({ height });
    expect(wrapper.find(".j3-panel-body").exists()).toBe(false);
  }
  wrapper.unmount();
  expect(document.querySelector(".j3-scroll-overlay")).toBeNull();
});

it("remembers the scroll position only for a panel with a height and a scrollKey", async () => {
  const wrapper = mount(J3Panel, { attachTo: document.body, props: { scrollKey: "panel-log" }, slots: parts, global: { plugins: [UI] } });
  await nextTick();
  expect(heldKeys()).toEqual([]);
  await wrapper.setProps({ height: 120 });
  await nextTick();
  expect(heldKeys()).toEqual(["panel-log"]);
  await wrapper.setProps({ scrollKey: undefined });
  expect(heldKeys()).toEqual([]);
  await wrapper.setProps({ scrollKey: "panel-other" });
  expect(heldKeys()).toEqual(["panel-other"]);
  wrapper.unmount();
  expect(heldKeys()).toEqual([]);
});

it("renders a static card as a section and a link card as one link", async () => {
  const wrapper = mount(J3Card, { slots: parts });
  expect(wrapper.element.tagName).toBe("SECTION");
  expect(wrapper.classes()).toEqual(["j3-card"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Card");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(wrapper.attributes("href")).toBeUndefined();
  expect(wrapper.attributes("tabindex")).toBeUndefined();
  expect(wrapper.attributes("aria-busy")).toBeUndefined();
  expect([...wrapper.element.children].map(child => child.tagName)).toEqual(["H2", "P", "P", "FOOTER"]);
  expect(wrapper.get("footer").classes()).toEqual(["j3-card-footer"]);
  await wrapper.setProps({ href: "#shipments", compact: true });
  expect(wrapper.element.tagName).toBe("A");
  expect(wrapper.attributes("href")).toBe("#shipments");
  expect(wrapper.classes()).toEqual(["j3-card", "j3-card--compact", "j3-card--link"]);
  await wrapper.setProps({ href: "" });
  expect(wrapper.element.tagName).toBe("SECTION");
  wrapper.unmount();
});

it("marks a loading card busy", async () => {
  const wrapper = mount(J3Card, { props: { loading: true }, slots: parts });
  expect(wrapper.attributes("aria-busy")).toBe("true");
  await wrapper.setProps({ loading: false });
  expect(wrapper.attributes("aria-busy")).toBeUndefined();
  wrapper.unmount();
});

it("server-renders the panel's scrolling content without the directive's class and hydrates without mismatches", async () => {
  const tree = () => h(J3Provider, () => [
    h(J3Panel, { height: 80, label: "Log", scrollKey: "ssr-log", compact: true }, parts),
    h(J3Card, { href: "#shipments", loading: true }, parts),
    h(J3Card, null, () => "Static"),
  ]);
  const html = await renderToString(createSSRApp(tree).use(UI));
  // Without JavaScript the content keeps the browser's own bar: the class that hides it comes only from the directive.
  expect(html).toContain('<div class="j3-panel-body" role="region" aria-label="Log" style="height:80px;">');
  expect(html).not.toContain("j3-scroll");
  expect(html).toContain('<a class="j3-card j3-card--link" data-j3-cmp="J3Card" data-j3-selectable="true" href="#shipments" aria-busy="true">');
  expect(html).toContain('<section class="j3-card" data-j3-cmp="J3Card" data-j3-selectable="true">');
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const client = createSSRApp(tree).use(UI);
  client.mount(host);
  await nextTick();
  const messages = [...warn.mock.calls, ...error.mock.calls].map(args => args.map(String).join(" "));
  expect(messages.filter(text => /hydration/i.test(text))).toEqual([]);
  expect(host.querySelector(".j3-panel-body + .j3-scroll-overlay")).not.toBeNull();
  client.unmount();
  host.remove();
});

// v1.38's panel() (layout.js): the header slot, else a J3PageHeader at level 2 when there is a title or an actions
// slot; a panel's height scrolls an area named by the title.
it("draws the panel and card header through J3PageHeader at level 2 from title, description and actions", async () => {
  for (const component of [J3Panel, J3Card]) {
    const wrapper = mount(component, {
      props: { title: "Packing list", description: "2 rows" },
      slots: { default: () => "Body", actions: () => h("button", { type: "button" }, "Refresh") },
    });
    const header = wrapper.get(":scope > header");
    expect(header.classes()).toEqual(["j3-page-header"]);
    expect(header.attributes("data-j3-cmp")).toBe("J3PageHeader");
    expect(header.get(".j3-page-header-text > h2.j3-page-header-title").text()).toBe("Packing list");
    expect(header.get(".j3-page-header-text > small.j3-page-header-description").text()).toBe("2 rows");
    expect(header.get(".j3-page-header-actions > button").text()).toBe("Refresh");
    expect(wrapper.element.firstElementChild).toBe(header.element);
    expect([...wrapper.element.childNodes].filter(node => node.nodeType === Node.TEXT_NODE && node.textContent).map(node => node.textContent)).toEqual(["Body"]);
    // The header slot replaces the drawn header.
    const own = mount(component, { props: { title: "Packing list" }, slots: { header: () => h("h3", "Own") } });
    expect(own.find(".j3-page-header").exists()).toBe(false);
    expect(own.element.firstElementChild?.tagName).toBe("H3");
    // An actions slot alone draws the header with an empty title; no title and no actions draw none.
    const actions = mount(component, { slots: { actions: () => h("button", { type: "button" }, "Refresh") } });
    expect(actions.get("h2.j3-page-header-title").text()).toBe("");
    const none = mount(component, { props: { description: "2 rows" }, slots: { default: () => "Body" } });
    expect(none.find("header").exists()).toBe(false);
    for (const item of [wrapper, own, actions, none]) item.unmount();
  }
});

it("names a scrolling panel by its title unless label is given, and draws no scroll area for height 0", async () => {
  const wrapper = mount(J3Panel, { props: { title: "Packing list", height: 120 }, slots: parts, global: { plugins: [UI] } });
  const body = wrapper.get(".j3-panel-body");
  expect(body.attributes("role")).toBe("region");
  expect(body.attributes("aria-label")).toBe("Packing list");
  await wrapper.setProps({ label: "Rows" });
  expect(body.attributes("aria-label")).toBe("Rows");
  // v1.38 (p.height ? area : content): 0 and an empty string leave the content unscrolled.
  for (const height of [0, ""]) {
    await wrapper.setProps({ height });
    expect(wrapper.find(".j3-panel-body").exists()).toBe(false);
  }
  wrapper.unmount();
});

it("draws v1.38's three skeleton lines through J3Skeleton in place of the content while a card loads, and never for empty content", async () => {
  const wrapper = mount(J3Card, { props: { title: "Delivery", loading: true }, slots: { default: () => "Delivered", footer: () => "Done" } });
  expect(wrapper.attributes("aria-busy")).toBe("true");
  expect(wrapper.find(".j3-card-skeleton").exists()).toBe(false);
  const skeleton = wrapper.get('[data-j3-cmp="J3Skeleton"]');
  // As v1.38's J3Skeleton: a status named Loading with three decorative lines.
  expect(skeleton.classes()).toContain("j3-skeleton");
  expect(skeleton.attributes("role")).toBe("status");
  expect(skeleton.attributes("aria-label")).toBe("Loading");
  expect(skeleton.attributes("aria-hidden")).toBeUndefined();
  expect(skeleton.findAll(".j3-skeleton-line")).toHaveLength(3);
  expect(skeleton.text()).toBe("");
  expect([...wrapper.element.children].map(child => child.className)).toEqual(["j3-page-header", "j3-skeleton", "j3-card-footer"]);
  expect(wrapper.text()).not.toContain("Delivered");
  await wrapper.setProps({ loading: false });
  expect(wrapper.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(false);
  expect(wrapper.text()).toContain("Delivered");
  wrapper.unmount();
  const empty = mount(J3Card, { props: { title: "Delivery" } });
  expect(empty.find('[data-j3-cmp="J3Skeleton"]').exists()).toBe(false);
  expect(empty.attributes("aria-busy")).toBeUndefined();
  empty.unmount();
});

it("forwards count from J3Panel and J3Card to J3PageHeader (J3Badge), drawing no header for count alone", () => {
  for (const component of [J3Panel, J3Card]) {
    const wrapper = mount(component, { props: { title: "Packing list", count: 5 } });
    const badge = wrapper.get('[data-j3-cmp="J3Badge"]');
    expect(badge.text()).toBe("5");
    wrapper.unmount();
    const countOnly = mount(component, { props: { count: 5 }, slots: { default: () => "Body" } });
    expect(countOnly.find("header").exists()).toBe(false);
    expect(countOnly.find('[data-j3-cmp="J3Badge"]').exists()).toBe(false);
    countOnly.unmount();
  }
});

it("keeps a card with a refused address a plain section and passes an accepted one on (#904)", async () => {
  const wrapper = mount(J3Card, { props: { href: "#shipments" }, slots: parts });
  for (const href of ["javascript:alert(1)", " JavaScript:alert(1)", "java\nscript:alert(1)", "data:text/html,x", "vbscript:x", "file:///etc/hosts", "//evil.example/x", "https:"]) {
    await wrapper.setProps({ href });
    expect(wrapper.element.tagName, href).toBe("SECTION");
    expect(wrapper.attributes("href"), href).toBeUndefined();
    expect(wrapper.classes(), href).toEqual(["j3-card"]);
    expect(wrapper.get("footer").text(), href).toBe("Review");
  }
  for (const href of ["https://example.com/a?b=1#c", "mailto:ops@example.com", "#main", "?page=2", "/shipments", "./next", "../up", "docs/a.md"]) {
    await wrapper.setProps({ href });
    expect(wrapper.element.tagName, href).toBe("A");
    expect(wrapper.attributes("href"), href).toBe(href);
    expect(wrapper.classes(), href).toEqual(["j3-card", "j3-card--link"]);
    // The card stays in this tab, also for another site.
    expect(wrapper.attributes("target"), href).toBeUndefined();
    expect(wrapper.attributes("rel"), href).toBeUndefined();
  }
  wrapper.unmount();
});
