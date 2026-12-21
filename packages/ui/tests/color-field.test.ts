import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { components, J3ColorField, J3Field, J3Fieldset, J3Popover, type J3ColorFieldEvents } from "../src/index";
import {
  DEFAULT_COLOR_SWATCHES,
  hexToHsva,
  hsvaToHex,
  isValidHexColor,
  relativeLuminance,
  resolveSwatchName,
} from "../src/metadata/color-field";
import { readUiStyles } from "./helpers/styles";

const rect = (top: number, left: number, height = 32, width = 32) => ({
  top,
  left,
  height,
  width,
  bottom: top + height,
  right: left + width,
});

let openPopovers: Set<Element>;

beforeEach(() => {
  openPopovers = new Set();
  vi.spyOn(HTMLElement.prototype, "matches").mockImplementation(function (this: HTMLElement, selector: string) {
    if (selector === ":popover-open") return openPopovers.has(this);
    return Element.prototype.matches.call(this, selector);
  });
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) {
      openPopovers.add(this);
    },
    hidePopover(this: HTMLElement) {
      openPopovers.delete(this);
    },
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 266, 272) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const mountColorField = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) =>
  mount(J3ColorField, {
    props: { label: "Accent", modelValue: "#f73f35", ...props },
    attrs,
    attachTo: document.body,
  });

const emitted = (wrapper: ReturnType<typeof mountColorField>) =>
  (wrapper.emitted("update:modelValue") ?? []).map(([value]) => value);

const mockRect = (el: HTMLElement, { left = 100, top = 50, width = 200, height = 120 } = {}) => {
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    x: left,
    y: top,
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    toJSON: () => ({}),
  } as DOMRect);
  return el;
};

it("J3ColorField: exported and registered in plugin components", () => {
  expect(J3ColorField).toBeDefined();
  expect(components.J3ColorField).toBe(J3ColorField);
});

it("J3ColorField: pure colour helpers validate hex, compute luminance, names and HSVA round-trips", () => {
  expect(isValidHexColor("#f73f35")).toBe(true);
  expect(isValidHexColor("#F73F3580")).toBe(true);
  expect(isValidHexColor("#00000000")).toBe(true);
  expect(isValidHexColor("#f00")).toBe(false);
  expect(isValidHexColor("f73f35")).toBe(false);
  expect(isValidHexColor("#1234567")).toBe(false);
  expect(isValidHexColor("")).toBe(false);

  expect(relativeLuminance("#000000")).toBe(0);
  expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 5);
  expect(relativeLuminance("#f73f35")).toBeGreaterThan(0.179);
  expect(relativeLuminance("#000000")).toBeLessThan(0.1);
  expect(relativeLuminance("#ffffff00")).toBe(0);

  expect(resolveSwatchName("#f73f35")).toBe("Red #f73f35");
  expect(resolveSwatchName("#000000")).toBe("Black #000000");
  expect(resolveSwatchName("#123456")).toBe("Colour #123456");
  expect(resolveSwatchName("#123456", { "#123456": "Slate" })).toBe("Slate #123456");
  expect(resolveSwatchName("#ABCDEF", { "#abcdef": "Ice" })).toBe("Ice #ABCDEF");

  const hsva = hexToHsva("#f73f35");
  expect(hsva.h).toBe(3);
  expect(hsva.a).toBe(100);
  expect(hsvaToHex(hsva.h, hsva.s, hsva.v, hsva.a, false)).toBe("#f73f35");
  expect(hsvaToHex(hsva.h, hsva.s, hsva.v, 100, true)).toBe("#f73f35ff");
  expect(hsvaToHex(hsva.h, hsva.s, hsva.v, 50, false)).toBe("#f73f3580");
  expect(hexToHsva("#000000", 210).h).toBe(210);
});

it("J3ColorField: renders 16 px preview chip, hex input, picker button and 6 default swatches with dark ring", () => {
  const wrapper = mountColorField();
  const input = wrapper.get(".j3-text-field-input");
  expect((input.element as HTMLInputElement).value).toBe("#f73f35");
  expect(input.attributes("placeholder")).toBe("#rrggbb");

  const preview = wrapper.get(".j3-color-field-preview");
  expect(preview.attributes("aria-hidden")).toBe("true");
  expect(preview.classes()).not.toContain("j3-color-field-preview--dark");

  const openBtn = wrapper.get("button.j3-color-field-open");
  expect(openBtn.attributes("aria-label")).toBe("Open picker");
  expect(openBtn.attributes("aria-expanded")).toBe("false");

  const group = wrapper.get('[role="radiogroup"]');
  expect(group.attributes("aria-label")).toBe("Accent swatches");

  const swatches = wrapper.findAll('[role="radio"]');
  expect(swatches).toHaveLength(DEFAULT_COLOR_SWATCHES.length);
  expect(swatches[0].attributes("aria-label")).toBe("Red #f73f35");
  expect(swatches[0].attributes("aria-checked")).toBe("true");
  expect(swatches[0].attributes("tabindex")).toBe("0");
  expect(swatches[0].find('[data-j3-cmp="J3Icon"]').exists()).toBe(true);

  expect(swatches[5].attributes("aria-label")).toBe("Black #000000");
  expect(swatches[5].attributes("aria-checked")).toBe("false");
  expect(swatches[5].attributes("tabindex")).toBe("-1");
  expect(swatches[5].classes()).toContain("j3-color-field-swatch--dark");
});

it("J3ColorField: invalid text stays in the field while model and preview keep the last valid colour", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Series colour",
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get(".j3-text-field-input");

  await input.setValue("#F00");
  await nextTick();
  expect((input.element as HTMLInputElement).value).toBe("#F00");
  expect(colour.value).toBe("#f73f35");
  expect(wrapper.get('[role="alert"]').text()).toBe("× Enter #rrggbb or #rrggbbaa.");
  expect(wrapper.get(".j3-color-field-preview").attributes("style")).toMatch(/#f73f35|rgb\(247,\s*63,\s*53\)/i);

  await input.setValue("#82d9a0");
  await nextTick();
  expect(colour.value).toBe("#82d9a0");
  expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  expect(wrapper.findAll('[role="radio"]')[2].attributes("aria-checked")).toBe("true");

  // Initial invalid modelValue keeps #000000 as fallback preview with dark ring
  const invalidInit = mountColorField({ modelValue: "#F00" });
  expect((invalidInit.get(".j3-text-field-input").element as HTMLInputElement).value).toBe("#F00");
  expect(invalidInit.get('[role="alert"]').text()).toBe("× Enter #rrggbb or #rrggbbaa.");
  expect(invalidInit.get(".j3-color-field-preview").classes()).toContain("j3-color-field-preview--dark");
  expect(invalidInit.findAll('[role="radio"]')[5].attributes("aria-checked")).toBe("true");
});

it("J3ColorField: hex typing honours IME isComposing guard and commits on compositionend", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const updates: Array<string | undefined> = [];
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Accent",
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        updates.push(next);
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const inputEl = wrapper.get(".j3-text-field-input").element as HTMLInputElement;

  inputEl.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  inputEl.value = "#82d";
  inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await nextTick();
  // During composition: no error flash and no model update
  expect(inputEl.value).toBe("#82d");
  expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  expect(updates).toEqual([]);

  inputEl.value = "#82d9a0";
  inputEl.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "#82d9a0" }));
  await nextTick();
  expect(colour.value).toBe("#82d9a0");
  expect(updates).toEqual(["#82d9a0"]);
  expect(wrapper.find('[role="alert"]').exists()).toBe(false);

  // Composition ending on an invalid string reports the validation error without changing the model
  inputEl.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  inputEl.value = "红";
  inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await nextTick();
  expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  inputEl.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "红" }));
  await nextTick();
  expect(colour.value).toBe("#82d9a0");
  expect(wrapper.get('[role="alert"]').text()).toBe("× Enter #rrggbb or #rrggbbaa.");
});

