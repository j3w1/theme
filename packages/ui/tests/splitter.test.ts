import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Provider, J3Splitter } from "../src/index";
import { SPLITTER, splitterClamp, splitterKey, splitterMetadata } from "../src/metadata/splitter";

afterEach(() => vi.restoreAllMocks());

const slots = { first: () => h("p", "Orders"), second: () => h("p", "Order 14") };

/** A splitter bound with v-model, so each emitted value flows back in as the next modelValue. */
const bound = (props: Record<string, unknown> = {}) => {
  const value = ref((props.modelValue as number | undefined) ?? 42);
  const wrapper = mount(() => h(J3Splitter, {
    ...props, modelValue: value.value, "onUpdate:modelValue": (next: number) => { value.value = next; },
  }, slots), { attachTo: document.body });
  return { wrapper, value, handle: () => wrapper.get('[role="separator"]') };
};

it("renders two panes around a focusable vertical separator with the v1.38 defaults", () => {
  const wrapper = mount(J3Splitter, { slots });
  const root = wrapper.element as HTMLElement;
  expect(root.tagName).toBe("DIV");
  expect(wrapper.classes()).toEqual(["j3-splitter"]);
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3Splitter");
  expect(wrapper.attributes("data-j3-selectable")).toBe("true");
  expect(root.style.getPropertyValue("--_j3-splitter-ratio")).toBe("42%");
  const children = [...root.children] as HTMLElement[];
  expect(children.map(child => child.className)).toEqual(["j3-splitter-pane", "j3-splitter-handle", "j3-splitter-pane"]);
  expect(children[0].textContent).toBe("Orders");
  expect(children[2].textContent).toBe("Order 14");
  const handle = wrapper.get('[role="separator"]');
  expect(handle.attributes()).toMatchObject({
    tabindex: "0", "aria-label": "Resize panels", "aria-orientation": "vertical",
    "aria-valuenow": "42", "aria-valuemin": "15", "aria-valuemax": "85",
  });
  expect(handle.classes()).toEqual(["j3-splitter-handle"]);
  expect(handle.text()).toBe("");
});

it("names the divider by label, follows min, max and the model, and marks stack", async () => {
  const wrapper = mount(J3Splitter, { props: { modelValue: 45, min: 25, max: 70, label: "Resize order list", stack: true }, slots });
  expect(wrapper.classes()).toEqual(["j3-splitter", "j3-splitter--stack"]);
  const handle = wrapper.get('[role="separator"]');
  expect(handle.attributes()).toMatchObject({ "aria-label": "Resize order list", "aria-valuenow": "45", "aria-valuemin": "25", "aria-valuemax": "70" });
  await wrapper.setProps({ modelValue: 60 });
  expect(handle.attributes("aria-valuenow")).toBe("60");
  expect((wrapper.element as HTMLElement).style.getPropertyValue("--_j3-splitter-ratio")).toBe("60%");
});

it("moves two points per arrow key and to the limits with Home and End, never past them", async () => {
  const { wrapper, value, handle } = bound({ modelValue: 40, min: 20, max: 44 });
  const press = async (key: string) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    handle().element.dispatchEvent(event);
    await nextTick();
    return event.defaultPrevented;
  };
  expect(await press("ArrowRight")).toBe(true);
  expect(value.value).toBe(42);
  await press("ArrowRight");
  await press("ArrowRight");
  expect(value.value).toBe(44);
  await press("ArrowLeft");
  expect(value.value).toBe(42);
  await press("Home");
  expect(value.value).toBe(20);
  await press("ArrowLeft");
  expect(value.value).toBe(20);
  await press("End");
  expect(value.value).toBe(44);
  expect(handle().attributes("aria-valuenow")).toBe("44");
  // Keys the divider does not use pass through untouched.
  for (const key of ["ArrowUp", "ArrowDown", "Enter", " ", "Tab", "PageUp"]) expect(await press(key)).toBe(false);
  expect(value.value).toBe(44);
  wrapper.unmount();
});

