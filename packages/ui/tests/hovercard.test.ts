import { readUiStyles } from "./helpers/styles";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { parseFragment } from "parse5";
import { createSSRApp, defineComponent, h, KeepAlive, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from "vitest";
import { J3Dialog, J3HoverCard, J3Popover, J3Provider } from "../src/index";
import { focusRings } from "../src/metadata/focus";
import {
  HOVERCARD_DELAY,
  HOVERCARD_GAP,
  HOVERCARD_GRACE,
  HOVERCARD_MARGIN,
  HOVERCARD_MIN_WIDTH,
  hoverCardPlace,
} from "../src/metadata/hovercard";

const view = { x: 0, y: 0, width: 1000, height: 700 };
const rect = (top: number, left: number, height = 20, width = 80) => ({
  top,
  left,
  height,
  width,
  bottom: top + height,
  right: left + width,
});

// Happy DOM has no popover API; record what the component asks of it.
let openPopovers: Set<Element>;
let coarse = false;
beforeEach(() => {
  openPopovers = new Set();
  coarse = false;
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return openPopovers.has(this);
    if (selector === ":focus-visible") return false;
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { openPopovers.add(this); },
    hidePopover(this: HTMLElement) { openPopovers.delete(this); },
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("coarse") && coarse,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-hovercard") ? rect(0, 0, 110, 260) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(700);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

const cardSlot = ({ close }: { close: () => void }) => [
  h("strong", "color.accent"),
  h("p", "#f73f35 · primary action and open arrows"),
  h("a", { href: "#tokens", class: "hc-open" }, "Open token"),
  h("button", { type: "button", class: "hc-close", onClick: close }, "Dismiss"),
];

const mountCard = (
  props: Record<string, unknown> = { label: "Token accent" },
  slots: Record<string, unknown> = {
    default: () => h("a", { href: "#tokens", class: "trigger-link" }, "--accent"),
    card: cardSlot,
  },
) => mount(J3HoverCard, { props, slots: slots as never, attachTo: document.body });

const panelOf = () => document.querySelector<HTMLElement>(".j3-hovercard");

it("anchors 6 px below trigger when it fits, flips 6 px above when below overflows, clamps to 8 px margins, and returns null off-screen", () => {
  expect(hoverCardPlace(rect(200, 300), { width: 260, height: 110 }, view)).toEqual({
    side: "below",
    left: 300,
    top: 200 + 20 + HOVERCARD_GAP,
    maxHeight: 700 - HOVERCARD_MARGIN - (200 + 20 + HOVERCARD_GAP),
  });
  // Below overflows (640 + 20 + 6 + 110 = 776 > 692); above fits (640 - 6 - 110 = 524 >= 8).
  expect(hoverCardPlace(rect(640, 300), { width: 260, height: 110 }, view)).toEqual({
    side: "above",
    left: 300,
    top: 640 - HOVERCARD_GAP - 110,
    maxHeight: 640 - HOVERCARD_GAP - HOVERCARD_MARGIN,
  });
  // Horizontal clamping to 8 px margins.
  expect(hoverCardPlace(rect(200, 920), { width: 260, height: 110 }, view)?.left).toBe(1000 - HOVERCARD_MARGIN - 260);
  expect(hoverCardPlace(rect(200, -10), { width: 260, height: 110 }, view)?.left).toBe(HOVERCARD_MARGIN);
  // Off-screen returns null.
  expect(hoverCardPlace(rect(-30, 300), { width: 260, height: 110 }, view)).toBeNull();
  expect(hoverCardPlace(rect(720, 300), { width: 260, height: 110 }, view)).toBeNull();
  expect(hoverCardPlace(rect(200, 300, 0), { width: 260, height: 110 }, view)).toBeNull();
  expect(HOVERCARD_DELAY).toBe(300);
  expect(HOVERCARD_GRACE).toBe(150);
  expect(HOVERCARD_MARGIN).toBe(8);
  expect(HOVERCARD_GAP).toBe(6);
  expect(HOVERCARD_MIN_WIDTH).toBe(200);
});

it("is closed by default with valid ARIA and no invalid attributes on roleless trigger span", () => {
  const wrapper = mountCard();
  expect(wrapper.classes()).toContain("j3-hovercard-wrap");
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3HoverCard");
  const triggerSpan = wrapper.get(".j3-hovercard-trigger");
  expect(triggerSpan.attributes("aria-expanded")).toBeUndefined();
  expect(triggerSpan.attributes("aria-describedby")).toBeUndefined();
  expect(wrapper.get("a.trigger-link").attributes("aria-describedby")).toBeUndefined();
  expect(panelOf()).toBeNull();
});

it("opens after 300 ms hover delay, cancels on early leave or Escape, bridges into card, and closes after 150 ms leave", async () => {
  vi.useFakeTimers();
  const wrapper = mountCard();
  const link = wrapper.get("a.trigger-link");

  // Early leave cancels opening.
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(HOVERCARD_DELAY - 50);
  expect(panelOf()).toBeNull();
  await wrapper.trigger("pointerleave", { pointerType: "mouse" });
  vi.advanceTimersByTime(HOVERCARD_DELAY + 50);
  expect(panelOf()).toBeNull();

  // Escape during pending delay cancels opening without consuming Escape.
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(100);
  const escPending = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  document.body.dispatchEvent(escPending);
  expect(escPending.defaultPrevented).toBe(false);
  vi.advanceTimersByTime(HOVERCARD_DELAY);
  expect(panelOf()).toBeNull();

  // Full 300 ms hover opens dialog and attaches aria-describedby on trigger anchor.
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(HOVERCARD_DELAY);
  await nextTick();
  const panel = panelOf()!;
  expect(panel).not.toBeNull();
  expect(openPopovers.has(panel)).toBe(true);
  expect(panel.getAttribute("popover")).toBe("manual");
  expect(panel.getAttribute("role")).toBe("dialog");
  expect(panel.getAttribute("aria-label")).toBe("Token accent");
  expect(link.attributes("aria-describedby")).toBe(panel.id);
  expect(wrapper.emitted("update:open")).toEqual([[true]]);

  // Leaving trigger starts 150 ms grace; entering card cancels close.
  await wrapper.trigger("pointerleave", { pointerType: "mouse" });
  vi.advanceTimersByTime(100);
  expect(panelOf()).not.toBeNull();
  panel.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  vi.advanceTimersByTime(300);
  expect(panelOf()).not.toBeNull();

  // Leaving card closes after 150 ms and cleans up aria-describedby.
  panel.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
  vi.advanceTimersByTime(HOVERCARD_GRACE - 10);
  expect(panelOf()).not.toBeNull();
  vi.advanceTimersByTime(20);
  await nextTick();
  expect(panelOf()).toBeNull();
  expect(link.attributes("aria-describedby")).toBeUndefined();
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
});

it("opens immediately on keyboard focus, closes on Escape restoring focus without reopening, and stops Escape propagation", async () => {
  const wrapper = mountCard();
  const link = wrapper.get("a.trigger-link").element as HTMLElement;
  link.focus();
  await wrapper.get("a.trigger-link").trigger("focusin");
  await nextTick();
  expect(panelOf()).not.toBeNull();

  // Outer listener should NOT see Escape when focus is inside trigger/card.
  const outerEsc = vi.fn();
  document.body.addEventListener("keydown", outerEsc);
  const esc = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  link.dispatchEvent(esc);
  await nextTick();
  document.body.removeEventListener("keydown", outerEsc);

  expect(panelOf()).toBeNull();
  expect(outerEsc).not.toHaveBeenCalled();
  expect(document.activeElement).toBe(link);
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
});

it("pins on tap (coarse pointer or non-mouse tap), prevents navigation, persists on leave/blur/scroll, and closes on Close/outside/link", async () => {
  // Fake only setTimeout/clearTimeout so performance.now stays aligned with Happy DOM event timestamps.
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  coarse = true;
  const wrapper = mountCard();
  const link = wrapper.get("a.trigger-link").element as HTMLElement;

  // Tap on closed trigger prevents default & propagation, opens pinned bottom sheet.
  link.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  const click = new MouseEvent("click", { bubbles: true, cancelable: true });
  const parentClick = vi.fn();
  document.body.addEventListener("click", parentClick);
  link.dispatchEvent(click);
  document.body.removeEventListener("click", parentClick);
  await nextTick();
  await nextTick();

  expect(click.defaultPrevented).toBe(true);
  expect(parentClick).not.toHaveBeenCalled();
  const panel = panelOf()!;
  expect(panel).not.toBeNull();
  expect(panel.hasAttribute("data-sheet")).toBe(true);
  expect(panel.querySelector(".j3-hovercard-sheet-head strong")?.textContent).toBe("Token accent");
  const closeBtn = panel.querySelector<HTMLButtonElement>(".j3-hovercard-close")!;
  expect(closeBtn).not.toBeNull();
  expect(closeBtn.getAttribute("aria-label")).toBe("Close");
  expect(document.activeElement).toBe(closeBtn);

  // Persists across pointer leave, blur/focusout to nothing, and scroll.
  await wrapper.trigger("pointerleave", { pointerType: "mouse" });
  panel.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
  window.dispatchEvent(new Event("scroll"));
  vi.advanceTimersByTime(1200);
  await nextTick();
  expect(panelOf()).not.toBeNull();

  // Close button dismisses and restores focus to trigger without reopening.
  closeBtn.click();
  await nextTick();
  expect(panelOf()).toBeNull();
  expect(document.activeElement).toBe(link);

  // Reopen via tap, then outside pointerdown dismisses.
  link.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await nextTick();
  expect(panelOf()).not.toBeNull();
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  await nextTick();
  expect(panelOf()).toBeNull();

  // Reopen via tap, then clicking a[href] inside card dismisses.
  link.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await nextTick();
  const innerLink = panelOf()!.querySelector<HTMLAnchorElement>("a.hc-open")!;
  innerLink.click();
  await nextTick();
  expect(panelOf()).toBeNull();
});

it("keeps only one J3HoverCard open across the document at a time", async () => {
  const first = mountCard({ label: "First" });
  const second = mountCard({ label: "Second" });

  await first.get("a.trigger-link").trigger("focusin");
  await nextTick();
  expect(document.querySelectorAll(".j3-hovercard")).toHaveLength(1);
  expect(panelOf()!.getAttribute("aria-label")).toBe("First");

  await second.get("a.trigger-link").trigger("focusin");
  await nextTick();
  expect(document.querySelectorAll(".j3-hovercard")).toHaveLength(1);
  expect(panelOf()!.getAttribute("aria-label")).toBe("Second");
  expect(first.emitted("update:open")).toEqual([[true], [false]]);
  expect(second.emitted("update:open")).toEqual([[true]]);

  first.unmount();
  second.unmount();
});

it("supports controlled v-model:open, exposed show()/hide(), disabled, KeepAlive deactivation, and selectable", async () => {
  const state = ref(false);
  const cardRef = ref<{ show: () => void; hide: () => void } | null>(null);
  const Host = defineComponent(() => () => h(J3Provider, { selectable: false }, () =>
    h(J3HoverCard, {
      ref: cardRef,
      label: "Controlled",
      open: state.value,
      "onUpdate:open": (v: boolean) => { state.value = v; },
    }, {
      default: () => h("button", { type: "button" }, "Trigger"),
      card: cardSlot,
    }),
  ));
  const wrapper = mount(Host, { attachTo: document.body });
  expect(panelOf()).toBeNull();

  cardRef.value!.show();
  await nextTick();
  expect(state.value).toBe(true);
  expect(panelOf()).not.toBeNull();
  expect(panelOf()!.getAttribute("data-j3-selectable")).toBe("false");

  cardRef.value!.hide();
  await nextTick();
  expect(state.value).toBe(false);
  expect(panelOf()).toBeNull();
  wrapper.unmount();

  // Disabled blocks opening and closes an open card.
  const disabledCard = mountCard({ label: "Locked", disabled: true });
  await disabledCard.get("a.trigger-link").trigger("focusin");
  await nextTick();
  expect(panelOf()).toBeNull();
  await disabledCard.setProps({ disabled: false });
  await disabledCard.get("a.trigger-link").trigger("focusin");
  await nextTick();
  expect(panelOf()).not.toBeNull();
  await disabledCard.setProps({ disabled: true });
  await nextTick();
  expect(panelOf()).toBeNull();
  disabledCard.unmount();

  // KeepAlive deactivation closes open card.
  const shown = ref(true);
  const Page = defineComponent({
    name: "Page",
    setup: () => () => h(J3HoverCard, { label: "Kept" }, {
      default: () => h("a", { href: "#a" }, "Link"),
      card: cardSlot,
    }),
  });
  const Other = defineComponent({ name: "Other", setup: () => () => h("p", "Other") });
  const ka = mount(() => h(KeepAlive, null, [shown.value ? h(Page) : h(Other)]), { attachTo: document.body });
  await ka.get("a").trigger("focusin");
  await nextTick();
  expect(panelOf()).not.toBeNull();
  shown.value = false;
  await nextTick();
  expect(panelOf()).toBeNull();
  ka.unmount();
});

it("renders cleanly on the server with sheet false for hydration parity", async () => {
  const closed = await renderToString(createSSRApp({
    render: () => h(J3HoverCard, { label: "Token accent" }, {
      default: () => h("a", { href: "#tokens" }, "--accent"),
      card: () => h("p", "Accent colour"),
    }),
  }));
  expect(closed).toContain('class="j3-hovercard-wrap"');
  expect(closed).toContain('data-j3-cmp="J3HoverCard"');
  expect(closed).not.toContain('role="dialog"');
  expect(closed).not.toContain("aria-expanded");

  const opened = await renderToString(createSSRApp({
    render: () => h(J3HoverCard, { open: true }, {
      default: () => h("a", { href: "#tokens" }, "--accent"),
      card: () => h("p", "Accent colour"),
    }),
  }));
  expect(opened).toContain('popover="manual"');
  expect(opened).toContain('role="dialog"');
  expect(opened).toContain('aria-label="Details"');
  expect(opened).not.toContain("data-sheet");
  expect(opened).not.toContain("j3-hovercard-sheet-head");
});

it("uses v5 colour tokens and disables motion under both media query and provider", () => {
  const css = readUiStyles();
  const start = css.indexOf(".j3-hovercard {");
  expect(start).toBeGreaterThan(-1);
  const slice = css.slice(css.indexOf("/* J3HoverCard:"));
  expect(slice).toContain("var(--color-v5-canvas)");
  expect(slice).toContain("var(--color-v5-active)");
  expect(slice).toContain("var(--color-v5-control)");
  expect(slice).toContain("var(--color-v5-backdrop)");
  expect(slice).toContain("var(--v5-motion-motion-regular)");
  expect(slice).toContain("var(--v5-motion-motion-fast)");
  expect(slice).toContain("@media (prefers-reduced-motion: reduce)");
  expect(slice).toContain(':where(.j3-provider[data-j3-motion="reduce"])');
});

const key = (name: string) => new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
const tap = (el: HTMLElement) => {
  el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  const click = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
  el.dispatchEvent(click);
  return click;
};
const leave = (el: Element) => el.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
const enter = (el: Element) => el.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
const wait = async (ms: number) => {
  vi.advanceTimersByTime(ms);
  await nextTick();
};

it("stays open while focus is inside after the pointer leaves, and closes once focus leaves too (D-054)", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const wrapper = mountCard();
  enter(wrapper.element);
  await wait(HOVERCARD_DELAY);
  const action = panelOf()!.querySelector<HTMLElement>(".hc-close")!;
  enter(panelOf()!);
  action.focus();
  leave(panelOf()!);
  leave(wrapper.element);
  await wait(HOVERCARD_GRACE * 4);
  expect(panelOf()).not.toBeNull();
  expect(document.activeElement).toBe(action);

  action.blur();
  await wait(HOVERCARD_GRACE + 10);
  expect(panelOf()).toBeNull();
});

it("stays open while the pointer is over the trigger or card after focus leaves, and closes once the pointer leaves too (D-054)", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const wrapper = mountCard();
  const link = wrapper.get("a.trigger-link").element as HTMLElement;
  link.focus();
  await nextTick();
  enter(wrapper.element);
  enter(panelOf()!);
  link.blur();
  await wait(HOVERCARD_GRACE * 4);
  expect(panelOf()).not.toBeNull();

  // From the card straight onto the trigger: the wrapper never sees the pointer leave.
  leave(panelOf()!);
  await wait(HOVERCARD_GRACE * 4);
  expect(panelOf()).not.toBeNull();

  leave(wrapper.element);
  await wait(HOVERCARD_GRACE + 10);
  expect(panelOf()).toBeNull();
});

it("forgets a tap's pin when the open prop closes the card, so a card opened again by the prop closes on leave (#594)", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const open = ref(false);
  const wrapper = mount(defineComponent(() => () => h(J3HoverCard, {
    label: "Token accent", open: open.value, "onUpdate:open": (value: boolean) => { open.value = value; },
  }, {
    default: () => h("a", { href: "#tokens", class: "trigger-link" }, "--accent"),
    card: cardSlot,
  })), { attachTo: document.body });
  const link = wrapper.get("a.trigger-link").element;
  link.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  link.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await wait(0);
  enter(wrapper.element);
  leave(wrapper.element);
  await wait(HOVERCARD_GRACE + 10);
  expect(panelOf(), "a tapped card stays").not.toBeNull();

  open.value = false;
  await wait(0);
  expect(panelOf()).toBeNull();
  open.value = true;
  await wait(0);
  expect(panelOf()).not.toBeNull();
  enter(wrapper.element);
  leave(wrapper.element);
  await wait(HOVERCARD_GRACE + 10);
  expect(panelOf(), "the reopened card is not pinned").toBeNull();
});