it("J3ColorField: swatch radiogroup supports click, arrow wrap, Home and End with focus movement", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Accent",
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const swatches = () => wrapper.findAll('[role="radio"]');

  await swatches()[1].trigger("click");
  expect(colour.value).toBe("#ffa2a7");
  expect(swatches()[1].attributes("aria-checked")).toBe("true");
  expect(swatches()[1].attributes("tabindex")).toBe("0");

  await swatches()[1].trigger("keydown", { key: "ArrowRight" });
  expect(colour.value).toBe("#82d9a0");
  expect(document.activeElement).toBe(swatches()[2].element);

  await swatches()[2].trigger("keydown", { key: "End" });
  expect(colour.value).toBe("#000000");
  expect(document.activeElement).toBe(swatches()[5].element);

  // Wrap past end back to first
  await swatches()[5].trigger("keydown", { key: "ArrowDown" });
  expect(colour.value).toBe("#f73f35");
  expect(document.activeElement).toBe(swatches()[0].element);

  // Wrap before start back to last
  await swatches()[0].trigger("keydown", { key: "ArrowLeft" });
  expect(colour.value).toBe("#000000");
  expect(document.activeElement).toBe(swatches()[5].element);

  await swatches()[5].trigger("keydown", { key: "Home" });
  expect(colour.value).toBe("#f73f35");
  expect(document.activeElement).toBe(swatches()[0].element);
});

it("J3ColorField: swatchesOnly hides text field and picker while keeping swatches and focus()", async () => {
  const wrapper = mountColorField({ swatchesOnly: true, modelValue: "#82b4ff", error: "Pick a brand swatch." });
  expect(wrapper.find(".j3-text-field").exists()).toBe(false);
  expect(wrapper.find("button.j3-color-field-open").exists()).toBe(false);
  const swatches = wrapper.findAll('[role="radio"]');
  expect(swatches).toHaveLength(6);
  expect(swatches[3].attributes("aria-checked")).toBe("true");
  expect(wrapper.get('[role="alert"]').text()).toBe("× Pick a brand swatch.");

  (wrapper.vm as unknown as { focus: () => void }).focus();
  expect(document.activeElement).toBe(swatches[3].element);
});

it("J3ColorField: disabled and readonly block edits while readonly keeps hex input focusable", async () => {
  const disabled = mountColorField({ disabled: true, modelValue: "#f73f35" });
  expect(disabled.get(".j3-text-field-input").attributes("disabled")).toBeDefined();
  expect(disabled.get("button.j3-color-field-open").attributes("disabled")).toBeDefined();
  for (const s of disabled.findAll('[role="radio"]')) {
    expect(s.attributes("disabled")).toBeDefined();
  }
  await disabled.findAll('[role="radio"]')[1].trigger("click");
  await disabled.findAll('[role="radio"]')[0].trigger("keydown", { key: "ArrowRight" });
  expect(emitted(disabled)).toEqual([]);

  const readonly = mountColorField({ readonly: true, modelValue: "#f73f35" });
  expect(readonly.get(".j3-text-field-input").attributes("disabled")).toBeUndefined();
  expect(readonly.get(".j3-text-field-input").attributes("readonly")).toBeDefined();
  expect(readonly.get("button.j3-color-field-open").attributes("disabled")).toBeDefined();
  await readonly.findAll('[role="radio"]')[1].trigger("click");
  expect(emitted(readonly)).toEqual([]);
});

it("J3ColorField: popover SV pad keyboard + pointer drag with Escape restore, Hue/Opacity ranges, and opacity #rrggbbaa", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Accent",
      opacity: true,
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });

  await wrapper.get("button.j3-color-field-open").trigger("click");
  await nextTick();
  const sv = wrapper.get(".j3-color-field-sv");
  expect(sv.attributes("role")).toBe("slider");
  expect(sv.attributes("aria-label")).toBe("Saturation and value");

  // Keyboard step on SV pad (1% and 10% with Shift) emits #rrggbbaa when opacity=true
  const beforeKey = colour.value;
  await sv.trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  expect(colour.value).toMatch(/^#[0-9a-f]{8}$/);
  expect(colour.value).not.toBe(beforeKey);

  // Pointer drag + Escape restore on SV pad
  const beforeDrag = colour.value;
  const svEl = mockRect(sv.element as HTMLElement, { left: 100, top: 50, width: 200, height: 100 });
  svEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200, clientY: 100, bubbles: true }));
  await nextTick();
  expect(colour.value).not.toBe(beforeDrag);
  expect(document.activeElement).toBe(svEl);

  // Escape during drag restores pre-drag colour and keeps popover open
  const esc = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  window.dispatchEvent(esc);
  await nextTick();
  expect(esc.defaultPrevented).toBe(true);
  expect(colour.value).toBe(beforeDrag);
  expect(wrapper.find(".j3-color-field-picker").exists()).toBe(true);

  // Hue and Opacity ranges update the hex value
  const sliders = wrapper.findAll('.j3-color-field-picker .j3-range [role="slider"]');
  expect(sliders).toHaveLength(2);
  expect(sliders[0].attributes("aria-label")).toBe("Hue");
  expect(sliders[1].attributes("aria-label")).toBe("Opacity (%)");

  await sliders[1].trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  expect(colour.value?.endsWith("e6")).toBe(true);
});

it("J3ColorField: wires enclosing J3Field/J3Fieldset and isolates nested popover controls from J3Field context", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const Host = defineComponent(() => () =>
    h(J3Field, { label: "Brand colour", hint: "Used for chart accents.", required: true, error: "Contrast too low." }, () =>
      h(J3ColorField, {
        modelValue: colour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          colour.value = next;
        },
      }),
    ),
  );
  const wrapper = mount(Host, { attachTo: document.body });

  // Outer J3Field owns the label; outer J3TextField drops duplicate label and takes field.id
  expect(wrapper.findAll(".j3-text-field-label")).toHaveLength(0);
  const fieldLabel = wrapper.get("label.j3-field-label");
  const outerInput = wrapper.get(".j3-color-field-field .j3-text-field-input");
  const fieldId = fieldLabel.attributes("for")!;
  expect(outerInput.attributes("id")).toBe(fieldId);
  expect(outerInput.attributes("aria-invalid")).toBe("true");
  expect(outerInput.attributes("required")).toBeDefined();

  // Open popover: inner Hue, Opacity, and Hex controls MUST have unique IDs and visible labels (isolated from outer J3Field)
  await wrapper.get("button.j3-color-field-open").trigger("click");
  await nextTick();

  const allWithFieldId = wrapper.element.querySelectorAll(`[id="${CSS.escape(fieldId)}"]`);
  expect(allWithFieldId).toHaveLength(1);

  const picker = wrapper.get(".j3-color-field-picker");
  expect(picker.findAll(".j3-range-name").map((el) => el.text())).toEqual(["Hue", "Opacity (%)"]);
  expect(picker.get(".j3-text-field-label").text()).toBe("Hex");
  const innerInput = picker.get(".j3-text-field-input");
  expect(innerInput.attributes("id")).not.toBe(fieldId);
  expect(innerInput.attributes("required")).toBeUndefined();

  // Disabled J3Fieldset disables input, picker button and swatches
  const DisabledHost = defineComponent(() => () =>
    h(J3Fieldset, { legend: "Palette", disabled: true }, () =>
      h(J3Field, { label: "Brand colour" }, () => h(J3ColorField, { modelValue: "#f73f35" })),
    ),
  );
  const disabledWrapper = mount(DisabledHost, { attachTo: document.body });
  expect(disabledWrapper.get(".j3-text-field-input").attributes("disabled")).toBeDefined();
  expect(disabledWrapper.get("button.j3-color-field-open").attributes("disabled")).toBeDefined();
  expect(disabledWrapper.findAll('[role="radio"]')[0].attributes("disabled")).toBeDefined();
});

it("J3ColorField: hydrates SSR markup without mismatch warnings or duplicate IDs", async () => {
  const tree = defineComponent(() => () =>
    h(J3Field, { label: "Series colour", hint: "Hex or swatch." }, () =>
      h(J3ColorField, { modelValue: "#ffa2a7" }),
    ),
  );
  const html = await renderToString(createSSRApp(tree).use(UI));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(warn.mock.calls.map((a) => String(a[0])).filter((t) => /hydration|mismatch/i.test(t))).toEqual([]);
  expect((host.querySelector(".j3-text-field-input") as HTMLInputElement).value).toBe("#ffa2a7");
  app.unmount();
  host.remove();
});

