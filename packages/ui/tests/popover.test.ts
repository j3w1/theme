import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, KeepAlive, nextTick, provide, ref, type VNodeChild } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { J3Button, J3ButtonGroup, J3DatePicker, J3Menu, J3Multiselect, J3Popover, J3Provider, J3Select, J3TimePicker } from "../src/index";
import { headOf, PICKER_MAX_WIDTH, POPUP_MARGIN, POPUP_MAX_WIDTH, popupPlace, popupWidth } from "../src/primitives/popup";

const view = { x: 0, y: 0, width: 800, height: 600 };
const rect = (top: number, left: number, height = 24, width = 80) => ({ top, left, height, width, bottom: top + height, right: left + width });

// Happy DOM has no popover API; this records what the component asks of it.
let open: Set<Element>;
let coarse = false;
beforeEach(() => {
  open = new Set();
  coarse = false;
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return open.has(this);
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { open.add(this); },
    hidePopover(this: HTMLElement) { open.delete(this); },
  });
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("coarse") && coarse, addEventListener() {}, removeEventListener() {} }));
  // Nor any layout: the trigger sits at (300, 200) in an 800 x 600 viewport and the panel is 160 x 90.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 90, 160) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const content = ({ close }: { close: () => void }) => [h("p", "Carton 4 of 6"), h("button", { type: "button", class: "done", onClick: close }, "Done")];
const mountPopover = (props: Record<string, unknown> = { label: "Shipment" }, slots: Record<string, unknown> = { default: content }) =>
  mount(J3Popover, { props, slots: slots as never, attachTo: document.body });
const panelOf = () => document.querySelector<HTMLElement>(".j3-popover-panel");

it("joins a framed trigger by 1 px and opens 2 px clear of a frameless one, left-aligned", () => {
  expect(popupPlace(rect(200, 300), { width: 160, height: 90 }, view, true)).toEqual({ side: "below", joined: true, left: 300, top: 223, maxHeight: 600 - POPUP_MARGIN - 223 });
  expect(popupPlace(rect(200, 300), { width: 160, height: 90 }, view, false)).toEqual({ side: "below", joined: false, left: 300, top: 226, maxHeight: 600 - POPUP_MARGIN - 226 });
});

it("flips above when below is too short and above has more room, and stays below otherwise", () => {
  // 560 - 6 below the trigger leaves 10 px; above has 494 px.
  expect(popupPlace(rect(500, 300, 24), { width: 160, height: 90 }, view, false)).toEqual({ side: "above", joined: false, left: 300, top: 500 - 2 - 90, maxHeight: 500 - 2 - POPUP_MARGIN });
  expect(popupPlace(rect(500, 300, 24), { width: 160, height: 90 }, view, true)).toMatchObject({ side: "above", top: 500 + 1 - 90 });
  // Too tall for either side: below keeps it when below has at least as much room.
  expect(popupPlace(rect(280, 300, 24), { width: 160, height: 900 }, view, false)).toMatchObject({ side: "below", top: 306, maxHeight: 288 });
  expect(popupPlace(rect(300, 300, 24), { width: 160, height: 900 }, view, false)).toMatchObject({ side: "above", top: 6, maxHeight: 292 });
});

it("caps the height at the room on the chosen side, so content scrolls inside rather than past the viewport", () => {
  const place = popupPlace(rect(100, 300), { width: 160, height: 2000 }, view, false)!;
  expect(place.side).toBe("below");
  expect(place.maxHeight).toBe(600 - POPUP_MARGIN - 126);
  expect(place.top + place.maxHeight).toBe(600 - POPUP_MARGIN);
});

it("shifts to stay 6 px inside the visible viewport", () => {
  expect(popupPlace(rect(200, 760, 24, 30), { width: 160, height: 90 }, view, false)?.left).toBe(800 - POPUP_MARGIN - 160);
  expect(popupPlace(rect(200, -20, 24, 40), { width: 160, height: 90 }, view, false)?.left).toBe(POPUP_MARGIN);
  // The visual viewport's offset moves the edges (pinch zoom).
  expect(popupPlace(rect(300, 100, 24, 40), { width: 160, height: 90 }, { x: 120, y: 50, width: 400, height: 500 }, false)?.left).toBe(126);
});