it("takes Escape before the dialog that owns it when focus is on another control of that dialog", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const closed = vi.fn();
  const wrapper = mount(() => h(J3Dialog, { open: true, title: "Tokens", "onUpdate:open": closed }, () => [
    h("button", { type: "button", class: "other" }, "Other"),
    h(J3HoverCard, { label: "Token accent" }, { default: () => h("a", { href: "#tokens", class: "trigger-link" }, "--accent"), card: cardSlot }),
  ]), { attachTo: document.body });
  onTestFinished(() => wrapper.unmount());
  await nextTick();
  await nextTick();
  const other = document.querySelector<HTMLElement>(".other")!;
  other.focus();
  enter(document.querySelector(".j3-hovercard-wrap")!);
  await wait(HOVERCARD_DELAY);
  expect(panelOf()).not.toBeNull();

  other.dispatchEvent(key("Escape"));
  await nextTick();
  expect(closed).not.toHaveBeenCalled();
  expect(panelOf()).toBeNull();
  expect(document.activeElement).toBe(other);

  // The card is off the stack, so the next Escape is the dialog's.
  other.dispatchEvent(key("Escape"));
  await nextTick();
  expect(closed).toHaveBeenCalledWith(false);
});

it("leaves Escape to a popover open inside the card, then closes on the next one", async () => {
  const wrapper = mountCard({ label: "Token accent" }, {
    default: () => h("a", { href: "#tokens", class: "trigger-link" }, "--accent"),
    card: () => h(J3Popover, { label: "More" }, () => h("button", { type: "button", class: "inner" }, "Copy")),
  });
  (wrapper.get("a.trigger-link").element as HTMLElement).focus();
  await nextTick();
  panelOf()!.querySelector<HTMLElement>(".j3-popover-trigger button")!.click();
  await nextTick();
  await nextTick();
  const inner = document.querySelector<HTMLElement>(".inner")!;
  inner.focus();
  inner.dispatchEvent(key("Escape"));
  await nextTick();
  expect(panelOf()).not.toBeNull();
  expect(wrapper.findComponent(J3Popover).emitted("update:open")).toEqual([[true], [false]]);
  expect(wrapper.emitted("update:open")).toEqual([[true]]);

  panelOf()!.querySelector<HTMLElement>(".j3-popover-trigger button")!.dispatchEvent(key("Escape"));
  await nextTick();
  expect(wrapper.emitted("update:open")).toEqual([[true], [false]]);
});