it("J3ColorField: CSS contains zero literal colours and uses rem-only font sizes and line heights", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  ([^{\n]*\.j3-color-field[^{]*)\{([^}]*)\}/g)];
  expect(rules.length).toBeGreaterThan(5);
  for (const [, , body] of rules) {
    expect(body).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
    const textDecls = body.match(/(?:^|[\s;])(?:font|font-size|line-height):[^;]+;/g) ?? [];
    for (const decl of textDecls) {
      expect(decl, decl).not.toMatch(/\d(?:\.\d+)?px/);
    }
  }
});

it("J3ColorField: controlled parent rejecting updates keeps preview, input and HSVA bound to modelValue", async () => {
  // Controlled parent ignores onUpdate:modelValue (both omitted and no-op rejecting listener) across SV, Hue and Opacity
  const wrapper = mount(
    defineComponent(() => () =>
      h(J3ColorField, {
        label: "Accent",
        modelValue: "#f73f35",
        opacity: true,
        "onUpdate:modelValue": () => {},
      }),
    ),
    { attachTo: document.body },
  );
  await wrapper.get("button.j3-color-field-open").trigger("click");
  await nextTick();
  await nextTick();

  const sv = wrapper.get(".j3-color-field-sv");
  const sliders = wrapper.findAll('.j3-color-field-picker .j3-range [role="slider"]');
  const input = wrapper.get(".j3-color-field-field .j3-text-field-input").element as HTMLInputElement;
  const preview = wrapper.get(".j3-color-field-preview");

  // SV keyboard rejected
  await sv.trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  await nextTick();
  await nextTick();
  expect(input.value).toBe("#f73f35");
  expect(preview.attributes("style")).toMatch(/#f73f35|rgb\(247,\s*63,\s*53\)/i);

  // SV pointer drag rejected
  const svEl = mockRect(sv.element as HTMLElement, { left: 100, top: 50, width: 200, height: 100 });
  svEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 120, clientY: 130, bubbles: true }));
  svEl.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 110, clientY: 140, bubbles: true }));
  svEl.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, clientX: 110, clientY: 140, bubbles: true }));
  await nextTick();
  await nextTick();
  expect(input.value).toBe("#f73f35");
  expect(preview.attributes("style")).toMatch(/#f73f35|rgb\(247,\s*63,\s*53\)/i);

  // Hue and Opacity slider updates rejected
  await sliders[0].trigger("keydown", { key: "ArrowRight", shiftKey: true });
  await nextTick();
  await nextTick();
  expect(input.value).toBe("#f73f35");
  await sliders[1].trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  await nextTick();
  await nextTick();
  expect(input.value).toBe("#f73f35");
  expect(wrapper.findAll('[role="radio"]')[0].attributes("aria-checked")).toBe("true");
});

it("J3ColorField: SV Escape rollback restores unset modelValue (undefined) without emitting an invalid draft", async () => {
  const colour = ref<string | undefined>(undefined);
  const updates: Array<string | undefined> = [];
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Accent",
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        updates.push(next);
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const input = wrapper.get(".j3-text-field-input");

  await input.setValue("#123");
  await nextTick();
  expect(colour.value).toBeUndefined();
  expect(updates).toEqual([]);

  await wrapper.get("button.j3-color-field-open").trigger("click");
  await nextTick();
  const svEl = mockRect(wrapper.get(".j3-color-field-sv").element as HTMLElement, { left: 100, top: 50, width: 200, height: 100 });
  svEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200, clientY: 100, bubbles: true }));
  svEl.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 260, clientY: 70, bubbles: true }));
  await nextTick();
  expect(colour.value).toMatch(/^#[0-9a-f]{6}$/);

  const esc = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  window.dispatchEvent(esc);
  await nextTick();
  expect(esc.defaultPrevented).toBe(true);
  expect(colour.value).toBeUndefined();
  expect(updates.at(-1)).toBeUndefined();
  expect(updates).not.toContain("#123");
  expect((input.element as HTMLInputElement).value).toBe("#123");
});

it("J3ColorField: toggling swatchesOnly or disabled mid-drag cleans up drag/Escape listeners and popover open state", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const swatchesOnly = ref(false);
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Accent",
      swatchesOnly: swatchesOnly.value,
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });

  await wrapper.get("button.j3-color-field-open").trigger("click");
  await nextTick();
  const svEl = mockRect(wrapper.get(".j3-color-field-sv").element as HTMLElement, { left: 100, top: 50, width: 200, height: 100 });
  svEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200, clientY: 100, bubbles: true }));
  await nextTick();
  const midDragColour = colour.value;
  expect(midDragColour).not.toBe("#f73f35");

  // Switch to swatchesOnly mid-drag: drag listener must detach and open must reset
  swatchesOnly.value = true;
  await nextTick();

  const esc = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  window.dispatchEvent(esc);
  await nextTick();
  expect(esc.defaultPrevented).toBe(false);
  expect(colour.value).toBe(midDragColour);

  // Switching back to full mode must NOT reopen the stale popover
  swatchesOnly.value = false;
  await nextTick();
  expect(wrapper.get("button.j3-color-field-open").attributes("aria-expanded")).toBe("false");

  // Disabling or making readonly mid-IME composition clears outerComposing so typing after unlock commits normally
  const disabled = ref(false);
  const readonly = ref(false);
  const lockColour = ref("#f73f35");
  const LockHost = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Accent",
      disabled: disabled.value,
      readonly: readonly.value,
      modelValue: lockColour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        if (next !== undefined) lockColour.value = next;
      },
    }),
  );
  const lockWrapper = mount(LockHost, { attachTo: document.body });
  const lockInput = lockWrapper.get(".j3-text-field-input");
  const lockInputEl = lockInput.element as HTMLInputElement;

  lockInputEl.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  lockInputEl.value = "#82d";
  lockInputEl.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await nextTick();
  disabled.value = true;
  await nextTick();
  disabled.value = false;
  await nextTick();
  await lockInput.setValue("#82d9a0");
  await nextTick();
  expect(lockColour.value).toBe("#82d9a0");

  lockInputEl.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  lockInputEl.value = "#ffa";
  lockInputEl.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await nextTick();
  readonly.value = true;
  await nextTick();
  readonly.value = false;
  await nextTick();
  await lockInput.setValue("#ffa2a7");
  await nextTick();
  expect(lockColour.value).toBe("#ffa2a7");
});

it("J3ColorField: IME composition works on the outer hex input even when mounted inside a J3Popover", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const updates: Array<string | undefined> = [];
  const Host = defineComponent(() => () =>
    h(J3Popover, { open: true, label: "Filter settings" }, {
      trigger: () => h("button", { type: "button" }, "Open host popover"),
      default: () =>
        h(J3ColorField, {
          label: "Accent",
          modelValue: colour.value,
          "onUpdate:modelValue": (next: string | undefined) => {
            updates.push(next);
            colour.value = next;
          },
        }),
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  await nextTick();

  const inputEl = wrapper.get(".j3-color-field-field .j3-text-field-input").element as HTMLInputElement;
  inputEl.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  inputEl.value = "#82d";
  inputEl.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  await nextTick();
  expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  expect(updates).toEqual([]);

  inputEl.value = "#82d9a0";
  inputEl.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "#82d9a0" }));
  await nextTick();
  expect(colour.value).toBe("#82d9a0");
  expect(updates).toEqual(["#82d9a0"]);
});

