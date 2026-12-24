import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createApp, createSSRApp, defineComponent, h, mergeProps, nextTick, onMounted, ref, watch } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3NumberField } from "../src/index";
import { gridPoint, numberText } from "../src/metadata/number-field";
import { readUiStyles } from "./helpers/styles";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const field = (props: Record<string, unknown> = {}) => mount(J3NumberField, {
  props: { label: "Workers", min: 0, max: 10, modelValue: 5, ...props }, attachTo: document.body,
});
const key = (wrapper: ReturnType<typeof field>, name: string, options: Record<string, unknown> = {}) =>
  wrapper.get("input").trigger("keydown", { key: name, ...options });
const emitted = (wrapper: ReturnType<typeof field>) => (wrapper.emitted("update:modelValue") ?? []).map(([value]) => value);

it("J3NumberField: v-model reads a number, follows a bound value and keeps its own value without a binding", async () => {
  const value = ref(5);
  const Host = defineComponent(() => () => h(J3NumberField, { label: "Workers", min: 0, max: 10, modelValue: value.value, "onUpdate:modelValue": (next: number) => { value.value = next; } }));
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  expect(input.element.value).toBe("5");
  await input.trigger("keydown", { key: "ArrowUp" });
  expect(value.value).toBe(6);
  expect(input.element.value).toBe("6");
  await input.setValue("8");
  expect(value.value).toBe(8);
  value.value = 2;
  await nextTick();
  expect(input.element.value).toBe("2");

  const alone = mount(J3NumberField, { props: { label: "Workers", min: 3, max: 10 }, attachTo: document.body });
  expect(alone.get("input").element.value).toBe("3");
  await alone.get("input").trigger("keydown", { key: "ArrowUp" });
  expect(alone.emitted("update:modelValue")).toEqual([[4]]);
  expect(alone.get("input").element.value).toBe("4");
});

it("J3NumberField: arrow keys step, Shift and Page keys step ten, Home and End go to the limits, and every key clamps (v1.38)", async () => {
  const wrapper = field({ min: 0, max: 10, step: 3, modelValue: 3 });
  for (const [name, options] of [["ArrowUp", {}], ["ArrowDown", {}], ["End", {}], ["Home", {}], ["PageUp", {}], ["PageDown", {}], ["ArrowUp", { shiftKey: true }]] as const) {
    await key(wrapper, name, options);
  }
  // 3 → 6 → 3 → 9 (the highest step within 10) → 0 → 9 (clamped) → 0 (clamped) → 9 (Shift, clamped)
  expect(emitted(wrapper)).toEqual([6, 3, 9, 0, 9, 0, 9]);
  await key(wrapper, "a");
  expect(emitted(wrapper)).toHaveLength(7);
  const keydown = new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true });
  wrapper.get("input").element.dispatchEvent(keydown);
  expect(keydown.defaultPrevented).toBe(true);
});

it("J3NumberField: the steppers step, are named, sit outside the tab order and turn disabled at their limit", async () => {
  const wrapper = field({ modelValue: 9 });
  const [decrease, increase] = wrapper.findAll("button");
  expect(decrease.attributes()).toMatchObject({ type: "button", tabindex: "-1", "aria-label": "Decrease Workers" });
  expect(increase.attributes()).toMatchObject({ type: "button", tabindex: "-1", "aria-label": "Increase Workers" });
  expect(decrease.find("svg path").attributes("d")).toBe("M4 12h16");
  expect(increase.find("svg path").attributes("d")).toBe("M4 12h16 M12 4v16");
  await increase.trigger("click");
  expect(emitted(wrapper)).toEqual([10]);
  expect(increase.attributes("disabled")).toBeDefined();
  expect(decrease.attributes("disabled")).toBeUndefined();
  await wrapper.setProps({ modelValue: 0 });
  expect(decrease.attributes("disabled")).toBeDefined();
  expect(increase.attributes("disabled")).toBeUndefined();
  await increase.trigger("click", { shiftKey: true });
  expect(emitted(wrapper)).toEqual([10, 10]);
  expect(wrapper.get("input").element.value).toBe("10");
  const order = [...wrapper.get(".j3-number-field-box").element.children].map(el => el.className.split(" ")[0]);
  expect(order).toEqual(["j3-number-field-step", "j3-number-field-input", "j3-number-field-step"]);
});

it("J3NumberField: holding a stepper repeats after 400 ms every 80 ms and stops at the limit (field.number)", async () => {
  vi.useFakeTimers();
  const wrapper = field({ modelValue: 5 });
  const increase = wrapper.findAll("button")[1];
  await increase.trigger("pointerdown", { button: 0, pointerId: 1 });
  vi.advanceTimersByTime(399);
  expect(emitted(wrapper)).toEqual([]);
  vi.advanceTimersByTime(1);
  expect(emitted(wrapper)).toEqual([6]);
  vi.advanceTimersByTime(80 * 10);
  expect(emitted(wrapper)).toEqual([6, 7, 8, 9, 10]);
  await increase.trigger("pointerup");
  // A press that repeated adds no extra click step.
  await increase.trigger("click");
  expect(emitted(wrapper)).toEqual([6, 7, 8, 9, 10]);
});