it("exposes the key map and the clamp as v1.38 defines them", () => {
  const at = { modelValue: 50, min: 15, max: 85 };
  expect(splitterKey("ArrowLeft", at)).toBe(48);
  expect(splitterKey("ArrowRight", at)).toBe(52);
  expect(splitterKey("Home", at)).toBe(15);
  expect(splitterKey("End", at)).toBe(85);
  expect(splitterKey("ArrowUp", at)).toBeUndefined();
  expect(splitterClamp(33.4, 15, 85)).toBe(33);
  expect(splitterClamp(33.5, 15, 85)).toBe(34);
  expect(splitterClamp(-10, 15, 85)).toBe(15);
  expect(splitterClamp(140, 15, 85)).toBe(85);
  expect(SPLITTER.step).toBe(2);
  expect(splitterMetadata.props.modelValue.default).toBe(42);
  expect(splitterMetadata.props.min.default).toBe(15);
  expect(splitterMetadata.props.max.default).toBe(85);
});

/** jsdom has no pointer capture and no layout: give the root a 400 px box and record captures. */
const drag = (wrapper: ReturnType<typeof mount>) => {
  const root = wrapper.element as HTMLElement;
  vi.spyOn(root, "getBoundingClientRect").mockReturnValue({ left: 100, top: 0, width: 400, height: 80, right: 500, bottom: 80, x: 100, y: 0, toJSON: () => ({}) } as DOMRect);
  const handle = wrapper.get('[role="separator"]').element as HTMLElement;
  const captured = new Set<number>();
  handle.setPointerCapture = id => { captured.add(id); };
  handle.releasePointerCapture = id => { captured.delete(id); };
  handle.hasPointerCapture = id => captured.has(id);
  const fire = (type: string, init: Record<string, unknown> = {}) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, ...init }) as PointerEvent;
    Object.defineProperty(event, "pointerId", { value: init.pointerId ?? 1 });
    handle.dispatchEvent(event);
  };
  return { handle, captured, fire };
};

it("drags the divider to the pointer's share of the width, kept within the limits, and commits on release", async () => {
  const { wrapper, value } = bound({ modelValue: 42, min: 15, max: 85 });
  const { handle, captured, fire } = drag(wrapper);
  fire("pointerdown", { clientX: 268 });
  await nextTick();
  expect(captured.has(1)).toBe(true);
  expect(handle.classList.contains("j3-splitter-handle--dragging")).toBe(true);
  fire("pointermove", { clientX: 300 });
  expect(value.value).toBe(50);
  fire("pointermove", { clientX: 301 });
  expect(value.value).toBe(50);
  // Another pointer's moves never steer this drag.
  fire("pointermove", { clientX: 400, pointerId: 2 });
  expect(value.value).toBe(50);
  fire("pointermove", { clientX: 900 });
  expect(value.value).toBe(85);
  fire("pointermove", { clientX: 0 });
  expect(value.value).toBe(15);
  fire("pointermove", { clientX: 340 });
  fire("pointerup", { clientX: 340 });
  await nextTick();
  expect(value.value).toBe(60);
  expect(captured.size).toBe(0);
  expect(handle.classList.contains("j3-splitter-handle--dragging")).toBe(false);
  fire("pointermove", { clientX: 200 });
  expect(value.value).toBe(60);
  wrapper.unmount();
});

it("puts the divider back where the drag began on Escape or a cancelled pointer, and keeps it on a lost capture", async () => {
  const { wrapper, value } = bound({ modelValue: 42 });
  const { handle, captured, fire } = drag(wrapper);
  fire("pointerdown", { clientX: 268 });
  fire("pointermove", { clientX: 380 });
  expect(value.value).toBe(70);
  const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  const outside = vi.fn();
  window.addEventListener("keydown", outside);
  document.body.dispatchEvent(escape);
  window.removeEventListener("keydown", outside);
  await nextTick();
  expect(escape.defaultPrevented).toBe(true);
  expect(outside).not.toHaveBeenCalled();
  expect(value.value).toBe(42);
  expect(captured.size).toBe(0);
  expect(handle.classList.contains("j3-splitter-handle--dragging")).toBe(false);
  // Escape with no drag running is left alone.
  const idle = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
  document.body.dispatchEvent(idle);
  expect(idle.defaultPrevented).toBe(false);

  fire("pointerdown", { clientX: 268 });
  fire("pointermove", { clientX: 140 });
  expect(value.value).toBe(15);
  fire("pointercancel");
  expect(value.value).toBe(42);

  fire("pointerdown", { clientX: 268 });
  fire("pointermove", { clientX: 320 });
  fire("lostpointercapture");
  expect(value.value).toBe(55);
  fire("pointermove", { clientX: 200 });
  expect(value.value).toBe(55);
  wrapper.unmount();
});