it("J3ColorField: native form submission and constraint validation work for normal and swatchesOnly modes", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const Host = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Accent",
        name: "accent",
        required: true,
        modelValue: colour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          colour.value = next;
        },
      }),
    ]),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const form = wrapper.get("form").element as HTMLFormElement;
  const input = wrapper.get(".j3-text-field-input");

  // Valid initial state submits committed hex via hidden input (visible input carries no name)
  expect(input.attributes("name")).toBeUndefined();
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get("accent")).toBe("#f73f35");

  // Invalid draft blocks native form validity and never leaks invalid text into FormData
  await input.setValue("#123");
  await nextTick();
  expect((input.element as HTMLInputElement).validity.valid).toBe(false);
  expect(form.checkValidity()).toBe(false);
  expect(new FormData(form).get("accent")).toBe("#f73f35");

  // Valid edit clears custom validity and updates FormData
  await input.setValue("#82d9a0");
  await nextTick();
  expect((input.element as HTMLInputElement).validity.valid).toBe(true);
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).get("accent")).toBe("#82d9a0");

  // swatchesOnly mode participates in FormData, keeps unset radios unchecked, and routes validation focus to visible radio
  const swColour = ref<string | undefined>(undefined);
  const SwatchesHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Brand palette",
        name: "brand",
        swatchesOnly: true,
        required: true,
        modelValue: swColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          swColour.value = next;
        },
      }),
    ]),
  );
  const swWrapper = mount(SwatchesHost, { attachTo: document.body });
  const swForm = swWrapper.get("form").element as HTMLFormElement;
  const swRadios = swWrapper.findAll('[role="radio"]');
  expect(swRadios.every((r) => r.attributes("aria-checked") === "false")).toBe(true);
  expect(swRadios[0].attributes("tabindex")).toBe("0");
  // Passive checkValidity() must NOT steal focus from another control (a4.1)
  const unrelated = document.body.appendChild(document.createElement("input"));
  unrelated.focus();
  expect(swForm.checkValidity()).toBe(false);
  expect(document.activeElement).toBe(unrelated);
  expect(new FormData(swForm).get("brand")).toBe("");
  // When the browser focuses the validator input (e.g. reportValidity/requestSubmit), focus redirects to the visible swatch radio
  (swWrapper.get(".j3-color-field-validity").element as HTMLInputElement).focus();
  await nextTick();
  expect(document.activeElement).toBe(swRadios[0].element);
  unrelated.remove();

  // Out-of-palette value (including RGBA with matching RGB prefix) in required swatchesOnly keeps radios unchecked and invalid (a4.4, a5.2)
  const outOfPalette = mount(
    defineComponent(() => () =>
      h("form", null, [h(J3ColorField, { label: "Brand", name: "oop", swatchesOnly: true, required: true, modelValue: "#123456" })]),
    ),
    { attachTo: document.body },
  );
  const oopForm = outOfPalette.get("form").element as HTMLFormElement;
  expect(outOfPalette.findAll('[role="radio"]').every((r) => r.attributes("aria-checked") === "false")).toBe(true);
  expect(oopForm.checkValidity()).toBe(false);
  expect(new FormData(oopForm).get("oop")).toBe("");

  const rgbaPrefix = mount(
    defineComponent(() => () =>
      h("form", null, [
        h(J3ColorField, {
          label: "Opaque only",
          name: "rgba-prefix",
          swatchesOnly: true,
          required: true,
          colors: ["#f73f35"],
          modelValue: "#f73f3580",
        }),
      ]),
    ),
    { attachTo: document.body },
  );
  const rgbaForm = rgbaPrefix.get("form").element as HTMLFormElement;
  expect(rgbaPrefix.findAll('[role="radio"]')[0].attributes("aria-checked")).toBe("false");
  expect(rgbaForm.checkValidity()).toBe(false);
  expect(new FormData(rgbaForm).get("rgba-prefix")).toBe("");

  await swRadios[2].trigger("click");
  await nextTick();
  expect(swColour.value).toBe("#82d9a0");
  expect(swRadios[2].attributes("aria-checked")).toBe("true");
  expect(swForm.checkValidity()).toBe(true);
  expect(new FormData(swForm).get("brand")).toBe("#82d9a0");

  // Untouched optional unset field does not display format alert on mount and is natively valid (a4.5)
  const untouchedOpt = mount(
    defineComponent(() => () =>
      h("form", null, [h(J3ColorField, { label: "Optional unset", name: "opt-unset" })]),
    ),
    { attachTo: document.body },
  );
  expect(untouchedOpt.find('[role="alert"]').exists()).toBe(false);
  expect((untouchedOpt.get("form").element as HTMLFormElement).checkValidity()).toBe(true);

  // Named optional field initially set to #f73f35: clearing text blocks submit so FormData never silently submits stale #f73f35
  const optColour = ref<string | undefined>("#f73f35");
  const OptHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Optional accent",
        name: "opt",
        modelValue: optColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          optColour.value = next;
        },
      }),
    ]),
  );
  const optWrapper = mount(OptHost, { attachTo: document.body });
  const optForm = optWrapper.get("form").element as HTMLFormElement;
  const optInput = optWrapper.get(".j3-text-field-input");
  await optInput.setValue("");
  await nextTick();
  expect((optInput.element as HTMLInputElement).validity.valid).toBe(false);
  expect(optForm.checkValidity()).toBe(false);

  // Controlled parent rejecting a syntactically valid text edit reconciles displayed input with accepted modelValue and FormData
  const RejectFormHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Locked accent",
        name: "locked",
        modelValue: "#f73f35",
        "onUpdate:modelValue": () => {},
      }),
    ]),
  );
  const rejectWrapper = mount(RejectFormHost, { attachTo: document.body });
  const rejectForm = rejectWrapper.get("form").element as HTMLFormElement;
  const rejectInput = rejectWrapper.get(".j3-text-field-input");
  await rejectInput.setValue("#82d9a0");
  await nextTick();
  await nextTick();
  expect((rejectInput.element as HTMLInputElement).value).toBe("#f73f35");
  expect(new FormData(rejectForm).get("locked")).toBe("#f73f35");
  expect(rejectForm.checkValidity()).toBe(true);

  // Native form reset respects event.preventDefault() (a4.2), restores initial unset/disabled state when accepted (a4.3)
  const resetColour = ref<string | undefined>("#f73f35");
  const preventReset = ref(true);
  const resetDisabled = ref(false);
  const ResetHost = defineComponent(() => () =>
    h(
      "form",
      {
        onReset: (ev: Event) => {
          if (preventReset.value) ev.preventDefault();
        },
      },
      [
        h(J3ColorField, {
          label: "Resettable accent",
          name: "resettable",
          disabled: resetDisabled.value,
          modelValue: resetColour.value,
          "onUpdate:modelValue": (next: string | undefined) => {
            resetColour.value = next;
          },
        }),
      ],
    ),
  );
  const resetWrapper = mount(ResetHost, { attachTo: document.body });
  const resetForm = resetWrapper.get("form").element as HTMLFormElement;
  await resetWrapper.get(".j3-text-field-input").setValue("#82d9a0");
  await nextTick();
  expect(resetColour.value).toBe("#82d9a0");

  // Cancelled reset at form level leaves model, visible value, and FormData intact
  resetForm.reset();
  await nextTick();
  expect(resetColour.value).toBe("#82d9a0");
  expect((resetWrapper.get(".j3-text-field-input").element as HTMLInputElement).value).toBe("#82d9a0");
  expect(new FormData(resetForm).get("resettable")).toBe("#82d9a0");

  // Cancelled reset at window bubble level also leaves model, visible value, and FormData intact (a5.1)
  preventReset.value = false;
  await nextTick();
  const onWindowReset = (ev: Event) => ev.preventDefault();
  window.addEventListener("reset", onWindowReset);
  resetForm.reset();
  await nextTick();
  window.removeEventListener("reset", onWindowReset);
  expect(resetColour.value).toBe("#82d9a0");
  expect((resetWrapper.get(".j3-text-field-input").element as HTMLInputElement).value).toBe("#82d9a0");
  expect(new FormData(resetForm).get("resettable")).toBe("#82d9a0");

  // Accepted reset whose form listener calls stopPropagation() still resets model and FormData (a5.1)
  const stopOnly = (ev: Event) => ev.stopPropagation();
  resetForm.addEventListener("reset", stopOnly);
  resetForm.reset();
  await nextTick();
  resetForm.removeEventListener("reset", stopOnly);
  expect(resetColour.value).toBe("#f73f35");
  expect((resetWrapper.get(".j3-text-field-input").element as HTMLInputElement).value).toBe("#f73f35");
  expect(new FormData(resetForm).get("resettable")).toBe("#f73f35");

  // Accepted reset (even while disabled) restores initial value
  await resetWrapper.get(".j3-text-field-input").setValue("#82d9a0");
  await nextTick();
  resetDisabled.value = true;
  await nextTick();
  resetForm.reset();
  await nextTick();
  resetDisabled.value = false;
  await nextTick();
  expect(resetColour.value).toBe("#f73f35");
  expect((resetWrapper.get(".j3-text-field-input").element as HTMLInputElement).value).toBe("#f73f35");
  expect(new FormData(resetForm).get("resettable")).toBe("#f73f35");

  // Accepted reset on an initially unset optional field also restores #000000 preview fallback on first nextTick even with stopPropagation (a6.2)
  const unsetResetColour = ref<string | undefined>(undefined);
  const UnsetResetHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Optional reset",
        name: "opt-reset",
        modelValue: unsetResetColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          unsetResetColour.value = next;
        },
      }),
    ]),
  );
  const unsetResetWrapper = mount(UnsetResetHost, { attachTo: document.body });
  const unsetForm = unsetResetWrapper.get("form").element as HTMLFormElement;
  await unsetResetWrapper.get(".j3-text-field-input").setValue("#82d9a0");
  await nextTick();
  expect(unsetResetColour.value).toBe("#82d9a0");
  const stopUnset = (ev: Event) => ev.stopPropagation();
  unsetForm.addEventListener("reset", stopUnset);
  unsetForm.reset();
  await nextTick();
  unsetForm.removeEventListener("reset", stopUnset);
  expect(unsetResetColour.value).toBeUndefined();
  expect((unsetResetWrapper.get(".j3-text-field-input").element as HTMLInputElement).value).toBe("");
  expect(unsetResetWrapper.get(".j3-color-field-preview").attributes("style")).toMatch(/#000000|rgb\(0,\s*0,\s*0\)/i);

  // a6.1: requestSubmit() called inside a reset listener before later cancellation does not prematurely flush reset
  const midSubmitValues: string[] = [];
  const midColour = ref<string | undefined>("#f73f35");
  const MidHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          midSubmitValues.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("mid") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Mid-reset",
          name: "mid",
          modelValue: midColour.value,
          "onUpdate:modelValue": (next: string | undefined) => {
            midColour.value = next;
          },
        }),
      ],
    ),
  );
  const midWrapper = mount(MidHost, { attachTo: document.body });
  const midForm = midWrapper.get("form").element as HTMLFormElement;
  await midWrapper.get(".j3-text-field-input").setValue("#82d9a0");
  await nextTick();
  const onMidResetForm = () => midForm.requestSubmit();
  const onMidResetWin = (ev: Event) => ev.preventDefault();
  midForm.addEventListener("reset", onMidResetForm);
  window.addEventListener("reset", onMidResetWin);
  midForm.reset();
  await nextTick();
  midForm.removeEventListener("reset", onMidResetForm);
  window.removeEventListener("reset", onMidResetWin);
  expect(midColour.value).toBe("#82d9a0");
  expect(midSubmitValues).toEqual(["#82d9a0"]);

  // a6.1 / a7.1: dynamic window bubble cancel installed from form listener and second form cancel after stopPropagation both prevent reset
  const dynColour = ref<string | undefined>("#f73f35");
  const DynCancelHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Dynamic cancel",
        name: "dyn",
        modelValue: dynColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          dynColour.value = next;
        },
      }),
    ]),
  );
  const dynWrapper = mount(DynCancelHost, { attachTo: document.body });
  const dynForm = dynWrapper.get("form").element as HTMLFormElement;
  await dynWrapper.get(".j3-text-field-input").setValue("#82d9a0");
  await nextTick();
  const installLateWinCancel = () => {
    window.addEventListener("reset", (ev: Event) => ev.preventDefault(), { once: true });
  };
  dynForm.addEventListener("reset", installLateWinCancel);
  dynForm.reset();
  await nextTick();
  dynForm.removeEventListener("reset", installLateWinCancel);
  expect(dynColour.value).toBe("#82d9a0");
  expect(new FormData(dynForm).get("dyn")).toBe("#82d9a0");

  const stopFirst = (ev: Event) => ev.stopPropagation();
  const cancelSecond = (ev: Event) => ev.preventDefault();
  dynForm.addEventListener("reset", stopFirst);
  dynForm.addEventListener("reset", cancelSecond);
  dynForm.reset();
  await nextTick();
  dynForm.removeEventListener("reset", stopFirst);
  dynForm.removeEventListener("reset", cancelSecond);
  expect(dynColour.value).toBe("#82d9a0");
  expect(new FormData(dynForm).get("dyn")).toBe("#82d9a0");

  // a7.3: completed reset stopped on an ancestor is settled before a second cancelled reset in the same stack
  const ancestorHost = document.createElement("div");
  document.body.appendChild(ancestorHost);
  const seqColour = ref<string | undefined>("#f73f35");
  const SeqResetHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Sequential reset",
        name: "seq",
        modelValue: seqColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          seqColour.value = next;
        },
      }),
    ]),
  );
  const seqWrapper = mount(SeqResetHost, { attachTo: ancestorHost });
  const seqForm = seqWrapper.get("form").element as HTMLFormElement;
  await seqWrapper.get(".j3-text-field-input").setValue("#82d9a0");
  await nextTick();
  let seqCount = 0;
  const onAncestorStop = (ev: Event) => ev.stopPropagation();
  const onSeqForm = (ev: Event) => {
    seqCount += 1;
    if (seqCount === 2) ev.preventDefault();
  };
  ancestorHost.addEventListener("reset", onAncestorStop);
  seqForm.addEventListener("reset", onSeqForm);
  seqForm.reset();
  seqForm.reset();
  await nextTick();
  ancestorHost.removeEventListener("reset", onAncestorStop);
  seqForm.removeEventListener("reset", onSeqForm);
  expect(seqColour.value).toBe("#f73f35");
  expect(new FormData(seqForm).get("seq")).toBe("#f73f35");
  seqWrapper.unmount();
  ancestorHost.remove();

  // a6.2 / a7.2: invalid draft + ancestor stopPropagation() and form stopImmediatePropagation() + same-script form.reset(); form.requestSubmit()
  const stopInvalidHost = document.createElement("div");
  document.body.appendChild(stopInvalidHost);
  const stopInvalidSubmits: string[] = [];
  const StopInvalidHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          stopInvalidSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("stopped") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Stopped invalid",
          name: "stopped",
          modelValue: "#f73f35",
        }),
      ],
    ),
  );
  const stopInvalidWrapper = mount(StopInvalidHost, { attachTo: stopInvalidHost });
  const stopInvalidForm = stopInvalidWrapper.get("form").element as HTMLFormElement;
  await stopInvalidWrapper.get(".j3-text-field-input").setValue("#123");
  await nextTick();
  expect((stopInvalidWrapper.get(".j3-text-field-input").element as HTMLInputElement).checkValidity()).toBe(false);
  const stopAncestorOnly = (ev: Event) => ev.stopPropagation();
  stopInvalidHost.addEventListener("reset", stopAncestorOnly);
  stopInvalidForm.reset();
  stopInvalidForm.requestSubmit();
  stopInvalidHost.removeEventListener("reset", stopAncestorOnly);
  expect(stopInvalidSubmits).toEqual(["#f73f35"]);
  await nextTick();

  await stopInvalidWrapper.get(".j3-text-field-input").setValue("#123");
  await nextTick();
  expect((stopInvalidWrapper.get(".j3-text-field-input").element as HTMLInputElement).checkValidity()).toBe(false);
  const stopImmOnly = (ev: Event) => ev.stopImmediatePropagation();
  stopInvalidForm.addEventListener("reset", stopImmOnly);
  stopInvalidForm.reset();
  stopInvalidForm.requestSubmit();
  stopInvalidForm.removeEventListener("reset", stopImmOnly);
  expect(stopInvalidSubmits).toEqual(["#f73f35", "#f73f35"]);
  stopInvalidWrapper.unmount();
  stopInvalidHost.remove();

  // a6.3 / a7.4: required swatchesOnly both directions (uncontrolled unset->picked->reset blocks empty; controlled out-of-palette->reset stays invalid until accepted & rendered, then submits)
  const swUnsetSubmits: string[] = [];
  const SwUnsetHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          swUnsetSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("swunset") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Unset required swatches",
          name: "swunset",
          swatchesOnly: true,
          required: true,
        }),
      ],
    ),
  );
  const swUnsetWrapper = mount(SwUnsetHost, { attachTo: document.body });
  const swUnsetForm = swUnsetWrapper.get("form").element as HTMLFormElement;
  await swUnsetWrapper.findAll('[role="radio"]')[0].trigger("click");
  await nextTick();
  swUnsetForm.reset();
  swUnsetForm.requestSubmit();
  expect(swUnsetSubmits).toEqual([]);

  const swValidModel = ref<string | undefined>("#f73f35");
  const swValidSubmits: string[] = [];
  const SwValidHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          swValidSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("swvalid") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Initial valid swatches",
          name: "swvalid",
          swatchesOnly: true,
          required: true,
          colors: ["#f73f35", "#82d9a0"],
          modelValue: swValidModel.value,
          "onUpdate:modelValue": (next: string | undefined) => {
            swValidModel.value = next;
          },
        }),
      ],
    ),
  );
  const swValidWrapper = mount(SwValidHost, { attachTo: document.body });
  const swValidForm = swValidWrapper.get("form").element as HTMLFormElement;
  swValidModel.value = "#000000";
  await nextTick();
  expect(swValidForm.checkValidity()).toBe(false);
  expect(new FormData(swValidForm).get("swvalid")).toBe("");
  swValidForm.reset();
  swValidForm.requestSubmit();
  expect(swValidSubmits).toEqual([]);
  await nextTick();
  expect(swValidModel.value).toBe("#f73f35");
  expect(swValidForm.checkValidity()).toBe(true);
  swValidForm.requestSubmit();
  expect(swValidSubmits).toEqual(["#f73f35"]);

  // a6.4: controlled parent declining or substituting reset never submits unaccepted initialModel
  const controlledMode = ref<"decline" | "substitute">("decline");
  const controlledVal = ref<string | undefined>("#f73f35");
  const controlledSubmits: string[] = [];
  const ControlledResetHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          controlledSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("ctrl") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Controlled reset",
          name: "ctrl",
          modelValue: controlledVal.value,
          "onUpdate:modelValue": () => {
            if (controlledMode.value === "substitute") controlledVal.value = "#00ff00";
          },
        }),
      ],
    ),
  );
  const controlledWrapper = mount(ControlledResetHost, { attachTo: document.body });
  const controlledForm = controlledWrapper.get("form").element as HTMLFormElement;
  controlledVal.value = "#82d9a0";
  await nextTick();
  controlledForm.reset();
  controlledForm.requestSubmit();
  expect(controlledSubmits).toEqual(["#82d9a0"]);
  await nextTick();
  expect(new FormData(controlledForm).get("ctrl")).toBe("#82d9a0");
  controlledMode.value = "substitute";
  controlledForm.reset();
  await nextTick();
  expect(controlledVal.value).toBe("#00ff00");
  expect(new FormData(controlledForm).get("ctrl")).toBe("#00ff00");

  // a6.5: unresolved form attribute inside ancestor form does not reset with ancestor form
  const detachedColour = ref<string | undefined>("#f73f35");
  const DetachedFormHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Other form",
        name: "other",
        form: "nonexistent-form-id",
        modelValue: detachedColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          detachedColour.value = next;
        },
      }),
    ]),
  );
  const detachedWrapper = mount(DetachedFormHost, { attachTo: document.body });
  detachedColour.value = "#82d9a0";
  await nextTick();
  (detachedWrapper.get("form").element as HTMLFormElement).reset();
  await nextTick();
  expect(detachedColour.value).toBe("#82d9a0");
});