it("J3NumberField: a draft out of range keeps its text, emits nothing and shows the range message on blur and Enter", async () => {
  const wrapper = field({ min: 0, max: 100, step: 5, modelValue: 50 });
  const input = wrapper.get("input");
  await input.setValue("99");
  expect(emitted(wrapper)).toEqual([]);
  expect(wrapper.emitted("validity")).toEqual([[false]]);
  expect(input.attributes("aria-valuetext")).toBe("99");
  expect(input.attributes("aria-valuenow")).toBe("50");
  expect(wrapper.find("[role='alert']").exists()).toBe(false);
  await input.trigger("keydown", { key: "Enter" });
  const id = input.attributes("id")!;
  const error = wrapper.get(".j3-number-field-error");
  expect(error.attributes()).toMatchObject({ id: `${id}-error`, role: "alert" });
  expect(error.text()).toBe("× Enter 0 to 100 in steps of 5.");
  expect(input.element.value).toBe("99");
  expect(input.attributes("aria-invalid")).toBe("true");
  expect(input.attributes("aria-describedby")).toBe(`${id}-error`);
  expect(wrapper.get(".j3-number-field-box").classes()).toContain("j3-number-field-box--invalid");
  await input.setValue("55");
  expect(emitted(wrapper)).toEqual([55]);
  expect(wrapper.emitted("validity")).toEqual([[false], [true]]);
  expect(wrapper.find("[role='alert']").exists()).toBe(false);
  await input.setValue("abc");
  await input.trigger("blur");
  expect(wrapper.get(".j3-number-field-error").text()).toBe("× Enter 0 to 100 in steps of 5.");
  // A key step from a bad draft starts from the value and clears the message.
  await input.trigger("keydown", { key: "ArrowUp" });
  expect(emitted(wrapper)).toEqual([55, 60]);
  expect(input.element.value).toBe("60");
  expect(wrapper.find("[role='alert']").exists()).toBe(false);
});

it("J3NumberField: groups thousands with commas and draws negatives with a minus sign, as v1.38's numberText", async () => {
  const wrapper = field({ min: -5000, max: 50000, modelValue: 12345 });
  const input = wrapper.get("input");
  expect(input.element.value).toBe("12,345");
  expect(input.attributes("style")).toContain("width: calc(6ch + 16px)");
  await input.setValue("1234");
  expect(input.element.value).toBe("1,234");
  expect(emitted(wrapper)).toEqual([1234]);
  await wrapper.setProps({ modelValue: -5 });
  expect(input.element.value).toBe("−5");
  await input.setValue("−42");
  expect(emitted(wrapper).at(-1)).toBe(-42);
});

it("J3NumberField read-only stays focusable but blocks keys and both steppers; disabled is skipped", async () => {
  const readonly = field({ readonly: true });
  const input = readonly.get("input");
  expect(input.attributes("readonly")).toBeDefined();
  expect(readonly.findAll("button").every(button => button.attributes("disabled") !== undefined)).toBe(true);
  await key(readonly, "ArrowUp");
  expect(emitted(readonly)).toEqual([]);
  input.element.focus();
  expect(document.activeElement).toBe(input.element);
  const disabled = field({ disabled: true });
  expect(disabled.get("input").element.disabled).toBe(true);
  expect(disabled.get(".j3-number-field-box").classes()).toContain("j3-number-field-box--disabled");
  expect(disabled.findAll("button").every(button => button.attributes("disabled") !== undefined)).toBe(true);
  (disabled.vm as unknown as { increment(): void }).increment();
  expect(emitted(disabled)).toEqual([]);
});

it("J3NumberField alone: role spinbutton with its range, its label, its error, and other attributes on the input", () => {
  const wrapper = mount(J3NumberField, {
    props: { label: "Workers", min: 1, max: 20, modelValue: 10, error: "Too many for this plan.", required: true },
    attrs: { class: "narrow", style: "margin: 4px", name: "workers", "aria-describedby": "extra" },
  });
  const input = wrapper.get("input");
  const id = input.attributes("id")!;
  expect(wrapper.get("label").attributes("for")).toBe(id);
  expect(input.attributes()).toMatchObject({
    type: "text", inputmode: "numeric", enterkeyhint: "done", role: "spinbutton", "aria-valuemin": "1", "aria-valuemax": "20",
    "aria-valuenow": "10", "aria-invalid": "true",
  });
  expect(input.attributes("name")).toBeUndefined();
  expect(wrapper.get("input[type=hidden]").attributes("name")).toBe("workers");
  expect(input.attributes("aria-valuetext")).toBeUndefined();
  expect(input.attributes("required")).toBeDefined();
  expect(input.attributes("aria-describedby")).toBe(`${id}-error extra`);
  expect(wrapper.get(".j3-number-field-error").text()).toBe("× Too many for this plan.");
  expect(wrapper.get(".j3-number-field").classes()).toContain("narrow");
  expect(wrapper.get(".j3-number-field").attributes("name")).toBeUndefined();
  expect(wrapper.get(".j3-number-field").attributes("data-j3-cmp")).toBe("J3NumberField");
});