it("is at least the trigger's width and at most 320 px less the margins", () => {
  expect(POPUP_MAX_WIDTH).toBe(320);
  expect(popupWidth({ width: 80 }, view)).toEqual({ margin: 6, min: 80, max: 320 });
  expect(popupWidth({ width: 80 }, { ...view, width: 300 })).toEqual({ margin: 6, min: 80, max: 288 });
  expect(PICKER_MAX_WIDTH).toBe(360);
  expect(popupWidth({ width: 80 }, view, PICKER_MAX_WIDTH)).toEqual({ margin: 6, min: 80, max: 360 });
  expect(popupWidth({ width: 80 }, { ...view, width: 300 }, PICKER_MAX_WIDTH)).toEqual({ margin: 6, min: 80, max: 288 });
  expect(popupWidth({ width: 400 }, view, PICKER_MAX_WIDTH)).toEqual({ margin: 6, min: 400, max: 400 });
  expect(popupWidth({ width: 400 }, view)).toEqual({ margin: 6, min: 400, max: 400 });
  // A trigger nearly as wide as the viewport narrows the margins so the panel still fits.
  expect(popupWidth({ width: 296 }, { ...view, width: 300 })).toEqual({ margin: 2, min: 296, max: 296 });
});

it("gives no place when the anchor has left the screen or has no box", () => {
  expect(popupPlace(rect(-24, 300), { width: 160, height: 90 }, view, false)).toBeNull();
  expect(popupPlace(rect(600, 300), { width: 160, height: 90 }, view, false)).toBeNull();
  expect(popupPlace(rect(200, -80), { width: 160, height: 90 }, view, false)).toBeNull();
  expect(popupPlace(rect(200, 800), { width: 160, height: 90 }, view, false)).toBeNull();
  expect(popupPlace(rect(200, 300, 0), { width: 160, height: 90 }, view, false)).toBeNull();
  expect(popupPlace(rect(-23, 300), { width: 160, height: 90 }, view, false)).not.toBeNull();
});

it("anchors to the trigger's first control, else its first element, else the trigger", () => {
  const trigger = document.createElement("div");
  expect(headOf(trigger)).toBe(trigger);
  const text = trigger.appendChild(document.createElement("span"));
  expect(headOf(trigger)).toBe(text);
  const button = text.appendChild(document.createElement("button"));
  expect(headOf(trigger)).toBe(button);
  expect(headOf(null)).toBeNull();
});