it("J3ColorField: syncs optional cleared validity in capture before caller onInput and protects window capture submit across reset (#480)", async () => {
  // 1a. Optional named controlled field cleared via input event blocks requestSubmit() even inside caller's forwarded onInput
  const optSubmits: string[] = [];
  let optForm!: HTMLFormElement;
  const OptClearHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          optSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("opt") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Optional",
          name: "opt",
          modelValue: "#f73f35",
          onInput: () => {
            optForm.requestSubmit();
          },
        }),
      ],
    ),
  );
  const optWrapper = mount(OptClearHost, { attachTo: document.body });
  try {
    optForm = optWrapper.get("form").element as HTMLFormElement;
    const optInput = optWrapper.get(".j3-text-field-input").element as HTMLInputElement;
    optInput.value = "";
    optInput.dispatchEvent(new Event("input", { bubbles: true }));
    expect(optInput.required).toBe(true);
    expect(optInput.checkValidity()).toBe(false);
    optForm.requestSubmit();
    expect(optSubmits).toEqual([]);
  } finally {
    optWrapper.unmount();
  }

  // 1b. Unset uncontrolled optional field filled -> cleared -> reset: pre-mount window capture submit sees zero stale values
  const windowCaptureSubmits: string[] = [];
  const formSubmits: string[] = [];
  let activeUnsetForm: HTMLFormElement | null = null;
  const onWindowCaptureSubmit = (ev: Event) => {
    if (ev.target !== activeUnsetForm) return;
    windowCaptureSubmits.push(String(new FormData(ev.target as HTMLFormElement).get("unsetopt") ?? ""));
  };
  window.addEventListener("submit", onWindowCaptureSubmit, true);
  const UnsetOptHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          formSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("unsetopt") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Unset optional",
          name: "unsetopt",
        }),
      ],
    ),
  );
  const unsetOptWrapper = mount(UnsetOptHost, { attachTo: document.body });
  const winCancel = (ev: Event) => ev.preventDefault();
  try {
    const unsetOptForm = unsetOptWrapper.get("form").element as HTMLFormElement;
    activeUnsetForm = unsetOptForm;
    const unsetOptInput = unsetOptWrapper.get(".j3-text-field-input");
    await unsetOptInput.setValue("#f73f35");
    await nextTick();
    await unsetOptInput.setValue("");
    await nextTick();
    expect((unsetOptInput.element as HTMLInputElement).required).toBe(true);

    // Mid-dispatch requestSubmit inside a reset listener is blocked before submit reaches window capture
    const midSubmit = () => unsetOptForm.requestSubmit();
    unsetOptForm.addEventListener("reset", midSubmit);
    window.addEventListener("reset", winCancel);
    unsetOptForm.reset();
    unsetOptForm.removeEventListener("reset", midSubmit);
    window.removeEventListener("reset", winCancel);
    expect(windowCaptureSubmits).toEqual([]);
    expect(formSubmits).toEqual([]);
    // Window-cancelled reset also restores required=true synchronously and blocks immediate requestSubmit
    expect((unsetOptInput.element as HTMLInputElement).required).toBe(true);
    unsetOptForm.requestSubmit();
    expect(windowCaptureSubmits).toEqual([]);
    expect(formSubmits).toEqual([]);

    // Window capture cancel and post-mount form stopPropagation+preventDefault also keep required=true and block submit
    window.addEventListener("reset", winCancel, true);
    unsetOptForm.reset();
    window.removeEventListener("reset", winCancel, true);
    expect((unsetOptInput.element as HTMLInputElement).required).toBe(true);
    unsetOptForm.requestSubmit();
    expect(windowCaptureSubmits).toEqual([]);
    expect(formSubmits).toEqual([]);

    const formStopCancel = (ev: Event) => {
      ev.preventDefault();
      ev.stopPropagation();
    };
    unsetOptForm.addEventListener("reset", formStopCancel);
    unsetOptForm.reset();
    unsetOptForm.removeEventListener("reset", formStopCancel);
    expect((unsetOptInput.element as HTMLInputElement).required).toBe(true);
    unsetOptForm.requestSubmit();
    expect(windowCaptureSubmits).toEqual([]);
    expect(formSubmits).toEqual([]);

    // Explicit form.noValidate still respects native validation opt-out even right after a cancelled reset
    window.addEventListener("reset", winCancel);
    unsetOptForm.reset();
    window.removeEventListener("reset", winCancel);
    unsetOptForm.noValidate = true;
    unsetOptForm.requestSubmit();
    expect(formSubmits).toEqual(["#f73f35"]);
    unsetOptForm.noValidate = false;
    windowCaptureSubmits.length = 0;
    formSubmits.length = 0;

    // Accepted reset atomically resets serialized FormData to "" before submit reaches window capture
    unsetOptForm.reset();
    unsetOptForm.requestSubmit();
    expect(windowCaptureSubmits).toEqual([""]);
    expect(formSubmits).toEqual([""]);
    await nextTick();
    expect((unsetOptInput.element as HTMLInputElement).required).toBe(false);

    // a4.3: Accepted reset with form stopPropagation() also clears outer.required synchronously
    await unsetOptInput.setValue("#f73f35");
    await nextTick();
    await unsetOptInput.setValue("");
    await nextTick();
    windowCaptureSubmits.length = 0;
    formSubmits.length = 0;
    const stopOnlyForm = (ev: Event) => ev.stopPropagation();
    unsetOptForm.addEventListener("reset", stopOnlyForm);
    unsetOptForm.reset();
    unsetOptForm.removeEventListener("reset", stopOnlyForm);
    expect((unsetOptInput.element as HTMLInputElement).required).toBe(false);
    expect(unsetOptForm.checkValidity()).toBe(true);
    unsetOptForm.requestSubmit();
    expect(windowCaptureSubmits).toEqual([""]);
    expect(formSubmits).toEqual([""]);
    await nextTick();
  } finally {
    window.removeEventListener("reset", winCancel);
    window.removeEventListener("submit", onWindowCaptureSubmit, true);
    unsetOptWrapper.unmount();
  }

  // a4.1: Cleared controlled optional field with valid modelValue passes synchronous checkValidity() and requestSubmit() on accepted reset
  const ctrlOptSubmits: string[] = [];
  const CtrlOptHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          ctrlOptSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("ctrlopt") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Controlled optional",
          name: "ctrlopt",
          modelValue: "#f73f35",
        }),
      ],
    ),
  );
  const ctrlOptWrapper = mount(CtrlOptHost, { attachTo: document.body });
  try {
    const ctrlOptForm = ctrlOptWrapper.get("form").element as HTMLFormElement;
    const ctrlOptInput = ctrlOptWrapper.get(".j3-text-field-input");
    await ctrlOptInput.setValue("");
    await nextTick();
    expect(ctrlOptForm.checkValidity()).toBe(false);
    ctrlOptForm.reset();
    expect(ctrlOptForm.checkValidity()).toBe(true);
    ctrlOptForm.requestSubmit();
    expect(ctrlOptSubmits).toEqual(["#f73f35"]);
  } finally {
    ctrlOptWrapper.unmount();
  }

  // a4.2: Dynamic attach (mounted detached -> appended to document) and dynamic detach (mounted attached -> removed) both handle reset accurately
  const dynAttachSubmits: string[] = [];
  const detachedContainer = document.createElement("div");
  const DynAttachHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          dynAttachSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("dynatt") ?? ""));
        },
      },
      [h(J3ColorField, { label: "Dynamic attach", name: "dynatt" })],
    ),
  );
  const dynAttachWrapper = mount(DynAttachHost, { attachTo: detachedContainer });
  try {
    const dynForm = dynAttachWrapper.get("form").element as HTMLFormElement;
    const dynInput = dynAttachWrapper.get(".j3-text-field-input");
    await dynInput.setValue("#f73f35");
    await nextTick();
    await dynInput.setValue("");
    await nextTick();
    // Attach without any reactive prop update, then cancel reset at window bubble -> must stay blocked
    document.body.appendChild(detachedContainer);
    window.addEventListener("reset", winCancel);
    dynForm.reset();
    window.removeEventListener("reset", winCancel);
    expect((dynInput.element as HTMLInputElement).required).toBe(true);
    expect(dynForm.checkValidity()).toBe(false);
    dynForm.requestSubmit();
    expect(dynAttachSubmits).toEqual([]);
    // Now detach without any reactive prop update, then accept reset -> must become valid synchronously
    detachedContainer.remove();
    dynForm.reset();
    expect((dynInput.element as HTMLInputElement).required).toBe(false);
    expect(dynForm.checkValidity()).toBe(true);
    dynForm.requestSubmit();
    expect(dynAttachSubmits).toEqual([""]);
  } finally {
    window.removeEventListener("reset", winCancel);
    dynAttachWrapper.unmount();
    detachedContainer.remove();
  }
});

