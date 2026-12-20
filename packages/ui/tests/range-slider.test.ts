import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { components, J3Field, J3Fieldset, J3RangeSlider } from "../src/index";
import { readUiStyles } from "./helpers/styles";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const mountSlider = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) =>
  mount(J3RangeSlider, {
    props: { label: "Reply delay", min: 0, max: 100, step: 1, modelValue: [20, 70] as [number, number], ...props },
    attrs,
    attachTo: document.body,
  });

const emitted = (wrapper: ReturnType<typeof mountSlider>) =>
  (wrapper.emitted("update:modelValue") ?? []).map(([value]) => value);

const mockTrackRect = (wrapper: { get(selector: string): { element: Element } }, left = 100, width = 200) => {
  const track = wrapper.get(".j3-range-slider-track").element as HTMLElement;
  vi.spyOn(track, "getBoundingClientRect").mockReturnValue({
    x: left,
    y: 0,
    left,
    top: 0,
    right: left + width,
    bottom: 24,
    width,
    height: 24,
    toJSON: () => ({}),
  } as DOMRect);
  return track;
};

it("J3RangeSlider: exported and registered in plugin components", () => {
  expect(J3RangeSlider).toBeDefined();
  expect(components.J3RangeSlider).toBe(J3RangeSlider);
});

