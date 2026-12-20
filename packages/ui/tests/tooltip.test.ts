import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { J3Provider, J3Tooltip } from "../src/index";
import { TOOLTIP_DELAY, TOOLTIP_GAP, TOOLTIP_MAX_WIDTH, tooltipMaxWidth, tooltipPlace } from "../src/metadata/tooltip";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const view = { x: 0, y: 0, width: 800, height: 600 };
const rect = (top: number, left: number, height = 24, width = 80) => ({ top, left, height, bottom: top + height, right: left + width });

// Happy DOM has no popover API; this records what the component asks of it.
let open: Set<Element>;
beforeEach(() => {
  open = new Set();
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return open.has(this);
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { open.add(this); },
    hidePopover(this: HTMLElement) { open.delete(this); },
  });
  // Nor any layout: the trigger sits at (300, 200) in an 800 x 600 viewport and the tip is 120 x 26.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.getAttribute("role") === "tooltip" ? { ...rect(0, 0, 26, 120) } : rect(200, 300);
    return { ...r, x: r.left, y: r.top, width: r.right - r.left, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

const mountTip = (props: Record<string, unknown> = { text: "Copy the digest" }) =>
  mount(J3Tooltip, { props, slots: { default: () => h("button", { type: "button", "aria-describedby": "kept" }, "Copy") }, attachTo: document.body });

it("places the tooltip 8 px above the trigger, centred, and below it when above does not fit", () => {
  expect(tooltipPlace(rect(200, 300), { width: 120, height: 26 }, view)).toEqual({ left: 280, top: 200 - TOOLTIP_GAP - 26 });
  expect(tooltipPlace(rect(20, 300), { width: 120, height: 26 }, view)).toEqual({ left: 280, top: 20 + 24 + TOOLTIP_GAP });
});

it("keeps the tooltip 8 px inside the visible viewport and hides it when the trigger is off screen or neither side fits", () => {
  expect(tooltipPlace(rect(200, 0, 24, 20), { width: 200, height: 26 }, view)?.left).toBe(8);
  expect(tooltipPlace(rect(200, 780, 24, 20), { width: 200, height: 26 }, view)?.left).toBe(800 - 8 - 200);
  // The visual viewport's offset moves the edges (pinch zoom).
  expect(tooltipPlace(rect(300, 100, 24, 20), { width: 200, height: 26 }, { x: 100, y: 50, width: 400, height: 500 })?.left).toBe(108);
  expect(tooltipPlace(rect(-40, 300), { width: 120, height: 26 }, view)).toBeNull();
  expect(tooltipPlace(rect(620, 300), { width: 120, height: 26 }, view)).toBeNull();
  expect(tooltipPlace({ ...rect(200, 300), height: 0, bottom: 200 }, { width: 120, height: 26 }, view)).toBeNull();
  expect(tooltipPlace(rect(20, 300, 560), { width: 120, height: 26 }, view)).toBeNull();
});

it("on a touch screen grows the gap so the hint clears a 44 px touch target", () => {
  expect(tooltipPlace(rect(200, 300, 24), { width: 120, height: 26 }, view, true)?.top).toBe(200 - TOOLTIP_GAP - 10 - 26);
  expect(tooltipPlace(rect(200, 300, 48), { width: 120, height: 26 }, view, true)?.top).toBe(200 - TOOLTIP_GAP - 26);
});

it("is at most 320 px wide, less 8 px margins on a narrow viewport", () => {
  expect(TOOLTIP_MAX_WIDTH).toBe(320);
  expect(tooltipMaxWidth(view)).toBe(320);
  expect(tooltipMaxWidth({ ...view, width: 300 })).toBe(284);
});

it("renders the trigger and a hidden manual popover with role tooltip, and the shortcut as a key cap", () => {
  const wrapper = mountTip({ text: "Search", shortcut: "/" });
  expect(wrapper.classes()).toEqual(["j3-tooltip"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Tooltip");
  const tip = wrapper.get("[role=tooltip]");
  expect(tip.attributes("popover")).toBe("manual");
  expect(tip.classes()).toContain("j3-tooltip-tip");
  expect(tip.get("kbd.j3-kbd").text()).toBe("/");
  expect(tip.text()).toBe("Search /");
  expect(open.size).toBe(0);
  expect(wrapper.get("button").attributes("aria-describedby")).toBe("kept");
});

it("shows at once on focus, describes the trigger while shown and restores its own description when hidden", async () => {
  const wrapper = mountTip();
  const button = wrapper.get("button");
  const tip = wrapper.get("[role=tooltip]");
  await button.trigger("focusin");
  expect(open.has(tip.element)).toBe(true);
  expect(button.attributes("aria-describedby")).toBe(`kept ${tip.attributes("id")}`);
  await button.trigger("focusout");
  expect(open.size).toBe(0);
  expect(button.attributes("aria-describedby")).toBe("kept");
});

it("waits 500 ms on hover, never shows when the pointer leaves first, and ignores touch hover", async () => {
  vi.useFakeTimers();
  const wrapper = mountTip();
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(TOOLTIP_DELAY - 1);
  expect(open.size).toBe(0);
  await wrapper.trigger("pointerleave");
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect(open.size).toBe(0);
  await wrapper.trigger("pointerenter", { pointerType: "touch" });
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect(open.size).toBe(0);
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect(open.size).toBe(1);
});

it("hides on Escape, and open holds it shown through blur and leave until it turns off", async () => {
  const wrapper = mountTip({ text: "Copied", open: true });
  await nextTick();
  expect(open.size).toBe(1);
  await wrapper.get("button").trigger("focusout");
  await wrapper.trigger("pointerleave");
  expect(open.size).toBe(1);
  await wrapper.setProps({ open: false });
  expect(open.size).toBe(0);
  await wrapper.get("button").trigger("focusin");
  await wrapper.get("button").trigger("keydown", { key: "Escape" });
  expect(open.size).toBe(0);
});

it("Escape pressed during the hover delay cancels the pending show without spending the key", async () => {
  vi.useFakeTimers();
  const wrapper = mountTip();
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(TOOLTIP_DELAY - 100);
  const key = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  document.body.dispatchEvent(key);
  expect(key.defaultPrevented).toBe(false);
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect(open.size).toBe(0);
  // Hovering again starts a fresh delay that shows it.
  await wrapper.trigger("pointerleave");
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect(open.size).toBe(1);
  wrapper.unmount();
});

it("an Escape while composing text leaves the hover delay running, and every exit removes the delay's key listener", async () => {
  vi.useFakeTimers();
  const added = vi.spyOn(document, "addEventListener");
  const removed = vi.spyOn(document, "removeEventListener");
  // The keydown listeners still attached, replayed in call order: removing one never added is a no-op.
  const listeners = () => {
    const calls = [
      ...added.mock.calls.map((call, index) => ({ order: added.mock.invocationCallOrder[index], call, add: true })),
      ...removed.mock.calls.map((call, index) => ({ order: removed.mock.invocationCallOrder[index], call, add: false })),
    ].filter(({ call }) => call[0] === "keydown").sort((x, y) => x.order - y.order);
    const live = new Set<unknown>();
    for (const { call, add } of calls) add ? live.add(call[1]) : live.delete(call[1]);
    return live.size;
  };
  const wrapper = mountTip();
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, isComposing: true }));
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect(open.size).toBe(1);
  await wrapper.trigger("pointerleave");
  expect(listeners()).toBe(0);
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  await wrapper.trigger("pointerleave");
  expect(listeners()).toBe(0);
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  wrapper.unmount();
  expect(listeners()).toBe(0);
});