it("J3ColorField: settles cancelled-then-accepted reset on first nextTick even with queued parent render and preserves same-stack post-reset input (#480)", async () => {
  // 2. Back-to-back cancelled-then-accepted reset with an already-queued parent render updates model and FormData on first nextTick()
  const seqLabel = ref("Reverse sequential reset");
  const seqColour = ref<string | undefined>("#f73f35");
  const SeqReverseHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: seqLabel.value,
        name: "seqrev",
        modelValue: seqColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          seqColour.value = next;
        },
      }),
    ]),
  );
  const seqRevWrapper = mount(SeqReverseHost, { attachTo: document.body });
  try {
    const seqRevForm = seqRevWrapper.get("form").element as HTMLFormElement;
    await seqRevWrapper.get(".j3-text-field-input").setValue("#82d9a0");
    await nextTick();
    expect(seqColour.value).toBe("#82d9a0");
    let revCount = 0;
    const onRevReset = (ev: Event) => {
      revCount += 1;
      if (revCount === 1) ev.preventDefault();
    };
    seqRevForm.addEventListener("reset", onRevReset);
    seqLabel.value = "Queued parent render before reset";
    seqRevForm.reset();
    seqRevForm.reset();
    await nextTick();
    seqRevForm.removeEventListener("reset", onRevReset);
    expect(seqColour.value).toBe("#f73f35");
    expect((seqRevWrapper.get(".j3-text-field-input").element as HTMLInputElement).value).toBe("#f73f35");
    expect(new FormData(seqRevForm).get("seqrev")).toBe("#f73f35");
  } finally {
    seqRevWrapper.unmount();
  }

  // 3. Same-stack typing or compositionend after a window-cancelled reset keeps the incoming edit
  const postResetColour = ref<string | undefined>("#f73f35");
  const PostResetHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Post-reset edit",
        name: "post",
        modelValue: postResetColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          postResetColour.value = next;
        },
      }),
    ]),
  );
  const postWrapper = mount(PostResetHost, { attachTo: document.body });
  const winCancel = (ev: Event) => ev.preventDefault();
  try {
    const postForm = postWrapper.get("form").element as HTMLFormElement;
    const postInput = postWrapper.get(".j3-text-field-input").element as HTMLInputElement;
    window.addEventListener("reset", winCancel);
    postForm.reset();
    postInput.value = "#82d9a0";
    postInput.dispatchEvent(new Event("input", { bubbles: true }));
    window.removeEventListener("reset", winCancel);
    await nextTick();
    expect(postResetColour.value).toBe("#82d9a0");
    expect(postInput.value).toBe("#82d9a0");
    expect(new FormData(postForm).get("post")).toBe("#82d9a0");
    // Accepted reset followed synchronously by typing (both new and identical prior value) or compositionend preserves the incoming edit (a4.4)
    postForm.reset();
    postInput.value = "#82d9a0";
    postInput.dispatchEvent(new Event("input", { bubbles: true }));
    expect(postInput.value).toBe("#82d9a0");
    await nextTick();
    expect(postResetColour.value).toBe("#82d9a0");
    expect(postInput.value).toBe("#82d9a0");
    expect(new FormData(postForm).get("post")).toBe("#82d9a0");

    postForm.reset();
    postInput.value = "#82b4ff";
    postInput.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "#82b4ff" }));
    expect(postInput.value).toBe("#82b4ff");
    await nextTick();
    expect(postResetColour.value).toBe("#82b4ff");
    expect(new FormData(postForm).get("post")).toBe("#82b4ff");
  } finally {
    window.removeEventListener("reset", winCancel);
    postWrapper.unmount();
  }
});

