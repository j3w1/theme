import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref, useTemplateRef } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Provider, J3ScrollArea } from "../src/index";
import { SCROLL, scrollTrack } from "../src/metadata/scroll-area";
import { useScrollMemory } from "../src/primitives/memory";
import { heldKeys, waitedKeys } from "../src/primitives/scroll-keys";

afterEach(() => {
  vi.restoreAllMocks();
});

// A keyed area applies its position in the flush after it mounts.
const settled = async () => {
  await nextTick();
  await nextTick();
};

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

it("gives up its touch room when the area starts to scroll both ways", async () => {
  vi.spyOn(window, "matchMedia").mockImplementation(query => ({ matches: query.includes("coarse"), media: query } as MediaQueryList));
  const wrapper = mount(J3ScrollArea, { props: { label: "Text" }, attachTo: document.body });
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement;
  const content = wrapper.get(".j3-scroll-area-content").element as HTMLElement;
  for (const [name, value] of [["clientHeight", 300], ["scrollHeight", 1200], ["clientWidth", 320], ["scrollWidth", 320]] as const)
    Object.defineProperty(view, name, { value, configurable: true });
  const measure = async () => { (wrapper.vm as unknown as { measure(): void }).measure(); await nextTick(); };
  await measure();
  expect(content.style.paddingInlineEnd).toBe(`${SCROLL.touchReserve}px`);
  await wrapper.setProps({ both: true });
  await measure();
  expect(content.style.paddingInlineEnd).toBe("");
  await wrapper.setProps({ both: false });
  await measure();
  expect(content.style.paddingInlineEnd).toBe(`${SCROLL.touchReserve}px`);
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

it("keeps the place of a server-rendered area that was scrolled before it hydrates, unless one is stored (#906)", async () => {
  history.replaceState({ "j3:scroll:stored": { top: 30, left: 0 } }, "");
  const tree = () => ["bare", "keyed", "stored"].map((name) =>
    h(J3ScrollArea, { class: name, scrollKey: name === "bare" ? undefined : name }, () => [h("p", name)]));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(tree).use(UI));
  const view = (name: string) => host.querySelector(`.${name} > .j3-scroll-area-viewport`) as HTMLElement;
  const before = ["bare", "keyed", "stored"].map(view);
  for (const el of before) el.scrollTop = 40;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await settled();
  expect(["bare", "keyed", "stored"].map(view)).toEqual(before);
  expect(before.map((el) => el.scrollTop)).toEqual([40, 40, 30]);
  // The browser reports the finished load after hydration, and the areas read their stored places again.
  window.dispatchEvent(new Event("pageshow"));
  await settled();
  expect(before.map((el) => el.scrollTop)).toEqual([40, 40, 30]);
  app.unmount();
  host.remove();
});

it("does not remember the place from before hydration in an area without a key (#906)", async () => {
  const restore = ref(true);
  const tree = () => h(J3ScrollArea, { restore: restore.value }, () => [h("p", "Line")]);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = await renderToString(createSSRApp(tree).use(UI));
  const view = host.querySelector(".j3-scroll-area-viewport") as HTMLElement;
  view.scrollTop = 40;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await settled();
  expect(view.scrollTop).toBe(40);
  restore.value = false;
  await settled();
  view.scrollTop = 12;
  restore.value = true;
  await settled();
  expect(view.scrollTop).toBe(0);
  app.unmount();
  host.remove();
});

it("opens a new page at its start when an area begins to restore after a scroll (#906)", async () => {
  history.replaceState(null, "");
  const area = mount(J3ScrollArea, { props: { restore: false, scrollKey: "home" }, attachTo: document.body });
  await settled();
  const view = area.element.querySelector(".j3-scroll-area-viewport") as HTMLElement;
  view.scrollTop = 500;
  view.dispatchEvent(new Event("scroll"));
  history.pushState(null, "");
  await area.setProps({ restore: true, scrollKey: "two" });
  await settled();
  expect(view.scrollTop).toBe(0);
  expect(JSON.stringify(history.state) ?? "").not.toContain("500");
  area.unmount();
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

it("remembers only under a scrollKey: labelled areas without one neither restore nor write", async () => {
  history.replaceState({ "j3:scroll:shared": { top: 30, left: 0 }, "j3:scroll:Code": { top: 70, left: 0 }, "j3:scroll:Code#0": { top: 70, left: 0 } }, "");
  const host = document.body.appendChild(document.createElement("div"));
  const app = createSSRApp(() => [
    h(J3ScrollArea, { label: "Code", class: "labelled" }),
    h(J3ScrollArea, { scrollKey: "shared", class: "keyed" }),
    h(J3ScrollArea, { class: "bare" }),
  ]);
  app.mount(host);
  await settled();
  const view = (name: string) => host.querySelector(`.${name} > .j3-scroll-area-viewport`) as HTMLElement;
  expect([view("labelled").scrollTop, view("keyed").scrollTop, view("bare").scrollTop]).toEqual([0, 30, 0]);
  for (const name of ["labelled", "bare"]) {
    view(name).scrollTop = 12;
    view(name).dispatchEvent(new Event("scroll"));
  }
  expect(Object.keys(history.state).sort()).toEqual(["j3:scroll:Code", "j3:scroll:Code#0", "j3:scroll:shared"]);
  app.unmount();
  host.remove();
});

it("warns in development when a mounted area already holds the scrollKey, and gives the later area no memory", async () => {
  history.replaceState({ "j3:scroll:dup": { top: 40, left: 0 } }, "");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const first = mount(J3ScrollArea, { props: { scrollKey: "dup" }, attachTo: document.body });
  const second = mount(J3ScrollArea, { props: { scrollKey: "dup" }, attachTo: document.body });
  await settled();
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => text.includes('scrollKey "dup" is already used'))).toHaveLength(1);
  const top = (wrapper: typeof first) => (wrapper.get(".j3-scroll-area-viewport").element as HTMLElement).scrollTop;
  expect([top(first), top(second)]).toEqual([40, 0]);
  const later = second.get(".j3-scroll-area-viewport").element as HTMLElement;
  later.scrollTop = 90;
  later.dispatchEvent(new Event("scroll"));
  expect(history.state["j3:scroll:dup"]).toEqual({ top: 40, left: 0 });
  first.unmount();
  second.unmount();
});

it("holds and waits for no key once its areas unmount", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  for (let i = 0; i < 50; i++) {
    const first = mount(J3ScrollArea, { props: { scrollKey: "item-" + i }, attachTo: document.body });
    const later = mount(J3ScrollArea, { props: { scrollKey: "item-" + i }, attachTo: document.body });
    await settled();
    (i % 2 ? first : later).unmount();
    (i % 2 ? later : first).unmount();
  }
  expect(heldKeys()).toEqual([]);
  expect(waitedKeys()).toEqual([]);
  warn.mockRestore();
});