it("renders a J3Button trigger with the label, a chevron, aria-expanded and aria-controls, and no panel while closed", () => {
  const wrapper = mountPopover();
  expect(wrapper.classes()).toEqual(["j3-popover"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Popover");
  const button = wrapper.get(".j3-popover-trigger > button.j3-button");
  expect(button.text()).toBe("Shipment");
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(button.attributes("aria-controls")).toMatch(/.+/);
  expect(button.get("svg.j3-popover-chevron").attributes("aria-hidden")).toBe("true");
  expect(button.find(".j3-badge").exists()).toBe(false);
  expect(panelOf()).toBeNull();
});

it("renders a J3Badge inside the default trigger when count is set, including 0, and formats numbers", () => {
  const counted = mountPopover({ label: "Filters", count: 3 });
  const badge = counted.get(".j3-popover-trigger > button.j3-button > .j3-button-label > .j3-badge");
  expect(badge.text()).toBe("3");
  expect(badge.attributes("data-j3-cmp")).toBe("J3Badge");

  const zero = mountPopover({ label: "Filters", count: 0 });
  expect(zero.get(".j3-popover-trigger .j3-badge").text()).toBe("0");

  const grouped = mountPopover({ label: "Filters", count: 1200 });
  expect(grouped.get(".j3-popover-trigger .j3-badge").text()).toBe("1,200");

  const textCount = mountPopover({ label: "Filters", count: "99+" });
  expect(textCount.get(".j3-popover-trigger .j3-badge").text()).toBe("99+");
});

it("opens a named group panel in the top layer, joined to the framed trigger, and focuses its first button", async () => {
  vi.spyOn(window, "getComputedStyle").mockReturnValue({ borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "rgb(200, 26, 26)" } as CSSStyleDeclaration);
  const wrapper = mountPopover();
  const button = wrapper.get("button.j3-button");
  await button.trigger("click");
  await nextTick();
  const panel = panelOf()!;
  expect(open.has(panel)).toBe(true);
  expect(panel.id).toBe(button.attributes("aria-controls"));
  expect(panel.getAttribute("role")).toBe("group");
  expect(panel.getAttribute("aria-label")).toBe("Shipment");
  expect(panel.getAttribute("popover")).toBe("manual");
  expect(panel.getAttribute("tabindex")).toBe("-1");
  expect(panel.querySelector(".j3-scroll-area-viewport")).not.toBeNull();
  expect(button.attributes("aria-expanded")).toBe("true");
  expect(panel.dataset.attach).toBe("join");
  expect(panel.dataset.side).toBe("below");
  expect(panel.style.top).toBe("223px");
  expect(panel.style.left).toBe("300px");
  expect(panel.style.minWidth).toBe("80px");
  expect(panel.style.maxWidth).toBe("320px");
  expect(button.attributes("data-j3-join")).toBe("below");
  expect(document.activeElement).toBe(panel.querySelector("button.done"));
  expect(wrapper.emitted("update:open")).toEqual([[true]]);
});

it("opens 2 px clear of a frameless trigger, and focuses an input before a button, else the panel", async () => {
  vi.spyOn(window, "getComputedStyle").mockReturnValue({ borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "rgba(0, 0, 0, 0)" } as CSSStyleDeclaration);
  const wrapper = mountPopover({ label: "Find" }, { default: () => [h("button", { type: "button" }, "Go"), h("input", { class: "query" })] });
  await wrapper.get("button.j3-button").trigger("click");
  await nextTick();
  const panel = panelOf()!;
  expect(panel.dataset.attach).toBe("detached");
  expect(panel.style.top).toBe("226px");
  expect(wrapper.get("button.j3-button").attributes("data-j3-join")).toBeUndefined();
  expect(document.activeElement).toBe(panel.querySelector("input.query"));
  wrapper.unmount();
  const bare = mountPopover({ label: "Note" }, { default: () => h("p", "Nothing to press") });
  await bare.get("button.j3-button").trigger("click");
  await nextTick();
  expect(document.activeElement).toBe(panelOf());
});

it("closes on Escape with focus back on the trigger, and on an outside press without moving focus", async () => {
  const wrapper = mountPopover();
  const button = wrapper.get("button.j3-button");
  await button.trigger("click");
  await nextTick();
  expect(document.activeElement).toBe(panelOf()!.querySelector("button.done"));
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await nextTick();
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(button.element);
  const outside = document.body.appendChild(document.createElement("input"));
  await button.trigger("click");
  await nextTick();
  const inner = panelOf()!.querySelector<HTMLElement>("button.done")!;
  expect(document.activeElement).toBe(inner);
  outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  await nextTick();
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).not.toBe(button.element);
  expect(wrapper.emitted("update:open")).toEqual([[true], [false], [true], [false]]);
});

it("the default slot's close closes the panel and returns focus to the trigger", async () => {
  const wrapper = mountPopover();
  const button = wrapper.get("button.j3-button");
  await button.trigger("click");
  await nextTick();
  panelOf()!.querySelector<HTMLElement>("button.done")!.click();
  await nextTick();
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(button.element);
});

it("is uncontrolled while open is unset and follows a bound open, emitting update:open for v-model", async () => {
  const state = ref(true);
  const Host = defineComponent(() => () => h(J3Popover, { label: "Filters", open: state.value, "onUpdate:open": (value: boolean) => (state.value = value) }, { default: content }));
  const wrapper = mount(Host, { attachTo: document.body });
  await nextTick();
  expect(open.has(panelOf()!)).toBe(true);
  state.value = false;
  await nextTick();
  expect(panelOf()).toBeNull();
  await wrapper.get("button.j3-button").trigger("click");
  expect(state.value).toBe(true);
  await nextTick();
  expect(panelOf()).not.toBeNull();
  // A bound open the parent does not update holds the panel as the parent says.
  const fixed = mountPopover({ label: "Held", open: true });
  await nextTick();
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  await nextTick();
  expect(fixed.emitted("update:open")).toEqual([[false]]);
  expect(fixed.get("button.j3-button").attributes("aria-expanded")).toBe("true");
});

it("a disabled popover cannot open, and disabling an open one closes it", async () => {
  const wrapper = mountPopover({ label: "Shipment", disabled: true });
  const button = wrapper.get("button.j3-button");
  expect(button.attributes("disabled")).toBeDefined();
  await wrapper.setProps({ open: true });
  expect(panelOf()).toBeNull();
  await wrapper.setProps({ disabled: false });
  expect(panelOf()).not.toBeNull();
  await wrapper.setProps({ disabled: true });
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(wrapper.emitted("update:open")).toEqual([[false]]);
});

it("an uncontrolled popover disabled while open stays closed when re-enabled, without taking focus", async () => {
  const wrapper = mountPopover();
  const button = wrapper.get("button.j3-button");
  await button.trigger("click");
  await nextTick();
  expect(open.has(panelOf()!)).toBe(true);
  const elsewhere = document.body.appendChild(document.createElement("input"));
  elsewhere.focus();
  await wrapper.setProps({ disabled: true });
  await nextTick();
  expect(panelOf()).toBeNull();
  await wrapper.setProps({ disabled: false });
  await nextTick();
  expect(panelOf()).toBeNull();
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(elsewhere);
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
});

it("closes when a KeepAlive hides it, so it does not come back half open", async () => {
  const shown = ref(true);
  const Page = defineComponent({ name: "Page", setup: () => () => h(J3Popover, { label: "Shipment" }, { default: content }) });
  const Other = defineComponent({ name: "Other", setup: () => () => h("p", "Other page") });
  const wrapper = mount(() => h(KeepAlive, null, [shown.value ? h(Page) : h(Other)]), { attachTo: document.body });
  await wrapper.get("button.j3-button").trigger("click");
  await nextTick();
  expect(open.has(panelOf()!)).toBe(true);
  shown.value = false;
  await nextTick();
  shown.value = true;
  await nextTick();
  expect(wrapper.get("button.j3-button").attributes("aria-expanded")).toBe("false");
  expect(panelOf()).toBeNull();
});

it("warns in development when the default trigger has no label, and names the scroll area Details", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const wrapper = mountPopover({}, { default: content });
  expect(warn.mock.calls.some(([text]) => String(text).includes("J3Popover: the default trigger needs a label"))).toBe(true);
  await wrapper.get("button.j3-button").trigger("click");
  await nextTick();
  expect(panelOf()!.querySelector(".j3-scroll-area-viewport")!.getAttribute("aria-label")).toBe("Details");
  warn.mockClear();
  mountPopover({}, { trigger: ({ toggle }: { toggle: () => void }) => h("button", { type: "button", onClick: toggle }, "Mine"), default: content });
  expect(warn).not.toHaveBeenCalled();
});