it.each(["pointer", "focus"] as const)("pins a card already open by %s when a finger taps its trigger, and leaves card clicks alone", async (by) => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const wrapper = mountCard();
  const link = wrapper.get("a.trigger-link").element as HTMLElement;
  if (by === "pointer") enter(wrapper.element);
  else link.focus();
  await wait(HOVERCARD_DELAY);
  expect(panelOf()).not.toBeNull();

  // Twice: the tap that pins, and one more on the card it pinned.
  for (let i = 0; i < 2; i += 1) {
    expect(tap(link).defaultPrevented).toBe(true);
    leave(wrapper.element);
    link.blur();
    await wait(HOVERCARD_GRACE * 4);
    expect(panelOf()).not.toBeNull();
  }

  const inside = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
  const seen = vi.fn();
  const paragraph = panelOf()!.querySelector("p")!;
  paragraph.addEventListener("click", seen);
  paragraph.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  paragraph.dispatchEvent(inside);
  expect(seen).toHaveBeenCalledTimes(1);
  expect(inside.defaultPrevented).toBe(false);
  expect(panelOf()).not.toBeNull();
});

it("keeps the trigger's own action for a mouse click and for Enter while the card is open", async () => {
  const wrapper = mountCard();
  const link = wrapper.get("a.trigger-link").element as HTMLElement;
  link.focus();
  await nextTick();
  link.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "mouse" }));
  const mouse = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
  link.dispatchEvent(mouse);
  expect(mouse.defaultPrevented).toBe(false);

  // A finger that only scrolled from the trigger leaves no click behind; the Enter after it is not a tap.
  link.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch" }));
  link.dispatchEvent(key("Enter"));
  const enterClick = new MouseEvent("click", { bubbles: true, cancelable: true });
  link.dispatchEvent(enterClick);
  expect(enterClick.defaultPrevented).toBe(false);
});