it("renders a label-only area on the server and hydrates without mismatches", async () => {
  const tree = () => h(J3ScrollArea, { label: "Log" }, () => [h("p", "Line")]);
  const html = await renderToString(createSSRApp(tree).use(UI));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await settled();
  expect(warn).not.toHaveBeenCalled();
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

it("toTop honours the plugin's motion option without a provider element", () => {
  const wrapper = mount(J3ScrollArea, { global: { plugins: [[UI, { motion: "reduce" }]] } });
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement;
  const scrollTo = vi.fn();
  view.scrollTo = scrollTo as typeof view.scrollTo;
  (wrapper.vm as unknown as { toTop(behavior: "smooth"): void }).toTop("smooth");
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  wrapper.unmount();
});

it("toTop keeps a smooth scroll when motion is not reduced", () => {
  vi.spyOn(window, "matchMedia").mockImplementation(query => ({ matches: false, media: query } as MediaQueryList));
  const wrapper = mount(J3ScrollArea, { global: { plugins: [UI] } });
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement;
  const scrollTo = vi.fn();
  view.scrollTo = scrollTo as typeof view.scrollTo;
  (wrapper.vm as unknown as { toTop(behavior: "smooth"): void }).toTop("smooth");
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  wrapper.unmount();
});

// Touch hand-on (the touch trap ruling). Happy DOM has no layout or native
// scrolling, so each case models the latched state: the area rests on an
// edge and neither it nor its ancestor moves unless the hand-on moves them.
function handOnFixture({ at = 600, outerAt = 0, contain = false } = {}) {
  const outer = document.body.appendChild(document.createElement("div"));
  outer.style.overflowY = "auto";
  const size = (el: Element, height: number, total: number) => {
    Object.defineProperty(el, "clientHeight", { value: height, configurable: true });
    Object.defineProperty(el, "scrollHeight", { value: total, configurable: true });
  };
  size(outer, 800, 3000);
  outer.scrollTop = outerAt;
  const host = outer.appendChild(document.createElement("div"));
  const wrapper = mount(J3ScrollArea, { attachTo: host });
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement;
  size(view, 200, 800);
  view.scrollTop = at;
  if (contain) view.style.overscrollBehaviorY = "contain";
  const content = wrapper.get(".j3-scroll-area-content").element as HTMLElement;
  // Touch events bubble to window, where the hand-on reads the moves.
  const touch = (type: string, y?: number, x = 50, target: Element = view) =>
    target.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), { touches: y == null ? [] : [{ clientX: x, clientY: y }] }));
  const swipe = (...ys: number[]) => {
    touch("touchstart", ys[0]);
    for (const y of ys.slice(1)) touch("touchmove", y);
  };
  const done = () => {
    wrapper.unmount();
    outer.remove();
  };
  return { outer, view, content, touch, swipe, done };
}