it("only starts a drag with the main button and ends a running drag when it unmounts", async () => {
  const { wrapper, value } = bound({ modelValue: 42 });
  const { captured, fire } = drag(wrapper);
  fire("pointerdown", { clientX: 268, button: 2 });
  fire("pointermove", { clientX: 380 });
  expect(value.value).toBe(42);
  expect(captured.size).toBe(0);
  fire("pointerdown", { clientX: 268 });
  expect(captured.has(1)).toBe(true);
  const remove = vi.spyOn(window, "removeEventListener");
  wrapper.unmount();
  expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function), true);
  expect(captured.size).toBe(0);
  expect(value.value).toBe(42);
});

it("follows the provider's selection and takes selectable", () => {
  const off = mount(J3Splitter, { props: { selectable: false }, slots });
  expect(off.attributes("data-j3-selectable")).toBe("false");
  const chrome = mount(() => h(J3Provider, { selectable: false }, () => h(J3Splitter, null, slots)));
  expect(chrome.get(".j3-splitter").attributes("data-j3-selectable")).toBe("false");
});

it("server-renders and hydrates without mismatches", async () => {
  const tree = () => h(J3Provider, () => h(J3Splitter, { modelValue: 38, min: 10, max: 80, stack: true }, slots));
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(html).toContain('role="separator"');
  expect(html).toContain('aria-valuenow="38"');
  expect(html).toContain("--_j3-splitter-ratio:38%");
  expect(html).not.toContain("j3-splitter-handle--dragging");
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  const client = createSSRApp(tree).use(UI);
  client.mount(host);
  const messages = [...warn.mock.calls, ...error.mock.calls].map(args => args.map(String).join(" "));
  expect(messages.filter(text => /hydration/i.test(text))).toEqual([]);
  expect(host.innerHTML).toBe(html);
  client.unmount();
  host.remove();
});

const repoFile = (file: string) => readFileSync(fileURLToPath(new URL(path.posix.join("../../..", file), import.meta.url)), "utf8");

it("J3Splitter keeps D-061's exact rem product line height, fixed 1 px lines (A29) and P5 parity inputs", () => {
  const css = repoFile("packages/ui/src/styles/components/j3splitter.css");
  const from = css.indexOf("/* J3Splitter:");
  expect(from).toBeGreaterThan(-1);
  const to = css.indexOf("\n}\n", from);
  expect(to).toBeGreaterThan(from);
  const block = css.slice(from, to).replace(/\/\*[\s\S]*?\*\//g, "");
  expect(block).toContain("font-size: var(--v5-type-font-panel);");
  expect(block).toContain("line-height: calc(1.384615rem * 0.8125);");
  expect(block).not.toContain("line-height: 1.125rem;");
  expect(block).toContain("border: var(--v5-size-hair) solid var(--color-v5-track);");
  expect(block).toContain("center / 1px 100% no-repeat");
  expect(block).not.toContain("var(--hair)");
  // Pointer focus draws no ring but keeps the default outline width, as v1.38 computes it (style none, width medium).
  expect(block).toContain(".j3-splitter > .j3-splitter-handle:focus:not(:focus-visible) { outline-style: none; }");
  expect(block).not.toMatch(/outline:\s*0\b/);
  expect(block).toContain(".j3-splitter > .j3-splitter-handle:focus-visible { outline: var(--v5-size-hair) solid var(--color-v5-focus); outline-offset: 2px; }");
  const fixture = repoFile("packages/ui/tests/browser/parity-splitter.ts");
  expect(fixture).toContain('export const parityInputs = ["first", "second", "cell"];');
  expect(fixture).toContain("input.inputs");
});