it("a trigger slot receives toggle and open and anchors the panel to its control", async () => {
  const wrapper = mountPopover({ label: "Filters" }, {
    trigger: ({ toggle, open: shown }: { toggle: () => void; open: boolean }) => h("button", { type: "button", class: "mine", "aria-expanded": String(shown), onClick: toggle }, "Filters"),
    default: content,
  });
  expect(wrapper.find("button.j3-button").exists()).toBe(false);
  await wrapper.get("button.mine").trigger("click");
  await nextTick();
  expect(wrapper.get("button.mine").attributes("aria-expanded")).toBe("true");
  expect(open.has(panelOf()!)).toBe(true);
  panelOf()!.querySelector<HTMLElement>("button.done")!.click();
  await nextTick();
  expect(document.activeElement).toBe(wrapper.get("button.mine").element);
});

it("closes when its trigger leaves the screen", async () => {
  const wrapper = mountPopover();
  await wrapper.get("button.j3-button").trigger("click");
  await nextTick();
  vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 90, 160) : rect(-60, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  window.dispatchEvent(new Event("scroll"));
  await nextTick();
  expect(panelOf()).toBeNull();
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
});

it("closes only when the browser reports its anchor wholly hidden, and stops observing once closed", async () => {
  // Happy DOM has no layout, so the IntersectionObserver is a stub the test drives.
  const observers: { callback: IntersectionObserverCallback; options: unknown; targets: Element[]; live: boolean }[] = [];
  vi.stubGlobal("IntersectionObserver", class {
    record: { callback: IntersectionObserverCallback; options: unknown; targets: Element[]; live: boolean };
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      this.record = { callback, options, targets: [], live: true };
      observers.push(this.record);
    }
    observe(target: Element) { this.record.targets.push(target); }
    disconnect() { this.record.live = false; }
  });
  const report = (isIntersecting: boolean) => {
    const live = observers.filter(observer => observer.live);
    for (const observer of live) observer.callback([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver);
  };
  const wrapper = mountPopover();
  const button = wrapper.get("button.j3-button");
  await button.trigger("click");
  await nextTick();
  expect(observers.filter(observer => observer.live).map(observer => observer.targets)).toEqual([[button.element]]);
  // The browser's defaults: the viewport as root, no margin, any visible pixel counts.
  expect(observers.map(observer => observer.options)).toEqual([undefined]);
  report(true);
  await nextTick();
  expect(open.has(panelOf()!)).toBe(true);
  report(false);
  await nextTick();
  expect(panelOf()).toBeNull();
  expect(button.attributes("aria-expanded")).toBe("false");
  expect(observers.every(observer => !observer.live)).toBe(true);
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);

  // A one-way open its parent never clears hears close once per opening, however many reports follow.
  const held = mountPopover({ label: "Held", open: true });
  await nextTick();
  await nextTick();
  const live = observers.filter(observer => observer.live);
  expect(live).toHaveLength(1);
  live[0].callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
  live[0].callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
  await nextTick();
  expect(held.emitted("update:open")).toEqual([[false]]);
});