it("hands a swipe that pushes past the area's end on to the scrolling ancestor after 24 px and three moves", () => {
  const f = handOnFixture();
  f.swipe(400, 392, 385);
  expect(f.outer.scrollTop).toBe(0);
  f.swipe(400, 392, 385, 370);
  expect(f.outer.scrollTop).toBe(30);
  f.touch("touchmove", 350);
  expect(f.outer.scrollTop).toBe(50);
  expect(f.view.scrollTop).toBe(600);
  f.done();
});

it("hands a swipe on at the start edge only when it pulls back past the start", () => {
  const f = handOnFixture({ at: 0, outerAt: 500 });
  f.swipe(400, 410, 420, 430);
  expect(f.outer.scrollTop).toBe(470);
  f.done();
  const g = handOnFixture({ at: 0, outerAt: 500 });
  g.swipe(400, 390, 380, 370);
  expect(g.outer.scrollTop).toBe(500);
  g.done();
});

it("never hands on away from an edge, when the area moved, when the ancestor moved natively or when overscroll is contained", () => {
  const middle = handOnFixture({ at: 300 });
  middle.swipe(400, 390, 380, 370);
  expect(middle.outer.scrollTop).toBe(0);
  middle.done();
  const moved = handOnFixture();
  moved.touch("touchstart", 400);
  moved.view.scrollTop = 590;
  for (const y of [390, 380, 370]) moved.touch("touchmove", y);
  expect(moved.outer.scrollTop).toBe(0);
  moved.done();
  const native = handOnFixture();
  native.touch("touchstart", 400);
  native.outer.scrollTop = 20;
  for (const y of [390, 380, 370]) native.touch("touchmove", y);
  expect(native.outer.scrollTop).toBe(20);
  native.done();
  const cancelled = handOnFixture();
  cancelled.view.addEventListener("touchmove", event => event.preventDefault(), { capture: true });
  cancelled.swipe(400, 390, 380, 370);
  expect(cancelled.outer.scrollTop).toBe(0);
  cancelled.done();
  const contained = handOnFixture({ contain: true });
  contained.swipe(400, 390, 380, 370);
  expect(contained.outer.scrollTop).toBe(0);
  contained.done();
});

it("stops handing on as soon as the ancestor moves on its own", () => {
  const f = handOnFixture();
  f.swipe(400, 392, 385, 370);
  expect(f.outer.scrollTop).toBe(30);
  f.outer.scrollTop = 80;
  f.touch("touchmove", 300);
  expect(f.outer.scrollTop).toBe(80);
  f.touch("touchmove", 250);
  expect(f.outer.scrollTop).toBe(80);
  f.done();
});

it("glides on release after a fast hand-on, but not under reduced motion", () => {
  const now = vi.spyOn(performance, "now");
  let t = 0;
  now.mockImplementation(() => (t += 16));
  const f = handOnFixture();
  const scrollBy = vi.fn();
  f.outer.scrollBy = scrollBy as typeof f.outer.scrollBy;
  f.swipe(400, 392, 385, 370, 330, 290);
  f.touch("touchend");
  expect(scrollBy).toHaveBeenCalledTimes(1);
  expect(scrollBy.mock.calls[0][0]).toMatchObject({ behavior: "smooth" });
  expect(scrollBy.mock.calls[0][0].top).toBeGreaterThan(0);
  f.done();
  vi.spyOn(window, "matchMedia").mockImplementation(query => ({ matches: query.includes("reduce"), media: query } as MediaQueryList));
  const g = handOnFixture();
  const still = vi.fn();
  g.outer.scrollBy = still as typeof g.outer.scrollBy;
  g.swipe(400, 392, 385, 370, 330, 290);
  g.touch("touchend");
  expect(still).not.toHaveBeenCalled();
  g.done();
});

it("never scrolls a page that is locked with overflow hidden", () => {
  const wrapper = mount(J3ScrollArea, { attachTo: document.body });
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement;
  Object.defineProperty(view, "clientHeight", { value: 200, configurable: true });
  Object.defineProperty(view, "scrollHeight", { value: 800, configurable: true });
  view.scrollTop = 600;
  document.body.style.overflow = "hidden";
  const page = document.scrollingElement ?? document.documentElement;
  const before = page.scrollTop;
  const touch = (type: string, y: number) => view.dispatchEvent(Object.assign(new Event(type), { touches: [{ clientX: 50, clientY: y }] }));
  touch("touchstart", 400);
  for (const y of [390, 380, 370]) touch("touchmove", y);
  expect(page.scrollTop).toBe(before);
  document.body.style.overflow = "";
  wrapper.unmount();
});