it("J3NumberField exposes focus, increment and decrement; increment and decrement clamp", async () => {
  const wrapper = field({ modelValue: 10 });
  const vm = wrapper.vm as unknown as { focus(): void; increment(): void; decrement(): void };
  vm.focus();
  expect(document.activeElement).toBe(wrapper.get("input").element);
  // At max, increment clamps to the same value, which v-model does not emit again (as v1.38's defineModel).
  vm.increment();
  expect(emitted(wrapper)).toEqual([]);
  vm.decrement();
  expect(emitted(wrapper)).toEqual([9]);
});

it("J3NumberField inside a J3Field and a disabled J3Fieldset takes the field's wiring; its steppers are named by the field's label", async () => {
  const error = ref("Pick fewer.");
  const wrapper = mount(defineComponent(() => () => h(J3Field, { label: "Workers", hint: "Per shard.", error: error.value, required: true }, () =>
    h(J3NumberField, { min: 0, max: 10, modelValue: 5, label: "Ignored" }))), { attachTo: document.body });
  const input = wrapper.get("input");
  const id = input.attributes("id")!;
  const label = wrapper.get(".j3-field-head label");
  expect(label.attributes("for")).toBe(id);
  expect(wrapper.findAll("label")).toHaveLength(1);
  expect(input.attributes("aria-describedby")).toBe(`${id}-message`);
  expect(input.attributes("aria-invalid")).toBe("true");
  expect(input.attributes("required")).toBeDefined();
  const [decrease] = wrapper.findAll("button");
  expect(decrease.attributes("aria-label")).toBe("Decrease");
  expect(decrease.attributes("aria-labelledby")).toBe(`${decrease.attributes("id")} ${label.attributes("id")}`);
  error.value = "";
  await nextTick();
  expect(input.attributes("aria-invalid")).toBeUndefined();

  const locked = mount(defineComponent(() => () => h(J3Fieldset, { legend: "Archived", disabled: true }, () =>
    h(J3Field, { label: "Workers" }, () => h(J3NumberField, { min: 0, max: 10, modelValue: 5 })))));
  expect(locked.get("input").element.disabled).toBe(true);
  expect(locked.get(".j3-number-field-box").classes()).toContain("j3-number-field-box--disabled");
});

it("J3NumberField alone with no label, aria-label or aria-labelledby warns in development", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const named = () => warn.mock.calls.map(args => String(args[0])).filter(message => message.includes("accessible name"));
  mount(J3NumberField, { props: { min: 0, max: 10 } });
  expect(named()).toHaveLength(1);
  mount(J3NumberField, { props: { min: 0, max: 10, label: "Workers" } });
  mount(J3Field, { props: { label: "Workers" }, slots: { default: () => h(J3NumberField, { min: 0, max: 10 }) } });
  expect(named()).toHaveLength(1);
});