it("a hover timer still pending when the tooltip unmounts never shows it", async () => {
  vi.useFakeTimers();
  const wrapper = mountTip();
  await wrapper.trigger("pointerenter", { pointerType: "mouse" });
  wrapper.unmount();
  vi.advanceTimersByTime(TOOLTIP_DELAY);
  expect(open.size).toBe(0);
});

it("hides on Escape pressed anywhere while shown, and on a press outside unless open holds it", async () => {
  const wrapper = mountTip();
  await wrapper.get("button").trigger("focusin");
  expect(open.size).toBe(1);
  // The Escape that hides it is spent, so a popover or dialog under it stays open; once hidden it lets Escape pass.
  const first = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  document.body.dispatchEvent(first);
  expect(open.size).toBe(0);
  expect(first.defaultPrevented).toBe(true);
  const second = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  document.body.dispatchEvent(second);
  expect(second.defaultPrevented).toBe(false);
  await wrapper.get("button").trigger("focusin");
  wrapper.element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  expect(open.size).toBe(1);
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  expect(open.size).toBe(0);
  await wrapper.setProps({ open: true });
  document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, composed: true }));
  expect(open.size).toBe(1);
});

it("shows a tip held open once its text arrives", async () => {
  const wrapper = mountTip({ text: "", open: true });
  await nextTick();
  expect(open.size).toBe(0);
  await wrapper.setProps({ text: "Saved" });
  expect(open.size).toBe(1);
});