it("as a sheet ignores the anchor's visibility, so a page scroll or an on-screen keyboard leaves it open", async () => {
  const callbacks: IntersectionObserverCallback[] = [];
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: IntersectionObserverCallback) { callbacks.push(callback); }
    observe() {}
    disconnect() {}
  });
  coarse = true;
  const wrapper = mountPopover();
  await wrapper.get("button.j3-button").trigger("click");
  await nextTick();
  expect(panelOf()!.dataset.sheet).toBe("");
  for (const callback of callbacks) callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);
  await nextTick();
  expect(open.has(panelOf()!)).toBe(true);
  expect(wrapper.emitted("update:open")).toEqual([[true]]);
});

it("on a coarse pointer is a bottom sheet with no join, and leaves an input unfocused", async () => {
  coarse = true;
  vi.spyOn(window, "getComputedStyle").mockReturnValue({ borderTopWidth: "1px", borderTopStyle: "solid", borderTopColor: "rgb(200, 26, 26)" } as CSSStyleDeclaration);
  const wrapper = mountPopover({ label: "Find" }, { default: () => h("input", { class: "query" }) });
  await wrapper.get("button.j3-button").trigger("click");
  await nextTick();
  const panel = panelOf()!;
  expect(panel.dataset.sheet).toBe("");
  expect(panel.dataset.attach).toBeUndefined();
  expect(panel.style.top).toBe("");
  expect(panel.style.left).toBe("");
  expect(wrapper.get("button.j3-button").attributes("data-j3-join")).toBeUndefined();
  expect(document.activeElement).toBe(panel);
});

