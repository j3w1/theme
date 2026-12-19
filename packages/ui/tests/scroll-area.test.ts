import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, useTemplateRef } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Provider, J3ScrollArea } from "../src/index";
import { SCROLL, scrollTrack } from "../src/metadata/scroll-area";
import { useScrollMemory } from "../src/primitives/memory";

afterEach(() => {
  history.replaceState(null, "");
  vi.restoreAllMocks();
});

it("computes thumb geometry with the long and short insets and a minimum length", () => {
  expect(scrollTrack({ size: 300, total: 300, offset: 0 }, false)).toBeNull();
  expect(scrollTrack({ size: 300, total: 301, offset: 0 }, false)).toBeNull();
  expect(scrollTrack({ size: 0, total: 500, offset: 0 }, false)).toBeNull();
  const start = scrollTrack({ size: 300, total: 1200, offset: 0 }, false)!;
  expect(start).toMatchObject({ short: false, key: "scrollTop", max: 900, length: 67, travel: 201, position: SCROLL.inset });
  const end = scrollTrack({ size: 300, total: 1200, offset: 900 }, false)!;
  expect(end.position + end.length).toBe(300 - SCROLL.inset);
  const clamped = scrollTrack({ size: 300, total: 1200, offset: 5000 }, false)!;
  expect(clamped.position).toBe(end.position);
  const long = scrollTrack({ size: 300, total: 48000, offset: 0 }, true)!;
  expect(long).toMatchObject({ key: "scrollLeft", length: SCROLL.minThumb });
  const small = scrollTrack({ size: 120, total: 480, offset: 0 }, false)!;
  expect(small).toMatchObject({ short: true, position: SCROLL.shortInset });
});

it("renders a plain region-less viewport until labelled and leaves the bar out until content overflows", async () => {
  const wrapper = mount(J3ScrollArea, { slots: { default: () => h("p", "Text") } });
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3ScrollArea");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  const view = wrapper.get(".j3-scroll-area-viewport");
  expect(view.attributes("role")).toBeUndefined();
  expect(view.attributes("tabindex")).toBeUndefined();
  expect(wrapper.find(".j3-scroll-area-gutter").exists()).toBe(false);
  expect(wrapper.get(".j3-scroll-area-content p").text()).toBe("Text");
  await wrapper.setProps({ label: "Orders", horizontal: true });
  expect(view.attributes("role")).toBe("region");
  expect(view.attributes("aria-label")).toBe("Orders");
  expect(wrapper.classes()).toContain("j3-scroll-area--horizontal");
  await wrapper.setProps({ horizontal: false, both: true });
  expect(wrapper.classes()).toEqual(["j3-scroll-area", "j3-scroll-area--both"]);
  wrapper.unmount();
});

it("shows the gutter, arrows and a tab stop once measured content overflows", async () => {
  const wrapper = mount(J3ScrollArea, { props: { label: "Orders" }, attachTo: document.body });
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement;
  const size = (name: string, value: number) => Object.defineProperty(view, name, { value, configurable: true });
  size("clientHeight", 300);
  size("scrollHeight", 1200);
  size("clientWidth", 320);
  size("scrollWidth", 320);
  (wrapper.vm as unknown as { measure(): void }).measure();
  await nextTick();
  expect(wrapper.findAll(".j3-scroll-area-gutter")).toHaveLength(1);
  expect(wrapper.findAll(".j3-scroll-area-arrow")).toHaveLength(2);
  expect(wrapper.get(".j3-scroll-area-gutter").attributes("aria-hidden")).toBe("true");
  expect(wrapper.get(".j3-scroll-area-viewport").attributes("tabindex")).toBe("0");
  const thumb = wrapper.get(".j3-scroll-area-thumb").element as HTMLElement;
  expect(thumb.style.height).toBe("67px");
  expect(thumb.style.top).toBe(SCROLL.inset + "px");
  size("clientHeight", 120);
  size("scrollHeight", 480);
  (wrapper.vm as unknown as { measure(): void }).measure();
  await nextTick();
  expect(wrapper.classes()).toContain("j3-scroll-area--small");
  expect(wrapper.findAll(".j3-scroll-area-arrow")).toHaveLength(0);
  wrapper.unmount();
});