it("J3RangeSlider: v-model follows tuple updates and keeps internal state when unbound", async () => {
  const interval = ref<[number, number]>([20, 45]);
  const Host = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Reply delay",
      unit: "s",
      modelValue: interval.value,
      "onUpdate:modelValue": (next: [number, number]) => {
        interval.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const [low, high] = wrapper.findAll('[role="slider"]');
  expect(low.attributes()).toMatchObject({
    "aria-label": "Reply delay minimum",
    "aria-valuemin": "0",
    "aria-valuemax": "45",
    "aria-valuenow": "20",
    "aria-valuetext": "20 s",
  });
  expect(high.attributes()).toMatchObject({
    "aria-label": "Reply delay maximum",
    "aria-valuemin": "20",
    "aria-valuemax": "100",
    "aria-valuenow": "45",
    "aria-valuetext": "45 s",
  });
  expect(wrapper.get("output").text()).toBe("20–45 s");

  await low.trigger("keydown", { key: "ArrowRight" });
  expect(interval.value).toEqual([21, 45]);
  expect(wrapper.get("output").text()).toBe("21–45 s");

  await high.trigger("keydown", { key: "ArrowLeft" });
  expect(interval.value).toEqual([21, 44]);

  const unbound = mount(J3RangeSlider, { props: { label: "Window" }, attachTo: document.body });
  expect(unbound.get("output").text()).toBe("25–75");
  await unbound.findAll('[role="slider"]')[0].trigger("keydown", { key: "ArrowRight" });
  expect(unbound.emitted("update:modelValue")).toEqual([[[26, 75]]]);
  expect(unbound.get("output").text()).toBe("26–75");
});

it("J3RangeSlider: handles may meet at the same value, never cross, and respect each other's bound on Home/End", async () => {
  const interval = ref<[number, number]>([40, 60]);
  const Host = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Window",
      min: 0,
      max: 100,
      step: 5,
      modelValue: interval.value,
      "onUpdate:modelValue": (next: [number, number]) => {
        interval.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const [low, high] = wrapper.findAll('[role="slider"]');

  // End on low handle stops at high (60) — handles meet!
  await low.trigger("keydown", { key: "End" });
  expect(interval.value).toEqual([60, 60]);
  // Trying to step low past high stays at 60
  await low.trigger("keydown", { key: "ArrowRight" });
  expect(interval.value).toEqual([60, 60]);
  // Last moved handle (low) is on top
  expect(low.classes()).toContain("j3-range-slider-thumb--top");
  expect(high.classes()).not.toContain("j3-range-slider-thumb--top");

  // PageUp on high moves it to 100 and puts high on top
  await high.trigger("keydown", { key: "PageUp" });
  expect(interval.value).toEqual([60, 100]);
  expect(high.classes()).toContain("j3-range-slider-thumb--top");

  // Home on high stops at low (60)
  await high.trigger("keydown", { key: "Home" });
  expect(interval.value).toEqual([60, 60]);

  // Shift+ArrowLeft on low steps 10*step = 50 -> 10
  await low.trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  expect(interval.value).toEqual([10, 60]);

  // Out-of-order initial value is safely clamped without crossing
  const inverted = mountSlider({ modelValue: [80, 30] });
  const [iLow, iHigh] = inverted.findAll('[role="slider"]');
  expect(Number(iLow.attributes("aria-valuenow"))).toBeLessThanOrEqual(Number(iHigh.attributes("aria-valuenow")));
});

it("J3RangeSlider: track click moves the nearer handle, Escape restores before-drag tuple, and met handles separate cleanly", async () => {
  const interval = ref<[number, number]>([20, 80]);
  const Host = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Reply delay",
      min: 0,
      max: 100,
      step: 5,
      modelValue: interval.value,
      "onUpdate:modelValue": (next: [number, number]) => {
        interval.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const track = mockTrackRect(wrapper, 100, 200);

  // Press at 30% (clientX = 160, nearer low=20) -> moves low to 30
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 160, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([30, 80]);

  // Dragging low past high (clientX = 290 -> 95) clamps at high=80
  track.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 290, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([80, 80]);

  // Escape restores [20, 80]
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
  await nextTick();
  expect(interval.value).toEqual([20, 80]);

  // Press at 70% (clientX = 240, nearer high=80) -> moves high to 70 and commits on pointerup
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 240, bubbles: true }));
  track.dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, clientX: 240, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([20, 70]);

  // When both handles meet at max [100, 100], dragging left moves low handle
  interval.value = [100, 100];
  await nextTick();
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 3, clientX: 250, bubbles: true }));
  track.dispatchEvent(new PointerEvent("pointerup", { pointerId: 3, clientX: 250, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([75, 100]);

  // When both handles meet at min [0, 0], dragging right moves high handle
  interval.value = [0, 0];
  await nextTick();
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 4, clientX: 100, bubbles: true }));
  track.dispatchEvent(new PointerEvent("pointermove", { pointerId: 4, clientX: 150, bubbles: true }));
  track.dispatchEvent(new PointerEvent("pointerup", { pointerId: 4, clientX: 150, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([0, 25]);
});

it("J3RangeSlider: disabled, readonly, J3Field and J3Fieldset wiring, accessible thumb names, and focus()", async () => {
  const disabled = mountSlider({ disabled: true, modelValue: [30, 70], unit: "s" });
  expect(disabled.classes()).toContain("j3-range-slider--disabled");
  for (const thumb of disabled.findAll('[role="slider"]')) {
    expect(thumb.attributes("disabled")).toBeDefined();
    await thumb.trigger("keydown", { key: "ArrowRight" });
  }
  expect(emitted(disabled)).toEqual([]);

  const readonly = mountSlider({ readonly: true });
  for (const thumb of readonly.findAll('[role="slider"]')) {
    expect(thumb.attributes("aria-readonly")).toBe("true");
    await thumb.trigger("keydown", { key: "ArrowRight" });
  }
  expect(emitted(readonly)).toEqual([]);

  const Host = defineComponent(() => () =>
    h(J3Fieldset, { legend: "Limits", disabled: true }, () =>
      h(J3Field, { label: "Reply delay", hint: "Seconds.", required: true, error: "Interval too wide." }, () =>
        h(J3RangeSlider, { modelValue: [30, 70], unit: "s" }),
      ),
    ),
  );
  const inField = mount(Host, { attachTo: document.body });
  expect(inField.find(".j3-range-slider-name").exists()).toBe(false);
  const label = inField.get("label");
  const [low, high] = inField.findAll('[role="slider"]');
  expect(label.attributes("for")).toBe(low.attributes("id"));
  expect(low.attributes("aria-labelledby")).toBe(`${label.attributes("id")} ${low.attributes("id")}`);
  expect(low.attributes("aria-label")).toBe("minimum");
  expect(high.attributes("aria-labelledby")).toBe(`${label.attributes("id")} ${high.attributes("id")}`);
  expect(high.attributes("aria-label")).toBe("maximum");
  expect(low.attributes("disabled")).toBeDefined();
  expect(high.attributes("disabled")).toBeDefined();
  expect(low.attributes("aria-invalid")).toBe("true");
  expect(high.attributes("aria-invalid")).toBe("true");
  expect(low.attributes("aria-required")).toBe("true");
  expect(high.attributes("aria-required")).toBe("true");

  const standalone = mountSlider();
  const vm = standalone.vm as unknown as { focus: (thumb?: "min" | "max") => void };
  vm.focus("max");
  expect(document.activeElement).toBe(standalone.findAll('[role="slider"]')[1].element);
  vm.focus("min");
  expect(document.activeElement).toBe(standalone.findAll('[role="slider"]')[0].element);
});

it("J3RangeSlider: hydrates SSR markup without mismatch warnings", async () => {
  const tree = defineComponent(() => () =>
    h(J3Field, { label: "Delay", hint: "Bounds in seconds." }, () =>
      h(J3RangeSlider, { modelValue: [30, 70], unit: "s" }),
    ),
  );
  const html = await renderToString(createSSRApp(tree).use(UI));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  await nextTick();
  expect(warn.mock.calls.map(a => String(a[0])).filter(t => /hydration|mismatch/i.test(t))).toEqual([]);
  expect(host.querySelector("output")?.textContent).toBe("30–70 s");
  app.unmount();
  host.remove();
});

it("J3RangeSlider: CSS uses rem-only font sizes and line heights (A16 / D-056 / D-061)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  ([^{\n]*\.j3-range-slider[^{]*)\{([^}]*)\}/g)];
  expect(rules.length).toBeGreaterThan(5);
  const text = rules.flatMap(([, , body]) => body.match(/(?:^|[\s;])(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThanOrEqual(2);
  for (const decl of text) {
    expect(decl, decl).not.toMatch(/\d(?:\.\d+)?px/);
    expect(decl, decl).not.toMatch(/(?:^|[\s:])[\d.]+rem\b/);
  }
});
