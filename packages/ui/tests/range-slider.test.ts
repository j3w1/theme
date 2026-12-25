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

  // a2.1: Home/End land directly on exact reachable bounds (min/hi and lo/max) without step snapping.
  const offGrid = ref<[number, number]>([1, 7]);
  const OffGridHost = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Off-grid",
      min: 0,
      max: 9,
      step: 4,
      modelValue: offGrid.value,
      "onUpdate:modelValue": (next: [number, number]) => {
        offGrid.value = next;
      },
    }),
  );
  const offGridWrapper = mount(OffGridHost, { attachTo: document.body });
  const [ogLow, ogHigh] = offGridWrapper.findAll('[role="slider"]');
  await ogLow.trigger("keydown", { key: "End" });
  expect(offGrid.value).toEqual([7, 7]);
  await ogLow.trigger("keydown", { key: "Home" });
  expect(offGrid.value).toEqual([0, 7]);
  offGrid.value = [1, 7];
  await nextTick();
  await ogHigh.trigger("keydown", { key: "Home" });
  expect(offGrid.value).toEqual([1, 1]);
  await ogHigh.trigger("keydown", { key: "End" });
  expect(offGrid.value).toEqual([1, 9]);

  // a2.1: tiny valid steps like 1e-9 advance cleanly without an 8-decimal rounding cap.
  const tiny = ref<[number, number]>([0, 5e-9]);
  const TinyHost = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Tiny step",
      min: 0,
      max: 1e-8,
      step: 1e-9,
      modelValue: tiny.value,
      "onUpdate:modelValue": (next: [number, number]) => {
        tiny.value = next;
      },
    }),
  );
  const tinyWrapper = mount(TinyHost, { attachTo: document.body });
  const [tLow] = tinyWrapper.findAll('[role="slider"]');
  await tLow.trigger("keydown", { key: "ArrowRight" });
  expect(tiny.value).toEqual([1e-9, 5e-9]);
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