it("never shows without text, hides when the text empties, and hides on unmount", async () => {
  const wrapper = mountTip({ text: "" });
  await wrapper.get("button").trigger("focusin");
  expect(open.size).toBe(0);
  await wrapper.setProps({ text: "Hint" });
  await wrapper.get("button").trigger("focusin");
  expect(open.size).toBe(1);
  await wrapper.setProps({ text: "" });
  expect(open.size).toBe(0);
  await wrapper.get("button").trigger("focusin");
  await wrapper.setProps({ text: "Hint" });
  await wrapper.get("button").trigger("focusin");
  wrapper.unmount();
  expect(open.size).toBe(0);
});

it("follows the provider's selection on the tip", () => {
  const off = mount(J3Provider, { props: { selectable: false }, slots: { default: () => h(J3Tooltip, { text: "Hint" }, () => "Go") } });
  expect(off.get("[role=tooltip]").attributes("data-j3-selectable")).toBe("false");
  const on = mount(J3Tooltip, { props: { text: "Hint", selectable: true } });
  expect(on.get("[role=tooltip]").attributes("data-j3-selectable")).toBe("true");
});

it("renders on the server with the tip as a hidden manual popover after the trigger", async () => {
  const html = await renderToString(createSSRApp({ render: () => h(J3Tooltip, { text: "Hint" }, () => h("button", "Go")) }));
  expect(html).toMatch(/^<span class="j3-tooltip" data-j3-cmp="J3Tooltip"><!--\[--><button>Go<\/button><!--\]--><span id="[^"]+" role="tooltip" popover="manual" class="j3-tooltip-tip" data-j3-selectable="true">Hint<!--v-if--><\/span><\/span>$/);
});

it("draws the overlay look from v5 roles only", () => {
  const css = readFileSync(path.join(pkgRoot, "src/styles/index.css"), "utf8");
  const start = css.indexOf(".j3-tooltip > .j3-tooltip-tip {");
  expect(start).toBeGreaterThan(-1);
  const block = css.slice(start, css.indexOf("}", start));
  expect(block).toContain("border: var(--v5-size-hair) solid var(--color-v5-control);");
  expect(block).toContain("background: var(--color-v5-canvas);");
  expect(block).toContain("color: var(--color-v5-heading);");
  expect(block).toContain("padding: 4px 8px;");
  expect(block).toContain("font-size: 0.7500000625rem;"); // D-061: 0.923077rem * 0.8125
  expect(block).toContain("line-height: 0.9999998125rem;"); // D-061: 1.230769rem * 0.8125
  for (const reset of ["font-weight: 400;", "font-style: normal;", "letter-spacing: normal;", "text-transform: none;"]) expect(block).toContain(reset);
  expect(block).toContain(`max-width: min(${TOOLTIP_MAX_WIDTH}px, calc(100vw - ${2 * TOOLTIP_GAP}px));`);
  expect(block).toContain("box-shadow: none;");
  expect(block).toContain("pointer-events: none;");
  expect(block).not.toMatch(/#[0-9a-f]{3,8}\b/i);
});