it("hydrates an initially open card inside a paragraph without moving it out of the paragraph", async () => {
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  const warnings = vi.spyOn(console, "warn").mockImplementation(() => {});
  const Page = () => h("p", { class: "inline" }, [
    "Uses ",
    h(J3HoverCard, { label: "Token accent", open: true }, {
      default: () => h("a", { href: "#tokens" }, "--accent"),
      card: () => h("p", { class: "slotted" }, "Accent colour"),
    }),
    " here.",
  ]);
  const html = await renderToString(createSSRApp(Page));

  // The browser's own parsing rules (parse5): the paragraph is the only top-level node and holds the dialog.
  type Node = { nodeName: string; attrs?: { name: string; value: string }[]; childNodes?: Node[] };
  const fragment = parseFragment(html) as unknown as Node;
  const find = (node: Node, test: (n: Node) => boolean): Node | undefined =>
    test(node) ? node : node.childNodes?.map(child => find(child, test)).find(Boolean);
  expect(fragment.childNodes!.map(node => node.nodeName)).toEqual(["p"]);
  expect(find(fragment.childNodes![0]!, node => !!node.attrs?.some(a => a.name === "role" && a.value === "dialog"))).toBeDefined();

  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(Page);
  app.mount(host);
  await nextTick();
  await nextTick();
  expect([...errors.mock.calls, ...warnings.mock.calls].flat().filter(m => /hydrat/i.test(String(m)))).toEqual([]);
  expect(host.children).toHaveLength(1);
  expect(host.querySelectorAll(".j3-hovercard")).toHaveLength(1);
  expect(panelOf()!.closest("p.inline")).not.toBeNull();
  expect(openPopovers.has(panelOf()!)).toBe(true);
  expect(panelOf()!.querySelector(".slotted")?.textContent).toBe("Accent colour");
  app.unmount();
});