it("as a sheet shows a hidden scrim just under the panel, which takes the dim's press and closes it on its own click", async () => {
  coarse = true;
  const shown: Element[] = [];
  Object.assign(HTMLElement.prototype, { showPopover(this: HTMLElement) { open.add(this); shown.push(this); } });
  const wrapper = mountPopover();
  const button = wrapper.get("button.j3-button");
  await button.trigger("click");
  await nextTick();
  const panel = panelOf()!;
  const scrim = panel.querySelector<HTMLElement>(":scope > .j3-popover-scrim")!;
  expect(scrim.getAttribute("popover")).toBe("manual");
  expect(scrim.getAttribute("aria-hidden")).toBe("true");
  expect(scrim.hasAttribute("data-j3-scrim")).toBe(true);
  expect(scrim.childNodes.length).toBe(0);
  // Shown first, so the panel lies above it in the top layer.
  expect(shown).toEqual([scrim, panel]);
  expect(document.activeElement).toBe(panel.querySelector("button.done"));
  // Its press neither moves focus nor bubbles; only its click closes, and focus goes back to the trigger.
  const heard: string[] = [];
  panel.addEventListener("pointerdown", () => heard.push("pointerdown"));
  panel.addEventListener("click", () => heard.push("click"));
  const down = new Event("pointerdown", { bubbles: true, cancelable: true });
  scrim.dispatchEvent(down);
  expect(down.defaultPrevented).toBe(true);
  await nextTick();
  expect(wrapper.emitted("update:open")).toEqual([[true]]);
  scrim.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await nextTick();
  expect(heard).toEqual([]);
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
  expect(document.activeElement).toBe(button.element);
});

it("as a sheet keeps swallowing the dim's press and click while it fades out, without closing again", async () => {
  coarse = true;
  // The real Transition, so the panel stays in the page while it leaves.
  const wrapper = mount(J3Popover, { props: { label: "Shipment" }, slots: { default: content }, attachTo: document.body, global: { stubs: { transition: false } } });
  await wrapper.get("button.j3-button").trigger("click");
  await nextTick();
  const panel = panelOf()!;
  const scrim = panel.querySelector<HTMLElement>(":scope > .j3-popover-scrim")!;
  const heard: string[] = [];
  for (const type of ["pointerdown", "touchstart", "click"]) wrapper.element.addEventListener(type, () => heard.push(type));
  // Closed from outside the scrim (as Escape or the slot's close does), the panel and its scrim stay while they fade.
  await wrapper.setProps({ open: false });
  await nextTick();
  expect(scrim.isConnected).toBe(true);
  const down = new Event("pointerdown", { bubbles: true, cancelable: true });
  scrim.dispatchEvent(down);
  scrim.dispatchEvent(new Event("touchstart", { bubbles: true }));
  scrim.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await nextTick();
  expect(down.defaultPrevented).toBe(true);
  expect(heard).toEqual([]);
  expect(wrapper.emitted("update:open")).toEqual([[true]]);
});

it("follows the provider's selection on the panel", async () => {
  const off = mount(J3Provider, { props: { selectable: false }, slots: { default: () => h(J3Popover, { label: "Hint", open: true }, () => "Text") } });
  await nextTick();
  expect(off.get(".j3-popover-panel").attributes("data-j3-selectable")).toBe("false");
  const on = mount(J3Popover, { props: { label: "Hint", open: true, selectable: "all" } });
  await nextTick();
  expect(on.get(".j3-popover-panel").attributes("data-j3-selectable")).toBe("all");
});