it("J3ColorField: forwards form='' consistently to visible, serialized, and validity inputs and resets detached uncontrolled forms (#480)", async () => {
  const emptyFormColour = ref<string | undefined>("#f73f35");
  const EmptyFormHost = defineComponent(() => () =>
    h("form", null, [
      h(J3ColorField, {
        label: "Detached form",
        name: "detached",
        form: "",
        modelValue: emptyFormColour.value,
        "onUpdate:modelValue": (next: string | undefined) => {
          emptyFormColour.value = next;
        },
      }),
      h(J3ColorField, {
        label: "Detached swatches",
        name: "detachedsw",
        form: "",
        swatchesOnly: true,
        required: true,
      }),
    ]),
  );
  const emptyFormWrapper = mount(EmptyFormHost, { attachTo: document.body });
  try {
    const ancestorForm = emptyFormWrapper.get("form").element as HTMLFormElement;
    const serializedDetached = emptyFormWrapper.get('input[name="detached"]').element as HTMLInputElement;
    const serializedSwatches = emptyFormWrapper.get('input[name="detachedsw"]').element as HTMLInputElement;
    const visibleInput = emptyFormWrapper.get(".j3-text-field-input").element as HTMLInputElement;
    const swValidityInput = emptyFormWrapper.get(".j3-color-field-swatches > .j3-color-field-validity[required]").element as HTMLInputElement;
    expect(visibleInput.getAttribute("form")).toBe("");
    expect(serializedDetached.getAttribute("form")).toBe("");
    expect(serializedSwatches.getAttribute("form")).toBe("");
    expect(swValidityInput.getAttribute("form")).toBe("");
    emptyFormColour.value = "#82d9a0";
    await nextTick();
    ancestorForm.reset();
    await nextTick();
    expect(emptyFormColour.value).toBe("#82d9a0");
  } finally {
    emptyFormWrapper.unmount();
  }

  // Truly uncontrolled (no modelValue prop) field edited to #82d9a0 clears committed value on detached form reset
  const detachColourSubmits: string[] = [];
  const DetachColorHost = defineComponent(() => () =>
    h(
      "form",
      {
        onSubmit: (ev: Event) => {
          ev.preventDefault();
          detachColourSubmits.push(String(new FormData(ev.currentTarget as HTMLFormElement).get("det") ?? ""));
        },
      },
      [
        h(J3ColorField, {
          label: "Detachable",
          name: "det",
        }),
      ],
    ),
  );
  const detachColorWrapper = mount(DetachColorHost, { attachTo: document.body });
  try {
    const detachColorForm = detachColorWrapper.get("form").element as HTMLFormElement;
    const detachColorInput = detachColorWrapper.get(".j3-text-field-input");
    await detachColorInput.setValue("#82d9a0");
    await nextTick();
    expect(new FormData(detachColorForm).get("det")).toBe("#82d9a0");
    const detachParent = detachColorForm.parentNode!;
    detachColorForm.remove();
    detachColorForm.reset();
    await nextTick();
    detachParent.appendChild(detachColorForm);
    expect((detachColorInput.element as HTMLInputElement).value).toBe("");
    expect(new FormData(detachColorForm).get("det")).toBe("");
    detachColorForm.requestSubmit();
    expect(detachColourSubmits).toEqual([""]);
  } finally {
    detachColorWrapper.unmount();
  }
});