it("J3NumberField renders the same ids on the server and hydrates without mismatch warnings", async () => {
  const tree = () => h("div", [
    h(J3NumberField, { label: "Workers", min: 0, max: 10, modelValue: 0 }),
    h(J3Field, { label: "Retries", hint: "Steps of 5." }, () => h(J3NumberField, { min: 0, max: 100, step: 5, modelValue: 1000 })),
  ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  const ids = Array.from(html.matchAll(/<input[^>]* id="([^"]+)"/g), match => match[1]);
  expect(ids).toHaveLength(2);
  for (const id of ids) expect(html).toContain(`for="${id}"`);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(warn.mock.calls.map(args => String(args[0])).filter(text => /hydration|mismatch/i.test(text))).toEqual([]);
  expect([...host.querySelectorAll("input")].map(input => [input.id, input.value])).toEqual([[ids[0], "0"], [ids[1], "1,000"]]);
  app.unmount();
  host.remove();
});

it("keeps exact J3NumberField and J3SearchField rem products and type tokens (D-061)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  ([^{\n]*\.j3-(?:number|search)-field[^{]*)\{([^}]*)\}/g)];
  expect(rules.length).toBeGreaterThan(10);
  const text = rules.flatMap(([, , body]) => body.match(/(?:^|[\s;])(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThanOrEqual(6);
  for (const declaration of text) {
    expect(declaration, declaration).not.toMatch(/\d(?:\.\d+)?px/);
    expect(declaration, declaration).not.toMatch(/(?:^|[\s:])[\d.]+rem\b/);
  }
  // Several selectors share the same product. Check each one even when the others still match.
  const line = "line-height: calc(1.384615rem * 0.8125);";
  for (const [selector, declaration] of [
    [".j3-number-field", "font: 400 var(--v5-type-font-ui) / calc(1.384615rem * 0.8125) var(--v5-type-mono);"],
    [".j3-number-field > .j3-number-field-label", "font-size: calc(0.923077rem * 0.8125);"],
    [".j3-number-field > .j3-number-field-box", line],
    [".j3-number-field .j3-number-field-step", "line-height: calc(1.692308rem * 0.8125);"],
    [".j3-search-field > .j3-text-field-box", line],
    [".j3-search-field .j3-search-field-count", "line-height: calc(1.230769rem * 0.8125);"],
  ]) {
    const rule = rules.find(([, name]) => name.trim() === selector);
    expect(rule?.[2], selector).toContain(declaration);
  }
  expect(text.filter(line => line.includes("var(--v5-type-font-panel)"))).toHaveLength(2);
});

it("steps and validates decimals on the same grid, including the last reachable fraction", async () => {
  const wrapper = field({ min: 0.1, max: 1, step: 0.2, modelValue: 0.1 });
  const input = wrapper.get("input");
  await key(wrapper, "ArrowUp");
  expect(emitted(wrapper)).toEqual([0.3]);
  expect(input.element.value).toBe("0.3");
  expect(input.attributes("inputmode")).toBe("decimal");
  await key(wrapper, "End");
  expect(input.element.value).toBe("0.9");
  expect(wrapper.findAll("button")[1].element.disabled).toBe(true);
  await input.setValue("0.4");
  await key(wrapper, "Enter");
  expect(wrapper.get("[role=alert]").text()).toBe("× Enter 0.1 to 1 in steps of 0.2.");
  await input.setValue("0.7");
  await key(wrapper, "Enter");
  expect(emitted(wrapper)).toEqual([0.3, 0.9, 0.7]);
  expect(wrapper.find("[role=alert]").exists()).toBe(false);
});

// #326: on a step of 3 the exact last points above 2 ** 53 are odd or fall between two representable numbers.
it("reaches the last representable grid point and skips the unrepresentable ones on the way", async () => {
  const last = 9_999_999_999_999_996;
  const wrapper = field({ min: 0, max: 1e16, step: 3, modelValue: 0 });
  const [decrease, increase] = wrapper.findAll("button");
  expect(increase.element.disabled).toBe(false);
  await increase.trigger("click");
  await key(wrapper, "End");
  expect(emitted(wrapper)).toEqual([3, last]);
  expect(increase.element.disabled).toBe(true);
  await key(wrapper, "ArrowUp");
  expect(emitted(wrapper)).toHaveLength(2);
  // …993 has no exact number, so one step down is …990, and one step up from there is …996 again.
  await decrease.trigger("click");
  expect(emitted(wrapper)[2]).toBe(last - 6);
  expect(increase.element.disabled).toBe(false);
  await increase.trigger("click");
  expect(emitted(wrapper)[3]).toBe(last);
  await key(wrapper, "PageDown");
  await key(wrapper, "PageUp");
  expect(emitted(wrapper).slice(4)).toEqual([last - 30, last]);
  await key(wrapper, "Home");
  expect(emitted(wrapper).at(-1)).toBe(0);
  expect(decrease.element.disabled).toBe(true);
});

it("reaches representable endpoints below zero, in fractions and across a huge range", () => {
  // Down from a value past the end, and up from below the start.
  expect(gridPoint(-1e16, 0, 3, "0", "end")).toBe(-1);
  expect(gridPoint(-1e16, 0, 3, "-10000000000000000", 1)).toBe(-9_999_999_999_999_994);
  expect(gridPoint(0, 900_719_925_474_100, 0.3, "0", "end")).toBe(900_719_925_474_099.9);
  // A step far below the spacing of the numbers near the end is found in a few tries, not one step at a time.
  const huge = gridPoint(0, 1e300, 3, "0", "end")!;
  expect(huge).toBeGreaterThan(9.99999999999999e299);
  expect(huge).toBeLessThan(1e300);
  expect(BigInt(numberText(huge).replaceAll(",", "")) % 3n).toBe(0n);
  // Every step lands on the grid and moves the way it was asked to.
  for (const start of [9_007_199_254_740_990, 9_007_199_254_740_996, 9_007_199_254_741_002]) {
    const up = gridPoint(0, 1e16, 3, String(start), 1)!, down = gridPoint(0, 1e16, 3, String(start), -1)!;
    expect(up).toBeGreaterThan(start);
    expect(down).toBeLessThan(start);
    expect([BigInt(up) % 3n, BigInt(down) % 3n]).toEqual([0n, 0n]);
  }
});

it("preserves negative fractions, grouping and a step written in exponential notation", async () => {
  const wrapper = field({ min: -2000, max: 0.0000003, step: 1e-7, modelValue: 0 });
  const input = wrapper.get("input");
  await key(wrapper, "End");
  expect(input.element.value).toBe("0.0000003");
  await input.setValue("-1234.56789");
  expect(input.element.value).toBe("−1,234.56789");
  await key(wrapper, "ArrowDown");
  expect(emitted(wrapper)).toEqual([0.0000003, -1234.56789, -1234.5678901]);
});

it("keeps a signed zero while typing a negative fraction through a model echo", async () => {
  const value = ref(1);
  const wrapper = mount(defineComponent(() => () => h(J3NumberField, {
    label: "Offset", min: -1, max: 1, step: 0.1, modelValue: value.value,
    "onUpdate:modelValue": (next: number) => { value.value = next; },
  })));
  const input = wrapper.get("input");
  await input.setValue("-0");
  expect(input.element.value).toBe("−0");
  await input.setValue(input.element.value + ".3");
  expect(value.value).toBe(-0.3);
  await input.trigger("blur");
  expect(input.element.value).toBe("−0.3");
});

it("blocks reversed bounds, describes the configuration error and recovers when fixed", async () => {
  const wrapper = field({ min: 10, max: 0, modelValue: 10 });
  const input = wrapper.get("input");
  for (const name of ["End", "Home", "ArrowUp", "ArrowDown"]) await key(wrapper, name);
  const vm = wrapper.vm as unknown as { increment(): void; decrement(): void };
  vm.increment();
  vm.decrement();
  await input.trigger("blur");
  expect(emitted(wrapper)).toEqual([]);
  expect(wrapper.findAll("button").every(button => button.element.disabled)).toBe(true);
  for (const attr of ["role", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"]) {
    expect(input.attributes(attr)).toBeUndefined();
  }
  expect(input.attributes("aria-invalid")).toBe("true");
  expect(wrapper.get("[role=alert]").text()).toContain("Minimum must not exceed maximum.");
  await wrapper.setProps({ max: 15 });
  expect(wrapper.find("[role=alert]").exists()).toBe(false);
  await key(wrapper, "ArrowUp");
  expect(emitted(wrapper)).toEqual([11]);
});

it.each([
  [0, 3, 4, 6, 3], [-10, 3, -5, -4, -7], [0, 0.2, 0.1, 0.2, 0],
])("steps from an off-grid model to a valid neighbour (min %s, step %s, value %s)", async (min, step, modelValue, up, down) => {
  for (const [arrow, expected] of [["ArrowUp", up], ["ArrowDown", down]] as const) {
    const wrapper = field({ min, step, modelValue });
    await key(wrapper, arrow);
    await key(wrapper, "Enter");
    expect(emitted(wrapper)).toEqual([expected]);
    expect(wrapper.find("[role=alert]").exists()).toBe(false);
  }
});

it("disables a number field directly inside a disabled fieldset, including its methods", async () => {
  const wrapper = mount(J3Fieldset, {
    props: { legend: "Archived", disabled: true },
    slots: { default: () => h(J3NumberField, { label: "Workers", min: 0, max: 10, modelValue: 5 }) },
  });
  const control = wrapper.getComponent(J3NumberField);
  const vm = control.vm as unknown as { increment(): void; decrement(): void };
  vm.increment();
  vm.decrement();
  expect(control.emitted("update:modelValue")).toBeUndefined();
  expect(wrapper.get(".j3-number-field-box").classes()).toContain("j3-number-field-box--disabled");
  expect(wrapper.get("input").element.disabled).toBe(true);
  await wrapper.setProps({ disabled: false });
  vm.increment();
  expect(control.emitted("update:modelValue")).toEqual([[6]]);
});

it.each(["pointerup", "pointercancel"])("stops repeating on %s below the limit", async release => {
  vi.useFakeTimers();
  const wrapper = field();
  const increase = wrapper.findAll("button")[1];
  await increase.trigger("pointerdown", { button: 0, pointerId: 1 });
  vi.advanceTimersByTime(480);
  expect(emitted(wrapper)).toEqual([6, 7]);
  await increase.trigger(release, { pointerId: 1 });
  vi.advanceTimersByTime(400);
  expect(emitted(wrapper)).toEqual([6, 7]);
  await increase.trigger("click", { detail: 0 });
  expect(emitted(wrapper)).toEqual([6, 7, 8]);
});

it("applies simultaneous max and modelValue updates before reporting validity to a synchronous form submit", async () => {
  const max = ref(10);
  const model = ref(2);
  const seen: Array<{ valid: boolean; value: string; formValue: string | null }> = [];
  const Host = defineComponent(() => () => h("form", [
    h(J3NumberField, {
      name: "workers",
      label: "Workers",
      min: 0,
      max: max.value,
      modelValue: model.value,
      "onUpdate:modelValue": (next: number) => { model.value = next; },
      onValidity(valid: boolean) {
        const form = document.querySelector("form")!;
        const input = form.querySelector("input")!;
        seen.push({ valid, value: input.value, formValue: String(new FormData(form).get("workers")) });
      },
    }),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  await input.setValue("11");
  expect(seen).toEqual([{ valid: false, value: "11", formValue: "11" }]);
  max.value = 20;
  model.value = 4;
  await nextTick();
  expect(input.element.value).toBe("4");
  expect(seen).toEqual([
    { valid: false, value: "11", formValue: "11" },
    { valid: true, value: "4", formValue: "4" },
  ]);

  // Moving to another out-of-range model while widening max must not emit a transient valid=true.
  await input.setValue("21");
  expect(seen.at(-1)).toEqual({ valid: false, value: "21", formValue: "21" });
  const countBefore = seen.length;
  max.value = 30;
  model.value = 35;
  await nextTick();
  expect(input.element.value).toBe("35");
  expect(seen).toHaveLength(countBefore);
});

it("blocks form submission during parent onMounted when initial modelValue is out of range (a8.1)", () => {
  const submitted: string[] = [];
  let customErrorDuringMount: boolean | undefined;
  const formRef = ref<HTMLFormElement>();
  const Host = defineComponent(() => {
    onMounted(() => {
      const form = formRef.value!;
      const input = form.querySelector("input")!;
      customErrorDuringMount = input.validity.customError;
      if (form.checkValidity()) submitted.push(String(new FormData(form).get("workers")));
    });
    return () => h("form", { ref: formRef }, [
      h(J3NumberField, { name: "workers", label: "Workers", min: 0, max: 10, modelValue: 11 }),
    ]);
  });
  const wrapper = mount(Host, { attachTo: document.body });
  expect(customErrorDuringMount).toBe(true);
  expect(submitted).toEqual([]);
  wrapper.unmount();
});

it("clears native custom validity before emitting update:modelValue when typing recovers an invalid draft (a8.2)", async () => {
  const model = ref(2);
  const snapshots: Array<{ customError: boolean; value: string; formValue: string }> = [];
  const formRef = ref<HTMLFormElement>();
  const Host = defineComponent(() => () => h("form", { ref: formRef }, [
    h(J3NumberField, {
      name: "workers",
      label: "Workers",
      min: 0,
      max: 10,
      modelValue: model.value,
      "onUpdate:modelValue": (next: number) => {
        model.value = next;
        const form = formRef.value!;
        const input = form.querySelector("input")!;
        snapshots.push({
          customError: input.validity.customError,
          value: input.value,
          formValue: String(new FormData(form).get("workers")),
        });
      },
    }),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  await input.setValue("11");
  expect(input.element.validity.customError).toBe(true);
  await input.setValue("8");
  expect(snapshots).toEqual([{ customError: false, value: "8", formValue: "8" }]);
  wrapper.unmount();
});

it("updates native input value and custom validity before exposed increment() returns (a8.3)", async () => {
  const model = ref(2);
  const fieldRef = ref<{ increment(): void; decrement(): void }>();
  const formRef = ref<HTMLFormElement>();
  const Host = defineComponent(() => () => h("form", { ref: formRef }, [
    h(J3NumberField, {
      ref: fieldRef,
      name: "workers",
      label: "Workers",
      min: 0,
      max: 10,
      modelValue: model.value,
      "onUpdate:modelValue": (next: number) => { model.value = next; },
    }),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get("input");
  await input.setValue("11");
  expect(input.element.validity.customError).toBe(true);
  fieldRef.value!.increment();
  const form = formRef.value!;
  expect(input.element.value).toBe("3");
  expect(input.element.validity.customError).toBe(false);
  expect(form.checkValidity()).toBe(true);
  expect(String(new FormData(form).get("workers"))).toBe("3");
  wrapper.unmount();
});

it("applies sibling field native custom validity before a post-flush validity listener submits the form (a8.4)", async () => {
  const workersMax = ref(10);
  const workersModel = ref(2);
  const retriesMin = ref(0);
  const retriesModel = ref(2);
  const formRef = ref<HTMLFormElement>();
  const submissions: Array<{ valid: boolean; workers: string; retries: string }> = [];
  const Host = defineComponent(() => () => h("form", { ref: formRef }, [
    h(J3NumberField, {
      name: "workers",
      label: "Workers",
      min: 0,
      max: workersMax.value,
      modelValue: workersModel.value,
      "onUpdate:modelValue": (next: number) => { workersModel.value = next; },
      onValidity(valid: boolean) {
        if (!valid) return;
        const form = formRef.value!;
        const data = new FormData(form);
        submissions.push({
          valid: form.checkValidity(),
          workers: String(data.get("workers")),
          retries: String(data.get("retries")),
        });
      },
    }),
    h(J3NumberField, {
      name: "retries",
      label: "Retries",
      min: retriesMin.value,
      max: 10,
      modelValue: retriesModel.value,
      "onUpdate:modelValue": (next: number) => { retriesModel.value = next; },
    }),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  const [workersInput] = wrapper.findAll("input");
  await workersInput.setValue("11");
  workersMax.value = 20;
  workersModel.value = 4;
  retriesMin.value = 3;
  await nextTick();
  expect(submissions).toEqual([{ valid: false, workers: "4", retries: "2" }]);
  wrapper.unmount();
});

it("applies native custom validity before invoking a forwarded onInput listener (a8.5)", async () => {
  const seenInOnInput: Array<{ customError: boolean; formValid: boolean; value: string }> = [];
  const formRef = ref<HTMLFormElement>();
  const Host = defineComponent(() => () => h("form", { ref: formRef }, [
    h(J3NumberField, {
      name: "workers",
      label: "Workers",
      min: 0,
      max: 10,
      modelValue: 2,
      onInput(event: Event) {
        const target = event.target as HTMLInputElement;
        seenInOnInput.push({
          customError: target.validity.customError,
          formValid: formRef.value!.checkValidity(),
          value: target.value,
        });
      },
    }),
  ]));
  const wrapper = mount(Host, { attachTo: document.body });
  await wrapper.get("input").setValue("11");
  expect(seenInOnInput).toEqual([{ customError: true, formValid: false, value: "11" }]);
  wrapper.unmount();
});

it("applies native custom validity before @input.once, .passive, .capture and .capture.once listeners and preserves once semantics (a9.1)", async () => {
  for (const propName of ["onInputOnce", "onInputPassive", "onInputCapture", "onInputCaptureOnce", "onInputCapturePassive"] as const) {
    const model = ref(2);
    const seen: Array<{ customError: boolean; value: string }> = [];
    const submitted: string[] = [];
    const formRef = ref<HTMLFormElement>();
    const Host = defineComponent(() => () => h("form", {
      ref: formRef,
      onSubmit(event: Event) {
        event.preventDefault();
        submitted.push(String(new FormData(formRef.value!).get("workers")));
      },
    }, [
      h(J3NumberField, {
        name: "workers",
        label: "Workers",
        min: 0,
        max: 10,
        modelValue: model.value,
        "onUpdate:modelValue": (next: number) => { model.value = next; },
        [propName](event: Event) {
          const target = event.target as HTMLInputElement;
          seen.push({ customError: target.validity.customError, value: target.value });
          formRef.value!.requestSubmit();
        },
      }),
    ]));
    const wrapper = mount(Host, { attachTo: document.body });
    const input = wrapper.get("input");
    await input.setValue("11");
    expect(seen, propName).toEqual([{ customError: true, value: "11" }]);
    expect(submitted, propName).toEqual([]);
    await input.setValue("5");
    expect(model.value, propName).toBe(5);
    if (propName.endsWith("Once")) {
      expect(seen, propName).toHaveLength(1);
    } else {
      expect(seen, propName).toEqual([
        { customError: true, value: "11" },
        { customError: false, value: "5" },
      ]);
      expect(submitted, propName).toEqual(["5"]);
    }
    wrapper.unmount();
  }
});

it("preserves stopImmediatePropagation cancellation across merged forwarded onInput listeners (a9.2)", async () => {
  const calls: string[] = [];
  const merged = mergeProps(
    {
      onInput(event: Event) {
        calls.push("first");
        event.stopImmediatePropagation();
      },
    },
    {
      onInput() {
        calls.push("second");
      },
    },
  );
  const Host = defineComponent(() => () => h(J3NumberField, {
    name: "workers",
    label: "Workers",
    min: 0,
    max: 10,
    modelValue: 2,
    onInput: merged.onInput,
  }));
  const wrapper = mount(Host, { attachTo: document.body });
  await wrapper.get("input").setValue("5");
  expect(calls).toEqual(["first"]);
  wrapper.unmount();
});

it("routes async onInput rejections and thrown errors in merged onInput listeners through Vue errorHandler (a9.3)", async () => {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const caught: string[] = [];
  const calls: string[] = [];
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => { unhandled.push(reason); };
  process.on("unhandledRejection", onUnhandled);
  try {
    const merged = mergeProps(
      {
        onInput() {
          calls.push("sync-throw");
          throw new Error("boom-sync");
        },
      },
      {
        onInput() {
          calls.push("after-sync");
        },
      },
      {
        async onInput() {
          calls.push("async-reject");
          throw new Error("boom-async");
        },
      },
    );
    const app = createApp(defineComponent(() => () => h(J3NumberField, {
      name: "workers",
      label: "Workers",
      min: 0,
      max: 10,
      modelValue: 2,
      onInput: merged.onInput,
    })));
    app.config.errorHandler = err => {
      caught.push(err instanceof Error ? err.message : String(err));
    };
    app.mount(container);
    const input = container.querySelector("input")!;
    input.value = "5";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(calls).toEqual(["sync-throw", "after-sync", "async-reject"]);
    expect(caught).toEqual(["boom-sync", "boom-async"]);
    expect(unhandled).toEqual([]);
    app.unmount();
  } finally {
    process.off("unhandledRejection", onUnhandled);
    container.remove();
  }
});

it("delivers raw same-tick input events to plain and once forwarded listeners without stamping Vue _vts (a10.1)", () => {
  for (const propName of ["onInput", "onInputOnce"] as const) {
    const seen: Array<{ customError: boolean; value: string }> = [];
    const formRef = ref<HTMLFormElement>();
    const submitted: string[] = [];
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    const Host = defineComponent(() => {
      onMounted(() => {
        const input = formRef.value!.querySelector("input")!;
        input.value = "11";
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      return () => h("form", {
        ref: formRef,
        onSubmit(event: Event) {
          event.preventDefault();
          submitted.push(String(new FormData(formRef.value!).get("workers")));
        },
      }, [
        h(J3NumberField, {
          name: "workers",
          label: "Workers",
          min: 0,
          max: 10,
          modelValue: 2,
          [propName](event: Event) {
            const target = event.target as HTMLInputElement;
            seen.push({ customError: target.validity.customError, value: target.value });
            formRef.value!.requestSubmit();
          },
        }),
      ]);
    });
    const wrapper = mount(Host, { attachTo: document.body });
    expect(seen, propName).toEqual([{ customError: true, value: "11" }]);
    expect(submitted, propName).toEqual([]);
    const input = wrapper.get("input").element;
    input.value = "5";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    if (propName === "onInputOnce") {
      expect(seen, propName).toHaveLength(1);
    } else {
      expect(seen, propName).toEqual([
        { customError: true, value: "11" },
        { customError: false, value: "5" },
      ]);
      expect(submitted, propName).toEqual(["5"]);
    }
    wrapper.unmount();
    vi.restoreAllMocks();
  }
});

it("delivers raw same-tick input events when a host attaches onInput/onInputOnce and dispatches from a post-flush watcher (a10.1)", async () => {
  for (const propName of ["onInput", "onInputOnce"] as const) {
    const armed = ref(false);
    const seen: Array<{ customError: boolean; value: string }> = [];
    const formRef = ref<HTMLFormElement>();
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_123);
    const Host = defineComponent(() => {
      watch(armed, active => {
        if (!active) return;
        const input = formRef.value!.querySelector("input")!;
        input.value = "11";
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }, { flush: "post" });
      return () => h("form", { ref: formRef }, [
        h(J3NumberField, {
          name: "workers",
          label: "Workers",
          min: 0,
          max: 10,
          modelValue: 2,
          ...(armed.value ? {
            [propName](event: Event) {
              const target = event.target as HTMLInputElement;
              seen.push({ customError: target.validity.customError, value: target.value });
            },
          } : {}),
        }),
      ]);
    });
    const wrapper = mount(Host, { attachTo: document.body });
    armed.value = true;
    await nextTick();
    expect(seen, propName).toEqual([{ customError: true, value: "11" }]);
    wrapper.unmount();
    vi.restoreAllMocks();
  }
});

// #904: a server cannot read "1,234" or "−5" (U+2212).
it("gives a native form the plain number once under its name, and nothing while disabled (#904)", async () => {
  const props = ref<{ modelValue: number; disabled?: boolean }>({ modelValue: 1234 });
  const off = ref(false);
  const wrapper = mount(defineComponent(() => () => h("form", [
    h(J3Fieldset, { legend: "Limits", disabled: off.value }, () =>
      h(J3NumberField, { name: "limit", label: "Limit", min: -5000, max: 5000, step: 0.5, ...props.value })),
  ])), { attachTo: document.body });
  const sent = () => new FormData(wrapper.get("form").element as HTMLFormElement).getAll("limit");
  const input = wrapper.get<HTMLInputElement>("input.j3-number-field-input");
  expect(input.element.value).toBe("1,234");
  expect(sent()).toEqual(["1234"]);
  for (const [modelValue, shown, plain] of [[-5, "−5", "-5"], [-1234.5, "−1,234.5", "-1234.5"], [0, "0", "0"]] as const) {
    props.value = { modelValue };
    await nextTick();
    expect(input.element.value).toBe(shown);
    expect(sent()).toEqual([plain]);
  }
  await input.setValue("2345");
  expect(input.element.value).toBe("2,345");
  expect(sent()).toEqual(["2345"]);
  // A refused draft blocks the submit and is sent as typed; so is an empty one.
  await input.setValue("9999");
  expect(input.element.validity.customError).toBe(true);
  expect(sent()).toEqual(["9999"]);
  await input.setValue("");
  expect(sent()).toEqual([""]);
  await input.setValue("7");
  expect(sent()).toEqual(["7"]);

  props.value = { modelValue: 7, disabled: true };
  await nextTick();
  expect(sent()).toEqual([]);
  props.value = { modelValue: 7 };
  off.value = true;
  await nextTick();
  expect(sent()).toEqual([]);
  off.value = false;
  await nextTick();
  expect(sent()).toEqual(["7"]);
  wrapper.unmount();
});

it("adds no hidden input without a name and passes the form attribute to both inputs (#904)", () => {
  const plain = field();
  expect(plain.findAll("input")).toHaveLength(1);
  const wrapper = mount(J3NumberField, {
    props: { label: "Limit", min: 0, max: 5000, modelValue: 1234 }, attrs: { name: "limit", form: "order" },
  });
  const [shown, hidden] = wrapper.findAll("input");
  expect(shown!.attributes("form")).toBe("order");
  expect(shown!.attributes("name")).toBeUndefined();
  expect(hidden!.attributes()).toMatchObject({ type: "hidden", name: "limit", form: "order", value: "1234" });
  wrapper.unmount();
});

it("goes back to its first value when the form is reset, unless the app cancels the reset (#904)", async () => {
  const model = ref(1234);
  const cancel = ref(true);
  const wrapper = mount(defineComponent(() => () => h("form", {
    onReset(event: Event) { if (cancel.value) event.preventDefault(); },
  }, [
    h(J3NumberField, {
      name: "limit", label: "Limit", min: 0, max: 5000, modelValue: model.value,
      "onUpdate:modelValue": (next: number) => { model.value = next; },
    }),
    h(J3NumberField, { name: "free", label: "Free", min: 2, max: 9 }),
  ])), { attachTo: document.body });
  const form = wrapper.get("form").element as HTMLFormElement;
  const [limit, free] = wrapper.findAll<HTMLInputElement>("input.j3-number-field-input");
  const sent = () => [...new FormData(form).entries()];
  await limit!.setValue("2345");
  await free!.setValue("7");
  form.dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
  await nextTick();
  expect(model.value).toBe(2345);
  expect(sent()).toEqual([["limit", "2345"], ["free", "7"]]);

  await limit!.setValue("9999");
  await limit!.trigger("blur");
  expect(wrapper.find("[role=alert]").exists()).toBe(true);
  cancel.value = false;
  form.reset();
  await nextTick();
  expect(model.value).toBe(1234);
  expect([limit!.element.value, free!.element.value]).toEqual(["1,234", "2"]);
  expect(sent()).toEqual([["limit", "1234"], ["free", "2"]]);
  expect(limit!.element.validity.customError).toBe(false);
  expect(wrapper.find("[role=alert]").exists()).toBe(false);
  wrapper.unmount();
});