it("renders on the server: a closed trigger with no panel, and an open one with a manual popover panel", async () => {
  const closed = await renderToString(createSSRApp({ render: () => h(J3Popover, { label: "Shipment" }, () => "Text") }));
  expect(closed).toMatch(/^<div class="j3-popover" data-j3-cmp="J3Popover"><div class="j3-popover-trigger"><!--\[--><button type="button" class="j3-button j3-button--secondary" data-j3-selectable="false" aria-expanded="false" aria-controls="[^"]+"><span class="j3-button-label"><!--\[-->Shipment<svg class="j3-popover-chevron"[^>]*>.*<\/svg><!--\]--><\/span><\/button><!--\]--><\/div><!--v-if--><\/div>$/);
  const shown = await renderToString(createSSRApp({ render: () => h(J3Popover, { label: "Shipment", open: true }, () => "Text") }));
  expect(shown).toMatch(/<div id="([^"]+)" popover="manual" class="j3-popover-panel" role="group" aria-label="Shipment" tabindex="-1" data-j3-selectable="true">/);
  expect(shown).toContain("Text");
});

it("draws the overlay look from v5 roles only", () => {
  const css = readUiStyles();
  const start = css.indexOf(".j3-popover > .j3-popover-panel {");
  expect(start).toBeGreaterThan(-1);
  const block = css.slice(start, css.indexOf("}", start));
  expect(block).toContain("border: var(--v5-size-hair) solid var(--color-v5-control);");
  expect(block).toContain("background: var(--color-v5-canvas);");
  expect(block).toContain("color: var(--color-v5-text);");
  expect(block).toContain("padding: 8px;");
  expect(block).toContain("border-radius: 0;");
  expect(block).toContain("box-shadow: none;");
  expect(block).toContain(`max-width: min(${POPUP_MAX_WIDTH}px, calc(100vw - ${2 * POPUP_MARGIN}px));`);
  expect(css).toMatch(/\.j3-popover-panel \.j3-checkbox > \.j3-checkbox-control \{\s*padding: var\(--v5-size-space-4\) var\(--v5-size-space-8\);/);
  // Sharp at zoom 1.25 and 1.5 in every popover, while the wheel still goes on to the page (#586).
  expect(css).toContain(".j3-popover > .j3-popover-panel > .j3-scroll-area > .j3-scroll-area-viewport { overscroll-behavior-x: contain; }");
  expect(css).toContain(".j3-popover > .j3-popover-trigger [data-j3-join] { border-color: var(--color-v5-control) !important; }");
  expect(css).toContain(".j3-popover > .j3-popover-panel[data-sheet]::backdrop { background: var(--color-v5-backdrop); }");
  expect(css).toContain(".j3-popover :hover:not(:disabled) > .j3-button-label > .j3-popover-chevron { color: var(--color-v5-bright); }");
  expect(css).toContain('.j3-popover [aria-expanded="true"]:not(:disabled) > .j3-button-label > .j3-popover-chevron { color: var(--color-v5-active); }');
  expect(css).not.toContain(":disabled > .j3-popover-chevron");
  expect(css).not.toContain(":disabled > .j3-button-label > .j3-popover-chevron");
  expect(css).toContain(".j3-popover > .j3-popover-panel[data-sheet] { translate: none !important; }");
  expect(css.slice(css.indexOf("/* J3Popover:"))).not.toMatch(/#[0-9a-f]{3,8}\b/i);
});

it("keeps its trigger's chevron state styling inside a J3ButtonGroup (#430 review a5)", async () => {
  // A popover is not a joined-row member: its trigger's chevron stays directly inside .j3-button-label,
  // beside the label text, where the hover, open and rotation selectors match, and buttons in its panel
  // get no grouped text box either.
  const row = mount(J3ButtonGroup, {
    props: { label: "Row" },
    slots: { default: () => [h(J3Button, null, () => "Save"), h(J3Popover, { label: "More", open: true }, () => h(J3Button, null, () => "Inside"))] },
    attachTo: document.body,
  });
  await nextTick();
  const chevron = row.get(".j3-popover-chevron").element;
  expect(chevron.parentElement?.classList.contains("j3-button-label")).toBe(true);
  expect(chevron.matches('.j3-popover [aria-expanded="true"] > .j3-button-label > .j3-popover-chevron')).toBe(true);
  const trigger = chevron.closest("button");
  expect(trigger?.querySelector(".j3-button-text")).toBeNull();
  const inside = [...document.querySelectorAll(".j3-popover-panel button")];
  expect(inside.length).toBe(1);
  expect(inside[0].querySelector(".j3-button-text")).toBeNull();
  const member = row.findAll("button").find(button => button.text() === "Save");
  expect(member?.find(".j3-button-label > .j3-button-text").exists()).toBe(true);
  row.unmount();
});

// The docs draw an open panel in place, under its trigger (A357).
const inSpecimen = (children: () => VNodeChild) => defineComponent({
  setup() {
    provide("j3-specimen", true);
    return () => h(J3Provider, null, children);
  },
});
const openPanels = () => [
  h(J3Popover, { label: "Filters", open: true }, () => "Last checked at 14:00"),
  h(J3Menu, { label: "File", items: [{ label: "Rename" }], open: true }),
  h(J3Select, { label: "Workspace", options: ["1: terminal", "2: editor"], modelValue: "2: editor", open: true }),
  h(J3Multiselect, { label: "Topics", options: ["Releases", "Guides"], modelValue: ["Guides"], open: true }),
  h(J3DatePicker, { label: "Release date", modelValue: "2031-03-12" }),
  h(J3TimePicker, { label: "End time", modelValue: "14:30" }),
];

it("draws open panels in place in the docs' specimen mode, in the server HTML too", async () => {
  const html = await renderToString(createSSRApp(inSpecimen(openPanels)));
  expect(html.match(/class="j3-popover-panel"/g)).toHaveLength(6);
  for (const text of ["Last checked at 14:00", "Rename", "1: terminal", "Releases", "March 2031", "j3-time-pop"]) expect(html).toContain(text);
  expect(html).not.toContain('popover="manual"');
  expect(html).not.toContain("j3-popover-scrim");
});

it("keeps specimen panels out of the top layer, without focus, placement or sheet, on a phone too", async () => {
  for (const touch of [false, true]) {
    coarse = touch;
    const before = document.body.appendChild(document.createElement("button"));
    before.focus();
    const wrapper = mount(inSpecimen(openPanels), { attachTo: document.body });
    await nextTick();
    await nextTick();
    expect(open.size).toBe(0);
    expect(document.activeElement).toBe(before);
    const panels = wrapper.findAll<HTMLElement>(".j3-popover-panel");
    expect(panels).toHaveLength(6);
    for (const panel of panels) {
      expect(panel.attributes("popover")).toBeUndefined();
      expect(panel.attributes("data-sheet")).toBeUndefined();
      expect(panel.element.style.left + panel.element.style.top).toBe("");
    }
    // Escape and a press outside dismiss live popups only.
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    document.body.dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true }));
    await nextTick();
    expect(wrapper.findAll(".j3-popover-panel")).toHaveLength(6);
    wrapper.unmount();
    before.remove();
  }
});

it("leaves a popup that is not open closed in specimen mode, and live pickers closed outside it", async () => {
  const closed = mount(inSpecimen(() => [
    h(J3Popover, { label: "Filters" }, () => "Hidden"),
    h(J3Menu, { label: "File", items: [{ label: "Rename" }] }),
    h(J3Select, { label: "Workspace", options: ["1: terminal"] }),
    h(J3DatePicker, { label: "Release date", disabled: true }),
    h(J3TimePicker, { label: "End time", disabled: true }),
  ]), { attachTo: document.body });
  await nextTick();
  expect(closed.find(".j3-popover-panel").exists()).toBe(false);
  expect(closed.find(".j3-popover--inline").exists()).toBe(false);
  closed.unmount();
  const live = mount(() => [h(J3DatePicker, { label: "Release date" }), h(J3TimePicker, { label: "End time" })], { attachTo: document.body });
  await nextTick();
  expect(live.find(".j3-popover-panel").exists()).toBe(false);
  live.unmount();
});
