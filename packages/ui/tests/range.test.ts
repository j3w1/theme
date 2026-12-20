import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import UI, { components, J3Field, J3Fieldset, J3Range } from "../src/index";
import { readUiStyles } from "./helpers/styles";

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

const mountRange = (props: Record<string, unknown> = {}, attrs: Record<string, unknown> = {}) =>
  mount(J3Range, {
    props: { label: "Preview volume", min: 0, max: 100, step: 1, modelValue: 40, ...props },
    attrs,
    attachTo: document.body,
  });

const emitted = (wrapper: ReturnType<typeof mountRange>) =>
  (wrapper.emitted("update:modelValue") ?? []).map(([value]) => value);

const mockTrackRect = (wrapper: { get(selector: string): { element: Element } }, left = 100, width = 200) => {
  const track = wrapper.get(".j3-range-track").element as HTMLElement;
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

it("J3Range: exported and registered in plugin components", () => {
  expect(J3Range).toBeDefined();
  expect(components.J3Range).toBe(J3Range);
});

it("J3Range: v-model follows bound value and keeps its own value when unbound", async () => {
  const volume = ref(40);
  const Host = defineComponent(() => () =>
    h(J3Range, {
      label: "Preview volume",
      modelValue: volume.value,
      "onUpdate:modelValue": (next: number) => {
        volume.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const slider = wrapper.get('[role="slider"]');
  expect(slider.attributes("aria-valuenow")).toBe("40");
  expect(slider.attributes("aria-valuetext")).toBe("40");
  expect(wrapper.get("output").text()).toBe("40");

  await slider.trigger("keydown", { key: "ArrowRight" });
  expect(volume.value).toBe(41);
  expect(wrapper.get("output").text()).toBe("41");

  volume.value = 75;
  await nextTick();
  expect(slider.attributes("aria-valuenow")).toBe("75");
  expect(wrapper.get("output").text()).toBe("75");

  const unbound = mount(J3Range, { props: { label: "Gain", min: 10, max: 50, step: 5 }, attachTo: document.body });
  expect(unbound.get('[role="slider"]').attributes("aria-valuenow")).toBe("10");
  await unbound.get('[role="slider"]').trigger("keydown", { key: "ArrowRight" });
  expect(unbound.emitted("update:modelValue")).toEqual([[15]]);
  expect(unbound.get("output").text()).toBe("15");
});

it("J3Range: formats readout and aria-valuetext with grouping, true minus and unit rules", async () => {
  const pct = mountRange({ modelValue: 40, unit: "%" });
  expect(pct.get("output").text()).toBe("40%");
  expect(pct.get('[role="slider"]').attributes("aria-valuetext")).toBe("40%");

  const seconds = mountRange({ modelValue: 1200, min: -100, max: 2000, unit: " s " });
  expect(seconds.get("output").text()).toBe("1,200 s");
  expect(seconds.get('[role="slider"]').attributes("aria-valuetext")).toBe("1,200 s");

  await seconds.setProps({ modelValue: -25 });
  expect(seconds.get("output").text()).toBe("−25 s");
  expect(seconds.get('[role="slider"]').attributes("aria-valuetext")).toBe("−25 s");

  await seconds.setProps({ modelValue: -0 });
  expect(seconds.get("output").text()).toBe("0 s");
});

it("J3Range: keyboard steps (Arrow, Shift+Arrow, PageUp/PageDown, Home/End) clamp and snap cleanly", async () => {
  const wrapper = mountRange({ min: 0, max: 100, step: 5, modelValue: 40 });
  const slider = wrapper.get('[role="slider"]');

  await slider.trigger("keydown", { key: "ArrowRight" });
  await slider.trigger("keydown", { key: "ArrowUp" });
  await slider.trigger("keydown", { key: "ArrowLeft" });
  await slider.trigger("keydown", { key: "ArrowDown" });
  await slider.trigger("keydown", { key: "PageUp" });
  await slider.trigger("keydown", { key: "PageDown" });
  await slider.trigger("keydown", { key: "ArrowRight", shiftKey: true });
  await slider.trigger("keydown", { key: "ArrowLeft", shiftKey: true });
  await slider.trigger("keydown", { key: "End" });
  await slider.trigger("keydown", { key: "Home" });

  // Unbound useModel keeps its local state across steps:
  // 40 -> +5:45 -> +5:50 -> -5:45 -> -5:40 -> +50:90 -> -50:40 -> +50:90 -> -50:40 -> End:100 -> Home:0
  expect(emitted(wrapper)).toEqual([45, 50, 45, 40, 90, 40, 90, 40, 100, 0]);
  // Verify clamping past both limits: 0 -> +5:5 -> PageDown(-50):0, End:100 -> -5:95 -> PageUp(+50):100
  await slider.trigger("keydown", { key: "ArrowRight" });
  await slider.trigger("keydown", { key: "PageDown" });
  await slider.trigger("keydown", { key: "End" });
  await slider.trigger("keydown", { key: "ArrowLeft" });
  await slider.trigger("keydown", { key: "PageUp" });
  expect(emitted(wrapper).slice(-5)).toEqual([5, 0, 100, 95, 100]);

  const kd = new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true });
  slider.element.dispatchEvent(kd);
  expect(kd.defaultPrevented).toBe(true);

  const ignored = new KeyboardEvent("keydown", { key: "ArrowRight", ctrlKey: true, cancelable: true });
  slider.element.dispatchEvent(ignored);
  expect(ignored.defaultPrevented).toBe(false);
});

it("J3Range: decimal steps avoid floating-point drift and non-positive step falls back safely", async () => {
  const val = ref(0.1);
  const Host = defineComponent(() => () =>
    h(J3Range, {
      label: "Scale",
      min: 0,
      max: 1,
      step: 0.1,
      modelValue: val.value,
      "onUpdate:modelValue": (n: number) => {
        val.value = n;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const slider = wrapper.get('[role="slider"]');
  await slider.trigger("keydown", { key: "ArrowRight" });
  await slider.trigger("keydown", { key: "ArrowRight" });
  expect(val.value).toBe(0.3);
  expect(wrapper.get("output").text()).toBe("0.3");

  const badStep = mountRange({ min: 0, max: 10, step: 0, modelValue: 5 });
  await badStep.get('[role="slider"]').trigger("keydown", { key: "ArrowRight" });
  expect(emitted(badStep)).toEqual([6]);

  // a2.1: Home/End land directly on exact bounds even when max is off the step grid.
  const offGrid = ref(0);
  const OffGridHost = defineComponent(() => () =>
    h(J3Range, {
      label: "Off-grid",
      min: 0,
      max: 9,
      step: 4,
      modelValue: offGrid.value,
      "onUpdate:modelValue": (n: number) => {
        offGrid.value = n;
      },
    }),
  );
  const offGridWrapper = mount(OffGridHost, { attachTo: document.body });
  await offGridWrapper.get('[role="slider"]').trigger("keydown", { key: "End" });
  expect(offGrid.value).toBe(9);
  await offGridWrapper.get('[role="slider"]').trigger("keydown", { key: "Home" });
  expect(offGrid.value).toBe(0);

  // a2.1: tiny valid steps like 1e-9 advance cleanly without an 8-decimal rounding cap.
  const tiny = ref(0);
  const TinyHost = defineComponent(() => () =>
    h(J3Range, {
      label: "Tiny step",
      min: 0,
      max: 1e-8,
      step: 1e-9,
      modelValue: tiny.value,
      "onUpdate:modelValue": (n: number) => {
        tiny.value = n;
      },
    }),
  );
  const tinyWrapper = mount(TinyHost, { attachTo: document.body });
  const tinySlider = tinyWrapper.get('[role="slider"]');
  await tinySlider.trigger("keydown", { key: "ArrowRight" });
  expect(tiny.value).toBe(1e-9);
  await tinySlider.trigger("keydown", { key: "ArrowRight" });
  expect(tiny.value).toBe(2e-9);
  await tinySlider.trigger("keydown", { key: "ArrowRight" });
  expect(tiny.value).toBe(3e-9);
});

it("J3Range: pointer drag updates live and Escape or pointercancel restores the pre-drag value", async () => {
  const val = ref(40);
  const Host = defineComponent(() => () =>
    h(J3Range, {
      label: "Preview volume",
      min: 0,
      max: 100,
      step: 5,
      modelValue: val.value,
      "onUpdate:modelValue": (n: number) => {
        val.value = n;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const track = mockTrackRect(wrapper, 100, 200);

  // Press at 75% (clientX = 250) -> 75
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 250, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(75);
  expect(document.activeElement).toBe(wrapper.get('[role="slider"]').element);

  // Move to 90% (clientX = 280) -> 90
  track.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 280, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(90);

  // Escape restores 40
  const esc = new KeyboardEvent("keydown", { key: "Escape", cancelable: true });
  window.dispatchEvent(esc);
  await nextTick();
  expect(esc.defaultPrevented).toBe(true);
  expect(val.value).toBe(40);

  // Subsequent move after cancel does nothing
  track.dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: 300, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(40);

  // Commit on pointerup keeps the dragged value
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 220, bubbles: true }));
  track.dispatchEvent(new PointerEvent("pointerup", { pointerId: 2, clientX: 220, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(60);

  // pointercancel restores the pre-drag value (60)
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 3, clientX: 120, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(10);
  track.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 3, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(60);
});

it("J3Range: drag cancel restores raw bound modelValue when dynamic bounds clamp display value (a2.2)", async () => {
  const val = ref(80);
  const Host = defineComponent(() => () =>
    h(J3Range, {
      label: "Dynamic bound",
      min: 0,
      max: 60,
      step: 5,
      modelValue: val.value,
      "onUpdate:modelValue": (n: number) => {
        val.value = n;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const track = mockTrackRect(wrapper, 100, 200);
  expect(wrapper.get('[role="slider"]').attributes("aria-valuenow")).toBe("60");

  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 200, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(30);
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
  await nextTick();
  expect(val.value).toBe(80);

  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 150, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(15);
  track.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 2, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(80);
});

it("J3Range: direct mouse pointerdown on thumb explicitly focuses it with pointer modality (a2.5)", async () => {
  const wrapper = mountRange({ modelValue: 40 });
  mockTrackRect(wrapper, 100, 200);
  const thumb = wrapper.get('[role="slider"]').element as HTMLButtonElement;
  const focusSpy = vi.spyOn(thumb, "focus");
  thumb.blur();
  expect(document.activeElement).not.toBe(thumb);

  thumb.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, pointerType: "mouse", clientX: 180, bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
  expect(focusSpy).toHaveBeenCalled();
  expect(document.activeElement).toBe(thumb);
  expect(thumb.hasAttribute("data-j3-pointer-focus")).toBe(true);
  wrapper.unmount();
});

it("J3Range: native <fieldset disabled> blocks track pointerdown (a2.6)", async () => {
  const val = ref(40);
  const Host = defineComponent(() => () =>
    h("fieldset", { disabled: true }, [
      h(J3Range, {
        label: "Native disabled",
        min: 0,
        max: 100,
        step: 5,
        modelValue: val.value,
        "onUpdate:modelValue": (n: number) => {
          val.value = n;
        },
      }),
    ]),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const track = mockTrackRect(wrapper, 100, 200);
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 250, bubbles: true }));
  await nextTick();
  expect(val.value).toBe(40);
});

it("J3Range: disabled, readonly, required and error states enforce semantics and block edits", async () => {
  const disabled = mountRange({ disabled: true, modelValue: 40 });
  const dSlider = disabled.get('[role="slider"]');
  expect(disabled.classes()).toContain("j3-range--disabled");
  expect(dSlider.attributes("disabled")).toBeDefined();
  await dSlider.trigger("keydown", { key: "ArrowRight" });
  mockTrackRect(disabled);
  disabled.get(".j3-range-track").element.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 250, bubbles: true }));
  expect(emitted(disabled)).toEqual([]);

  const readonly = mountRange({ readonly: true, modelValue: 40 });
  const rSlider = readonly.get('[role="slider"]');
  expect(rSlider.attributes("disabled")).toBeUndefined();
  expect(rSlider.attributes("aria-readonly")).toBe("true");
  await rSlider.trigger("keydown", { key: "ArrowRight" });
  expect(emitted(readonly)).toEqual([]);

  const invalid = mountRange({ required: true, error: "Choose at least 10." });
  const iSlider = invalid.get('[role="slider"]');
  const id = iSlider.attributes("id")!;
  expect(iSlider.attributes("aria-required")).toBeUndefined();
  expect(iSlider.attributes("aria-invalid")).toBe("true");
  expect(iSlider.attributes("aria-describedby")).toBe(`${id}-error ${id}-required`);
  expect(invalid.get(`#${id}-required`).text()).toBe("Required");
  const err = invalid.get('[role="alert"]');
  expect(err.attributes("id")).toBe(`${id}-error`);
  expect(err.text()).toBe("× Choose at least 10.");
  expect(err.get('span[aria-hidden="true"]').element.textContent).toBe("× ");
});

it("J3Range: takes J3Field and J3Fieldset wiring via field-control and exposes focus()", async () => {
  const Host = defineComponent(() => () =>
    h(J3Fieldset, { legend: "Audio", disabled: true }, () =>
      h(J3Field, { label: "Preview volume", hint: "0 to 100.", required: true, error: "Too loud." }, () =>
        h(J3Range, { modelValue: 80 }),
      ),
    ),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  expect(wrapper.find(".j3-range-name").exists()).toBe(false);
  const label = wrapper.get("label");
  const slider = wrapper.get('[role="slider"]');
  const id = slider.attributes("id")!;
  expect(label.attributes("for")).toBe(id);
  expect(slider.attributes("disabled")).toBeDefined();
  expect(slider.attributes("aria-required")).toBeUndefined();
  expect(slider.attributes("aria-invalid")).toBe("true");
  expect(slider.attributes("aria-describedby")).toContain(wrapper.get(".j3-field-error").attributes("id")!);
  expect(slider.attributes("aria-describedby")).toContain(`${id}-required`);
  expect(wrapper.get(`#${id}-required`).text()).toBe("Required");

  const standalone = mountRange({ selectable: false });
  expect(standalone.attributes("data-j3-selectable")).toBe("false");
  (standalone.vm as unknown as { focus: () => void }).focus();
  expect(document.activeElement).toBe(standalone.get('[role="slider"]').element);
});

it("J3Range: hydrates SSR markup without mismatch warnings", async () => {
  const tree = defineComponent(() => () =>
    h(J3Field, { label: "Volume", hint: "Decibels." }, () =>
      h(J3Range, { modelValue: 40, unit: "%" }),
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
  expect(host.querySelector("output")?.textContent).toBe("40%");
  app.unmount();
  host.remove();
});

it("J3Range: CSS uses rem-only font sizes and line heights (A16 / D-056 / D-061)", () => {
  const css = readUiStyles();
  const rules = [...css.matchAll(/\n  ([^{\n]*\.j3-range(?!-slider)[^{]*)\{([^}]*)\}/g)];
  expect(rules.length).toBeGreaterThan(5);
  const text = rules.flatMap(([, , body]) => body.match(/(?:^|[\s;])(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(text.length).toBeGreaterThanOrEqual(2);
  for (const decl of text) {
    expect(decl, decl).not.toMatch(/\d(?:\.\d+)?px/);
    expect(decl, decl).not.toMatch(/(?:^|[\s:])[\d.]+rem\b/);
  }
});

it("J3Range: CSS applies touch-action: pan-y pinch-zoom unconditionally and wraps on narrow reflow (a2.7 / a2.8)", () => {
  const css = readUiStyles();
  const trackRule = css.match(/\.j3-range > \.j3-range-track \{([^}]*)\}/)?.[1] ?? "";
  expect(trackRule).toContain("touch-action: pan-y pinch-zoom;");
  expect(trackRule).not.toContain("touch-action: none");
  expect(css).not.toMatch(/@media \(pointer: coarse\)\s*\{\s*\.j3-range > \.j3-range-track/);
  expect(css).toMatch(/@media \(max-width: 400px\)[\s\S]*?\.j3-range > \.j3-range-output[\s\S]*?overflow-wrap: anywhere;/);
});

it("J3Range: tiny steps with large nonzero min advance accurately and tiny non-zero readouts never collapse to 0 (a4.1 / a4.2)", async () => {
  const { formatRangeValue, rangeKeyTarget } = await import("../src/metadata/range");
  const right = new KeyboardEvent("keydown", { key: "ArrowRight" });
  const left = new KeyboardEvent("keydown", { key: "ArrowLeft" });
  expect(rangeKeyTarget(right, 0, -16777216, 1e-9, -16777216, 1)).toBe(1e-9);
  expect(rangeKeyTarget(right, 0, -10000000, 1e-9, -10000000, 1)).toBe(1e-9);
  expect(rangeKeyTarget(left, 0, -16777216, 1e-9, -16777216, 1)).toBe(-1e-9);
  expect(rangeKeyTarget(right, 0, 0, 1e-16, 0, 1)).toBe(1e-16);
  expect(formatRangeValue(1e-16)).toBe("1e-16");
  expect(formatRangeValue(-1e-16)).toBe("−1e-16");
  expect(formatRangeValue(0)).toBe("0");

  const tiny = mountRange({ min: 0, max: 1, step: 1e-16, modelValue: 1e-16 });
  expect(tiny.get("output").text()).toBe("1e-16");
  expect(tiny.get('[role="slider"]').attributes("aria-valuetext")).toBe("1e-16");
});

it("J3Range: Escape during drag on an initially unset bound model restores a finite number, never undefined (a4.3)", async () => {
  const emittedValues: unknown[] = [];
  const model = ref<number | undefined>(undefined);
  const Host = defineComponent(() => () =>
    h(J3Range, {
      label: "Volume",
      min: 10,
      max: 100,
      modelValue: model.value,
      "onUpdate:modelValue": (next: number) => {
        emittedValues.push(next);
        model.value = next;
      },
    }),
  );
  const wrapper = mount(Host, { attachTo: document.body });
  const initialValue = Number(wrapper.get('[role="slider"]').attributes("aria-valuenow"));
  const track = mockTrackRect(wrapper, 100, 200);
  track.dispatchEvent(new PointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 260, bubbles: true }));
  await nextTick();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await nextTick();
  expect(emittedValues.length).toBeGreaterThanOrEqual(2);
  expect(emittedValues.every(v => typeof v === "number" && Number.isFinite(v))).toBe(true);
  expect(model.value).toBe(initialValue);
  wrapper.unmount();
});

it("J3Range: exact decimal snapping keeps min-anchored grid and monotonic tiny steps (a5.1 / a5.2)", async () => {
  const { rangeKeyTarget, snapRange } = await import("../src/metadata/range");
  const right = new KeyboardEvent("keydown", { key: "ArrowRight" });
  const left = new KeyboardEvent("keydown", { key: "ArrowLeft" });
  const pageUp = new KeyboardEvent("keydown", { key: "PageUp" });
  const pageDown = new KeyboardEvent("keydown", { key: "PageDown" });

  // a5.1: min-anchored grid stays anchored at min even when |value - min| / step > 1e14
  expect(snapRange(5e-15, -1.000000000000005, 1e-14, -1.000000000000005, 1)).toBe(5e-15);
  expect(rangeKeyTarget(right, 5e-15, -1.000000000000005, 1e-14, -1.000000000000005, 1)).toBe(1.5e-14);
  expect(rangeKeyTarget(left, 5e-15, -1.000000000000005, 1e-14, -1.000000000000005, 1)).toBe(-5e-15);

  // a5.2: monotonic tiny steps where places > 100 never round backwards via toPrecision(15)
  expect(rangeKeyTarget(right, 1.000000000000003e-86, 0, 1e-101, 0, 1)).toBe(1.000000000000004e-86);
  expect(rangeKeyTarget(left, 1.000000000000003e-86, 0, 1e-101, 0, 1)).toBe(1.000000000000002e-86);
  expect(rangeKeyTarget(pageUp, 1.000000000000003e-86, 0, 1e-101, 0, 1)).toBe(1.000000000000013e-86);
  expect(rangeKeyTarget(pageDown, 1.000000000000003e-86, 0, 1e-101, 0, 1)).toBe(9.99999999999993e-87);
});
