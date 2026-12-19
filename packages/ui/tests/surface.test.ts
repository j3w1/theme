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
  expect(Object.keys(components).slice(-2)).toEqual(["J3Panel", "J3Card"]);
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
  await wrapper.setProps({ height: 0 });
  expect((wrapper.get(".j3-panel-body").element as HTMLElement).style.height).toBe("0px");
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