it("never hands on what the browser would not pan: cancelled at document level, touch-action none, a nested scroller or a sideways swipe", () => {
  for (const type of ["touchstart", "touchmove"]) {
    const f = handOnFixture();
    const cancel = (event: Event) => event.preventDefault();
    document.addEventListener(type, cancel);
    f.swipe(400, 390, 380, 370, 350);
    document.removeEventListener(type, cancel);
    expect(f.outer.scrollTop).toBe(0);
    f.done();
  }
  const handle = handOnFixture();
  const grip = handle.content.appendChild(document.createElement("div"));
  grip.style.touchAction = "none";
  handle.touch("touchstart", 400, 50, grip);
  for (const y of [390, 380, 370, 350]) handle.touch("touchmove", y, 50, grip);
  expect(handle.outer.scrollTop).toBe(0);
  handle.done();
  const nested = handOnFixture();
  const code = nested.content.appendChild(document.createElement("pre"));
  code.style.overflowX = "auto";
  Object.defineProperty(code, "clientWidth", { value: 300, configurable: true });
  Object.defineProperty(code, "scrollWidth", { value: 900, configurable: true });
  nested.touch("touchstart", 400, 50, code);
  for (const y of [390, 380, 370, 350]) nested.touch("touchmove", y, 50, code);
  expect(nested.outer.scrollTop).toBe(0);
  nested.done();
  const sideways = handOnFixture();
  sideways.touch("touchstart", 400, 250);
  for (const [y, x] of [[395, 200], [390, 150], [370, 50], [360, 0]]) sideways.touch("touchmove", y, x);
  expect(sideways.outer.scrollTop).toBe(0);
  sideways.done();
  const panY = handOnFixture();
  const strip = panY.content.appendChild(document.createElement("div"));
  strip.style.touchAction = "pan-y";
  panY.touch("touchstart", 400, 50, strip);
  for (const y of [392, 385, 370]) panY.touch("touchmove", y, 50, strip);
  expect(panY.outer.scrollTop).toBe(30);
  panY.done();
});

it("a swipe whose node is replaced mid-gesture never carries into the next touch elsewhere", () => {
  const f = handOnFixture();
  const row = f.content.appendChild(document.createElement("div"));
  f.touch("touchstart", 400, 50, row);
  f.touch("touchmove", 395, 50, row);
  // A re-render replaces the row: its end never reaches window.
  row.remove();
  f.touch("touchend", undefined, 50, row);
  const pad = document.body.appendChild(document.createElement("div"));
  for (const y of [390, 380, 370, 350, 300]) f.touch("touchmove", y, 50, pad);
  f.touch("touchend", undefined, 50, pad);
  expect(f.outer.scrollTop).toBe(0);
  pad.remove();
  f.done();
});

it("keeps mounted gutters while the viewport itself is hidden (checkVisibility() === false) and unmounts them when visible content stops overflowing (#1048)", async () => {
  const wrapper = mount(J3ScrollArea, { props: { label: "Tab pane" }, attachTo: document.body });
  const view = wrapper.get(".j3-scroll-area-viewport").element as HTMLElement & { checkVisibility?: () => boolean };
  const setSize = (clientHeight: number, scrollHeight: number, clientWidth: number, scrollWidth: number) => {
    for (const [name, value] of [["clientHeight", clientHeight], ["scrollHeight", scrollHeight], ["clientWidth", clientWidth], ["scrollWidth", scrollWidth]] as const) {
      Object.defineProperty(view, name, { value, configurable: true });
    }
  };
  const measure = async () => {
    (wrapper.vm as unknown as { measure(): void }).measure();
    await nextTick();
  };
  setSize(200, 800, 240, 240);
  await measure();
  expect(wrapper.findAll(".j3-scroll-area-gutter")).toHaveLength(1);
  // Hidden via display: none: ResizeObserver / measure() reads 0x0, checkVisibility() returns false.
  view.checkVisibility = () => false;
  setSize(0, 0, 0, 0);
  await measure();
  expect(wrapper.findAll(".j3-scroll-area-gutter")).toHaveLength(1);
  // Visible again, inner content hidden (no overflow): checkVisibility() returns true, gutters unmount.
  view.checkVisibility = () => true;
  setSize(200, 200, 240, 240);
  await measure();
  expect(wrapper.findAll(".j3-scroll-area-gutter")).toHaveLength(0);
  wrapper.unmount();
});