it("holds the page still under the phone sheet and never under the anchored card", async () => {
  const page = document.documentElement.style;
  const wrapper = mountCard();
  const link = wrapper.get("a.trigger-link").element as HTMLElement;
  link.focus();
  await nextTick();
  expect(panelOf()).not.toBeNull();
  expect(page.overflow).toBe("");
  link.dispatchEvent(key("Escape"));
  await nextTick();

  coarse = true;
  tap(link);
  await nextTick();
  await nextTick();
  expect(panelOf()!.hasAttribute("data-sheet")).toBe(true);
  expect(page.overflow).toBe("hidden");
  expect(document.body.style.overflow).toBe("hidden");
  panelOf()!.querySelector<HTMLElement>(".j3-hovercard-close")!.click();
  await nextTick();
  expect(page.overflow).toBe("");
  expect(document.body.style.overflow).toBe("");
});

it("lists the sheet's Close button and the scrolling viewport in the focus inventory", async () => {
  coarse = true;
  const wrapper = mountCard();
  tap(wrapper.get("a.trigger-link").element as HTMLElement);
  await nextTick();
  await nextTick();
  const rings = focusRings.J3HoverCard as readonly { selector: string; ring: unknown }[];
  expect(rings.map(({ ring }) => ring)).toEqual(["J3Button", "J3ScrollArea"]);
  const parts = rings.map(({ selector }) => [...wrapper.element.querySelectorAll(selector)]);
  expect(parts[0]).toEqual([panelOf()!.querySelector(".j3-hovercard-close")]);
  expect(parts[1]).toEqual([panelOf()!.querySelector(".j3-scroll-area-viewport")]);
});

it("glides to a sibling hover card immediately without re-waiting 300 ms, and resets glide on Escape (#1208)", async () => {
  vi.useFakeTimers();
  const first = mountCard({ label: "First" });
  const second = mountCard({ label: "Second" });

  // Open first after normal 300 ms delay.
  enter(first.element);
  vi.advanceTimersByTime(HOVERCARD_DELAY);
  await nextTick();
  expect(panelOf()?.getAttribute("aria-label")).toBe("First");

  // Leave first and immediately enter sibling: opens at 0 ms without waiting 300 ms.
  leave(first.element);
  enter(second.element);
  await nextTick();
  expect(panelOf()?.getAttribute("aria-label")).toBe("Second");

  // Escape dismisses second and resets glide so hovering first again waits the full 300 ms.
  document.body.dispatchEvent(key("Escape"));
  await nextTick();
  expect(panelOf()).toBeNull();

  enter(first.element);
  vi.advanceTimersByTime(HOVERCARD_DELAY - 1);
  await nextTick();
  expect(panelOf()).toBeNull();
  vi.advanceTimersByTime(1);
  await nextTick();
  expect(panelOf()?.getAttribute("aria-label")).toBe("First");

  first.unmount();
  second.unmount();
});