it("follows the provider selection scope", () => {
  const wrapper = mount(J3Provider, { props: { selectable: false }, slots: { default: () => h(J3ScrollArea) } });
  expect(wrapper.get('[data-j3-cmp="J3ScrollArea"]').attributes("data-j3-selectable")).toBe("false");
  wrapper.unmount();
});

it("renders on the server without browser access and hydrates without mismatches", async () => {
  const tree = () => h(J3ScrollArea, { label: "Log", scrollKey: "log" }, () => [h("p", "Line")]);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(html).toContain('role="region"');
  expect(html).not.toContain("j3-scroll-area-gutter");
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const client = createSSRApp(tree).use(UI);
  client.mount(host);
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration/i.test(text))).toEqual([]);
  client.unmount();
  host.remove();
});

it("reports only scroll memory writes that move the element", async () => {
  const applied = vi.fn();
  const Area = defineComponent({
    setup() {
      useScrollMemory("notify", useTemplateRef("area"), undefined, applied);
      return () => h("div", { ref: "area" });
    },
  });
  const first = mount(Area);
  await nextTick();
  expect(applied).not.toHaveBeenCalled();
  const element = first.element as HTMLElement;
  element.scrollTop = 40;
  await first.trigger("scroll");
  expect(applied).not.toHaveBeenCalled();
  element.scrollTop = 0;
  // A traversal back to this entry re-reads the stored position.
  window.dispatchEvent(new PopStateEvent("popstate"));
  await nextTick();
  expect(element.scrollTop).toBe(40);
  expect(applied).toHaveBeenCalledTimes(1);
  first.unmount();
});

it("restores only with a stable key: scrollKey, or the label plus its order among same-label areas", async () => {
  history.replaceState({ "j3:scroll:Code#1": { top: 70, left: 0 }, "j3:scroll:shared": { top: 30, left: 0 } }, "");
  const host = document.body.appendChild(document.createElement("div"));
  const app = createSSRApp(() => [
    h(J3ScrollArea, { label: "Code", class: "first" }),
    h(J3ScrollArea, { label: "Code", class: "second" }),
    h(J3ScrollArea, { scrollKey: "shared", class: "keyed" }),
    h(J3ScrollArea, { class: "bare" }),
  ]);
  app.mount(host);
  await nextTick();
  const top = (name: string) => (host.querySelector(`.${name} > .j3-scroll-area-viewport`) as HTMLElement).scrollTop;
  expect([top("first"), top("second"), top("keyed"), top("bare")]).toEqual([0, 70, 30, 0]);
  const bare = host.querySelector(".bare > .j3-scroll-area-viewport") as HTMLElement;
  bare.scrollTop = 12;
  bare.dispatchEvent(new Event("scroll"));
  expect(Object.keys(history.state).filter(key => !["j3:scroll:Code#1", "j3:scroll:shared"].includes(key))).toEqual([]);
  app.unmount();
  host.remove();
});

it("toTop scrolls instantly under the provider's reduced motion", () => {
  const wrapper = mount(J3Provider, { props: { motion: "reduce" }, slots: { default: () => h(J3ScrollArea, { ref: "area" }) } });
  const area = wrapper.findComponent(J3ScrollArea);
  const view = area.get(".j3-scroll-area-viewport").element as HTMLElement;
  const scrollTo = vi.fn();
  view.scrollTo = scrollTo as typeof view.scrollTo;
  (area.vm as unknown as { toTop(behavior: "smooth"): void }).toTop("smooth");
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  wrapper.unmount();
});