it("J3ColorField: exact RGBA swatch matching distinguishes alpha variants and preserves caller radiogroup label", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Overlay",
      opacity: true,
      colors: ["#f73f35", "#f73f3580", "#82d9a0"],
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const swatches = () => wrapper.findAll('[role="radio"]');

  expect(swatches()[0].attributes("aria-checked")).toBe("true");
  expect(swatches()[1].attributes("aria-checked")).toBe("false");

  await swatches()[1].trigger("click");
  await nextTick();
  expect(colour.value).toBe("#f73f3580");
  expect(swatches()[0].attributes("aria-checked")).toBe("false");
  expect(swatches()[0].attributes("tabindex")).toBe("-1");
  expect(swatches()[1].attributes("aria-checked")).toBe("true");
  expect(swatches()[1].attributes("tabindex")).toBe("0");

  // swatchesOnly preserves explicit caller aria-label standalone and inside J3Field
  const customAria = mountColorField({ swatchesOnly: true, label: "Accent" }, { "aria-label": "Custom palette" });
  expect(customAria.get('[role="radiogroup"]').attributes("aria-label")).toBe("Custom palette");

  const inFieldCustomAria = mount(
    defineComponent(() => () =>
      h(J3Field, { label: "Field label" }, () =>
        h(J3ColorField, { swatchesOnly: true, modelValue: "#f73f35", "aria-label": "Explicit group label" }),
      ),
    ),
    { attachTo: document.body },
  );
  expect(inFieldCustomAria.get('[role="radiogroup"]').attributes("aria-label")).toBe("Explicit group label");
  expect(inFieldCustomAria.get('[role="radiogroup"]').attributes("aria-labelledby")).toBeUndefined();

  // Public J3ColorFieldEvents allows string | undefined payload (e.g. Escape rollback on unset model)
  const checkPayload: J3ColorFieldEvents["update:modelValue"] = [undefined];
  expect(checkPayload[0]).toBeUndefined();
});

it("J3ColorField: opening popover focuses SV pad, keyboard steps by exact 1%/10%, and pointermove tracks drag", async () => {
  const colour = ref<string | undefined>("#f73f35");
  const Host = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Accent",
      modelValue: colour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        colour.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });

  await wrapper.get("button.j3-color-field-open").trigger("click");
  await nextTick();
  await nextTick();
  const sv = wrapper.get(".j3-color-field-sv");
  expect(document.activeElement).toBe(sv.element);

  // Exact 1% and 10% steps on saturation and value
  const initialSat = Number(sv.attributes("aria-valuenow"));
  await sv.trigger("keydown", { key: "ArrowLeft" });
  expect(Number(sv.attributes("aria-valuenow"))).toBe(initialSat - 1);
  await sv.trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  expect(Number(sv.attributes("aria-valuenow"))).toBe(initialSat - 11);

  const beforeDown = hexToHsva(colour.value!);
  await sv.trigger("keydown", { key: "ArrowDown" });
  expect(Math.round(hexToHsva(colour.value!).v * 100)).toBe(Math.round(beforeDown.v * 100) - 1);
  await sv.trigger("keydown", { key: "ArrowDown", shiftKey: true });
  expect(Math.round(hexToHsva(colour.value!).v * 100)).toBe(Math.round(beforeDown.v * 100) - 11);

  // Pointer drag tracks pointermove (both Escape rollback and pointerup commit)
  const svEl = mockRect(sv.element as HTMLElement, { left: 100, top: 50, width: 200, height: 100 });
  const beforeDrag = colour.value;
  svEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 150, clientY: 75, bubbles: true }));
  await nextTick();
  const afterDown = colour.value;
  svEl.dispatchEvent(new PointerEvent("pointermove", { pointerId: 2, clientX: 250, clientY: 60, bubbles: true }));
  await nextTick();
  const afterMove = colour.value;
  expect(afterMove).not.toBe(afterDown);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
  await nextTick();
  expect(colour.value).toBe(beforeDrag);

  svEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 3, clientX: 150, clientY: 75, bubbles: true }));
  await nextTick();
  const afterDown2 = colour.value;
  svEl.dispatchEvent(new PointerEvent("pointermove", { pointerId: 3, clientX: 260, clientY: 55, bubbles: true }));
  await nextTick();
  const afterMove2 = colour.value;
  expect(afterMove2).not.toBe(afterDown2);
  svEl.dispatchEvent(new PointerEvent("pointerup", { pointerId: 3, clientX: 260, clientY: 55, bubbles: true }));
  await nextTick();
  expect(colour.value).toBe(afterMove2);

  // Channel fidelity: opacity slider preserves untouched RGB (#ff0100), SV edit preserves untouched alpha byte (#12345601)
  const fidelityColour = ref<string | undefined>("#ff0100");
  const FidelityHost = defineComponent(() => () =>
    h(J3ColorField, {
      label: "Fidelity",
      opacity: true,
      modelValue: fidelityColour.value,
      "onUpdate:modelValue": (next: string | undefined) => {
        fidelityColour.value = next;
      },
    }),
  );
  const fWrapper = mount(FidelityHost, { attachTo: document.body });
  await fWrapper.get("button.j3-color-field-open").trigger("click");
  await nextTick();
  const fSliders = fWrapper.findAll('.j3-color-field-picker .j3-range [role="slider"]');
  await fSliders[1].trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  await nextTick();
  expect(fidelityColour.value).toBe("#ff0100e6");

  fidelityColour.value = "#12345601";
  await nextTick();
  await fWrapper.get(".j3-color-field-sv").trigger("keydown", { key: "ArrowRight" });
  await nextTick();
  expect(fidelityColour.value?.endsWith("01")).toBe(true);
});