it("J3RangeSlider: drag cancel restores raw bound modelValue when dynamic bounds clamp display values (a2.2)", async () => {
  const interval = ref<[number, number]>([10, 80]);
  const Host = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Dynamic bounds",
      min: 0,
      max: 60,
      step: 5,
      modelValue: interval.value,
      "onUpdate:modelValue": (next: [number, number]) => {
        interval.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const track = mockTrackRect(wrapper, 100, 200);
  expect(wrapper.findAll('[role="slider"]')[1].attributes("aria-valuenow")).toBe("60");

  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 250, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([10, 45]);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
  await nextTick();
  expect(interval.value).toEqual([10, 80]);

  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 250, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([10, 45]);
  track.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 2, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([10, 80]);
});

it("J3RangeSlider: focusing a thumb does not overwrite lastMoved z-order and CSS raises focused thumb until blur (a2.3)", async () => {
  const interval = ref<[number, number]>([40, 60]);
  const Host = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Stacking",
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

  await high.trigger("keydown", { key: "ArrowRight" });
  expect(high.classes()).toContain("j3-range-slider-thumb--top");
  expect(low.classes()).not.toContain("j3-range-slider-thumb--top");

  await low.trigger("focus");
  expect(high.classes()).toContain("j3-range-slider-thumb--top");
  expect(low.classes()).not.toContain("j3-range-slider-thumb--top");

  await low.trigger("blur");
  expect(high.classes()).toContain("j3-range-slider-thumb--top");
  expect(low.classes()).not.toContain("j3-range-slider-thumb--top");

  const css = readUiStyles();
  expect(css).toMatch(/\.j3-range-slider-thumb:focus[\s\S]*?z-index:\s*3;/);
});

it("J3RangeSlider: direct mouse pointerdown on thumb explicitly focuses it with pointer modality (a2.5)", async () => {
  const wrapper = mountSlider({ modelValue: [20, 70] });
  mockTrackRect(wrapper, 100, 200);
  const [low, high] = wrapper.findAll('[role="slider"]');
  const highEl = high.element as HTMLButtonElement;
  const lowEl = low.element as HTMLButtonElement;
  const highSpy = vi.spyOn(highEl, "focus");
  const lowSpy = vi.spyOn(lowEl, "focus");

  highEl.blur();
  highEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, pointerType: "mouse", clientX: 240, bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
  expect(highSpy).toHaveBeenCalled();
  expect(document.activeElement).toBe(highEl);
  expect(highEl.hasAttribute("data-j3-pointer-focus")).toBe(true);
  highEl.dispatchEvent(new PointerEvent("pointerup", { pointerId: 1, bubbles: true }));

  lowEl.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, pointerType: "mouse", clientX: 140, bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
  expect(lowSpy).toHaveBeenCalled();
  expect(document.activeElement).toBe(lowEl);
  expect(lowEl.hasAttribute("data-j3-pointer-focus")).toBe(true);
  wrapper.unmount();
});

it("J3RangeSlider: native <fieldset disabled> blocks track pointerdown (a2.6)", async () => {
  const interval = ref<[number, number]>([20, 70]);
  const Host = defineComponent(() => () =>
    h("fieldset", { disabled: true }, [
      h(J3RangeSlider, {
        label: "Native disabled",
        min: 0,
        max: 100,
        step: 5,
        modelValue: interval.value,
        "onUpdate:modelValue": (next: [number, number]) => {
          interval.value = next;
        },
      }),
    ]),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const track = mockTrackRect(wrapper, 100, 200);
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 250, bubbles: true }));
  await nextTick();
  expect(interval.value).toEqual([20, 70]);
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
  expect(low.attributes("aria-required")).toBeUndefined();
  expect(high.attributes("aria-required")).toBeUndefined();
  const reqId = `${low.attributes("id")!}-required`;
  expect(low.attributes("aria-describedby")).toContain(reqId);
  expect(high.attributes("aria-describedby")).toContain(reqId);
  expect(inField.get(`#${reqId}`).text()).toBe("Required");

  const standaloneReq = mountSlider({ required: true });
  const [sLow, sHigh] = standaloneReq.findAll('[role="slider"]');
  const sReqId = `${sLow.attributes("id")!}-required`;
  expect(sLow.attributes("aria-required")).toBeUndefined();
  expect(sHigh.attributes("aria-required")).toBeUndefined();
  expect(sLow.attributes("aria-describedby")).toBe(sReqId);
  expect(sHigh.attributes("aria-describedby")).toBe(sReqId);
  expect(standaloneReq.get(`#${sReqId}`).text()).toBe("Required");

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

it("J3RangeSlider: CSS applies touch-action: pan-y pinch-zoom unconditionally and wraps on narrow reflow (a2.7 / a2.8)", () => {
  const css = readUiStyles();
  const trackRule = css.match(/\.j3-range-slider > \.j3-range-slider-track \{([^}]*)\}/)?.[1] ?? "";
  expect(trackRule).toContain("touch-action: pan-y pinch-zoom;");
  expect(trackRule).not.toContain("touch-action: none");
  expect(css).not.toMatch(/@media \(pointer: coarse\)\s*\{\s*\.j3-range-slider > \.j3-range-slider-track/);
  expect(css).toMatch(/@media \(max-width: 400px\)[\s\S]*?\.j3-range-slider > \.j3-range-slider-output[\s\S]*?overflow-wrap: anywhere;/);
});

it("J3RangeSlider: Escape during drag on an initially unset bound model restores a finite tuple, never undefined (a4.3)", async () => {
  const emittedValues: unknown[] = [];
  const model = ref<[number, number] | undefined>(undefined);
  const Host = defineComponent(() => () =>
    h(J3RangeSlider, {
      label: "Window",
      min: 10,
      max: 100,
      modelValue: model.value,
      "onUpdate:modelValue": (next: [number, number]) => {
        emittedValues.push(next);
        model.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const initialPair = wrapper.findAll('[role="slider"]').map(el => Number(el.attributes("aria-valuenow")));
  const track = mockTrackRect(wrapper, 100, 200);
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 280, bubbles: true }));
  await nextTick();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await nextTick();
  expect(emittedValues.length).toBeGreaterThanOrEqual(2);
  expect(emittedValues.every(v => Array.isArray(v) && v.length === 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]))).toBe(true);
  expect(model.value).toEqual(initialPair);
  wrapper.unmount();
});
