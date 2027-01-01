import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, reactive } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3DatePicker,
  J3Field,
  J3Provider,
  type J3DateRangePreset,
  type J3DateRangeValue,
} from "../src/index";

const FIXED_NOW = new Date("2026-12-12T12:00:00Z");

const rect = (top: number, left: number, height = 24, width = 240) => ({
  top,
  left,
  height,
  width,
  bottom: top + height,
  right: left + width,
});

const SAMPLE_PRESETS: readonly J3DateRangePreset[] = [
  { label: "Today", value: (todayIso) => ({ start: todayIso, end: todayIso }) },
  { label: "Last 7 days", value: () => ({ start: "2026-12-06", end: "2026-12-12" }) },
];

describe("J3DatePicker (range)", () => {
  let openPopovers: Set<Element>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(FIXED_NOW);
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
      const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 320, 240) : rect(200, 100);
      return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
    });
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1280);
    vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("picks a range in one field with first click start, preview on hover, second click end and close", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DatePicker<true>, {
      attachTo: document.body,
      props: {
        range: true,
        label: "Reporting period",
        modelValue: { start: "", end: "" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => {
          updates.push(v);
          wrapper.setProps({ modelValue: v });
        },
      },
    });

    expect(wrapper.find('[data-j3-cmp="J3DatePicker"]').exists()).toBe(true);
    expect(wrapper.findAll("input.j3-text-field-input")).toHaveLength(1);

    await wrapper.find("button.j3-date-picker-trigger").trigger("click");
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    // Desktop shows one compact month popover.
    expect(wrapper.findAll(".j3-date-picker-cal")).toHaveLength(1);

    // First click sets start, does NOT commit or close.
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]').trigger("click");
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]').attributes("data-range-start")).toBe("true");
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"] .j3-date-picker-day-tag').text()).toBe("Start");

    // Hover previews the span.
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-14"]').trigger("mouseenter");
    await nextTick();
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2026-12-12"]').attributes("data-in-preview")).toBe("true");
    expect(wrapper.find(".j3-date-picker-summary-text").text()).toContain("5 days");

    // Second click commits end and closes.
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-14"]').trigger("click");
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-10", end: "2026-12-14" }]);
    expect(wrapper.find("button.j3-date-picker-trigger").attributes("aria-expanded")).toBe("false");
    expect((wrapper.find("input.j3-text-field-input").element as HTMLInputElement).value).toBe("Dec 10 – Dec 14");
    wrapper.unmount();
  });

  it("restarts when clicking a day before start, supports 1-day range, and never commits half range on close", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DatePicker<true>, {
      attachTo: document.body,
      props: {
        range: true,
        label: "Period",
        modelValue: { start: "2026-12-01", end: "2026-12-05" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => {
          updates.push(v);
          wrapper.setProps({ modelValue: v });
        },
      },
    });

    const trigger = wrapper.find("button.j3-date-picker-trigger");
    await trigger.trigger("click");
    await nextTick();

    // Pick Dec 15, then pick Dec 10 (before start -> restarts at Dec 10).
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-15"]').trigger("click");
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]').trigger("click");
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]').attributes("data-range-start")).toBe("true");

    // Close mid-selection -> previous complete range is preserved, no half range emitted.
    await trigger.trigger("click");
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.props("modelValue")).toEqual({ start: "2026-12-01", end: "2026-12-05" });

    // Reopen and pick same day twice -> 1-day range.
    await trigger.trigger("click");
    await nextTick();
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-12"]').trigger("click");
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-12"]').trigger("click");
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-12", end: "2026-12-12" }]);
    wrapper.unmount();
  });

  it("handles month and year boundaries via next month navigation", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DatePicker<true>, {
      attachTo: document.body,
      props: {
        range: true,
        label: "Year boundary",
        modelValue: { start: "", end: "" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => updates.push(v),
      },
    });

    await wrapper.find("button.j3-date-picker-trigger").trigger("click");
    await nextTick();

    expect(wrapper.findAll(".j3-date-picker-cal")).toHaveLength(1);
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-28"]').trigger("click");
    await wrapper.find('button[aria-label="Next month"]').trigger("click");
    await nextTick();
    await wrapper.find('button.j3-date-picker-day[data-iso="2027-01-03"]').trigger("click");
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-28", end: "2027-01-03" }]);
    wrapper.unmount();
  });

  it("validates typed single-field range inputs, min/max, disabledDates, and maxSpan with clear explanations", async () => {
    const updates: J3DateRangeValue[] = [];
    const validityEvents: boolean[] = [];
    const wrapper = mount(J3DatePicker<true>, {
      attachTo: document.body,
      props: {
        range: true,
        label: "Sprint",
        modelValue: { start: "", end: "" },
        min: "2026-12-01",
        max: "2026-12-31",
        maxSpan: 5,
        disabledDates: ["2026-12-15"],
        "onUpdate:modelValue": (v: J3DateRangeValue) => {
          updates.push(v);
          wrapper.setProps({ modelValue: v });
        },
        onValidity: (ok: boolean) => validityEvents.push(ok),
      },
    });

    const input = wrapper.find("input.j3-text-field-input");

    // Half range typed -> error, never committed.
    await input.setValue("2026-12-10");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="alert"]').text()).toContain("Enter both a start and end date.");

    // Exceeds maxSpan -> explained.
    await input.setValue("2026-12-10 – 2026-12-20");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="alert"]').text()).toContain("cannot exceed 5 days");

    // Spans disabled date -> explained.
    await input.setValue("2026-12-14 – 2026-12-16");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="alert"]').text()).toContain("unavailable dates");

    // Valid range -> commits.
    await input.setValue("Dec 10, 2026 – Dec 14, 2026");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-10", end: "2026-12-14" }]);
    expect(validityEvents.at(-1)).toBe(true);
    wrapper.unmount();
  });

  it("hides presets unless explicitly passed and applies passed presets", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DatePicker<true>, {
      attachTo: document.body,
      props: {
        range: true,
        label: "Period",
        modelValue: { start: "", end: "" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => updates.push(v),
      },
    });

    await wrapper.find("button.j3-date-picker-trigger").trigger("click");
    await nextTick();
    expect(wrapper.findAll("button.j3-date-picker-preset")).toHaveLength(0);

    // Passing explicit presets renders them and applies on click.
    await wrapper.setProps({ presets: SAMPLE_PRESETS });
    await nextTick();
    const presetLabels = wrapper.findAll("button.j3-date-picker-preset").map((b) => b.text());
    expect(presetLabels).toEqual(["Today", "Last 7 days"]);

    await wrapper.findAll("button.j3-date-picker-preset")[1].trigger("click");
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-06", end: "2026-12-12" }]);
    wrapper.unmount();
  });

  it("submits two named values in a native form", () => {
    const wrapper = mount(
      defineComponent({
        render() {
          return h("form", null, [
            h(J3DatePicker<true>, {
              range: true,
              label: "Billing",
              name: "billing",
              modelValue: { start: "2026-12-01", end: "2026-12-15" },
            }),
          ]);
        },
      }),
      { attachTo: document.body },
    );

    const form = wrapper.find("form").element as HTMLFormElement;
    const data = new FormData(form);
    expect(data.get("billing-start")).toBe("2026-12-01");
    expect(data.get("billing-end")).toBe("2026-12-15");
    wrapper.unmount();
  });

  it("supports J3DatePicker with range=true while leaving single-date mode unchanged", async () => {
    const rangeUpdates: J3DateRangeValue[] = [];
    const rangeWrapper = mount(J3DatePicker<true>, {
      attachTo: document.body,
      props: {
        range: true,
        label: "Range via J3DatePicker",
        modelValue: { start: "2026-12-10", end: "2026-12-12" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => rangeUpdates.push(v),
      },
    });
    expect(rangeWrapper.find('[data-j3-cmp="J3DatePicker"]').exists()).toBe(true);
    await rangeWrapper.find("button.j3-text-field-clear").trigger("click");
    await nextTick();
    expect(rangeUpdates).toEqual([{ start: "", end: "" }]);
    rangeWrapper.unmount();

    const singleUpdates: string[] = [];
    const singleWrapper = mount(J3DatePicker, {
      attachTo: document.body,
      props: {
        label: "Single date",
        modelValue: "2026-12-12",
        "onUpdate:modelValue": (v: string) => singleUpdates.push(v),
      },
    });
    expect(singleWrapper.find('[data-j3-cmp="J3DatePicker"]').exists()).toBe(true);
    await singleWrapper.find("button.j3-date-picker-trigger").trigger("click");
    await nextTick();
    await singleWrapper.find('button.j3-date-picker-day[aria-label="2026-12-14"]').trigger("click");
    await nextTick();
    expect(singleUpdates).toEqual(["2026-12-14"]);
    singleWrapper.unmount();
  });

  it("renders deterministic SSR HTML across years and zones", async () => {
    const renderAt = async (isoTime: string) => {
      vi.setSystemTime(new Date(isoTime));
      const app = createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3Field, { label: "Reporting period" }, () =>
            h(J3DatePicker<true>, { range: true, modelValue: { start: "2026-12-28", end: "2027-01-03" } }),
          ),
        ),
      ).use(UI);
      return renderToString(app);
    };

    const html2026 = await renderAt("2026-12-31T23:30:00Z");
    const html2027 = await renderAt("2027-06-15T04:00:00Z");
    expect(html2026).toContain("Dec 28 2026 – Jan 3 2027");
    expect(html2026).toBe(html2027);
  });

  it("coerces bare boolean range shorthand in SFC templates (a1.1)", async () => {
    const Host = defineComponent({
      components: { J3DatePicker },
      template: `<J3DatePicker range label="Bare range" :model-value="{ start: '2026-12-10', end: '2026-12-14' }" />`,
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await nextTick();
    expect(wrapper.find('[data-j3-cmp="J3DatePicker"]').exists()).toBe(true);
    expect(wrapper.findAll("input.j3-text-field-input")).toHaveLength(1);
    expect((wrapper.find("input.j3-text-field-input").element as HTMLInputElement).value).toBe("Dec 10 – Dec 14");
    wrapper.unmount();
  });

  it("preserves picked values and FormData in uncontrolled single and range pickers (a1.2, a3.1)", async () => {
    const singleHost = mount(
      defineComponent({
        render() {
          return h("form", null, [h(J3DatePicker, { name: "due", label: "Due date" })]);
        },
      }),
      { attachTo: document.body },
    );
    await singleHost.find("button.j3-date-picker-trigger").trigger("click");
    await nextTick();
    await singleHost.find('button.j3-date-picker-day[aria-label="2026-12-14"]').trigger("click");
    await nextTick();
    await nextTick();
    expect(new FormData(singleHost.find("form").element as HTMLFormElement).get("due")).toBe("2026-12-14");
    singleHost.unmount();

    const rangeHost = mount(
      defineComponent({
        components: { J3DatePicker },
        template: `<form><J3DatePicker range name="period" label="Period" /></form>`,
      }),
      { attachTo: document.body },
    );
    await rangeHost.find("button.j3-date-picker-trigger").trigger("click");
    await nextTick();
    await rangeHost.find('button.j3-date-picker-day[data-iso="2026-12-10"]').trigger("click");
    await rangeHost.find('button.j3-date-picker-day[data-iso="2026-12-14"]').trigger("click");
    await nextTick();
    await nextTick();
    const fd = new FormData(rangeHost.find("form").element as HTMLFormElement);
    expect(fd.get("period-start")).toBe("2026-12-10");
    expect(fd.get("period-end")).toBe("2026-12-14");
    rangeHost.unmount();
  });

  it("updates native validity on input and syncs hidden form values synchronously on submit (a1.3)", async () => {
    const submitted: Array<[FormDataEntryValue | null, FormDataEntryValue | null]> = [];
    const wrapper = mount(
      defineComponent({
        render() {
          return h(
            "form",
            {
              onSubmit: (e: Event) => {
                e.preventDefault();
                const fd = new FormData(e.target as HTMLFormElement);
                submitted.push([fd.get("span-start"), fd.get("span-end")]);
              },
            },
            [
              h(J3DatePicker<true>, {
                range: true,
                name: "span",
                label: "Span",
                modelValue: { start: "2026-12-10", end: "2026-12-12" },
              }),
            ],
          );
        },
      }),
      { attachTo: document.body },
    );

    const input = wrapper.find("input.j3-text-field-input");
    // Invalid draft while focused sets native customValidity immediately.
    await input.setValue("2026-12-10 – 2026-12-05");
    expect((input.element as HTMLInputElement).checkValidity()).toBe(false);

    // Correcting draft clears native validity immediately.
    await input.setValue("2026-12-10 – 2026-12-16");
    expect((input.element as HTMLInputElement).checkValidity()).toBe(true);

    // Synchronous submit reads the newly committed hidden values immediately.
    wrapper.find("form").element.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toEqual([["2026-12-10", "2026-12-16"]]);
    wrapper.unmount();
  });

  it("pages by month and year on PageDown/PageUp/Shift+PageDown (a1.6)", async () => {
    const wrapper = mount(J3DatePicker<true>, {
      attachTo: document.body,
      props: {
        range: true,
        label: "Paging",
        modelValue: { start: "2026-12-10", end: "2026-12-14" },
      },
    });
    await wrapper.find("button.j3-date-picker-trigger").trigger("click");
    await nextTick();

    const dec10 = wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]');
    await dec10.trigger("focus");
    await dec10.trigger("keydown", { key: "PageDown" });
    await nextTick();
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2027-01-10"]').exists()).toBe(true);
    expect(document.activeElement?.getAttribute("data-iso")).toBe("2027-01-10");

    const jan10 = wrapper.find('button.j3-date-picker-day[data-iso="2027-01-10"]');
    await jan10.trigger("keydown", { key: "PageDown", shiftKey: true });
    await nextTick();
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2028-01-10"]').exists()).toBe(true);
    expect(document.activeElement?.getAttribute("data-iso")).toBe("2028-01-10");
    wrapper.unmount();
  });

  it("keeps pending commit on same-stack Enter + requestSubmit and double requestSubmit (a3.2)", async () => {
    const submitted: Array<[FormDataEntryValue | null, FormDataEntryValue | null]> = [];
    const rangeState = { start: "2026-12-10", end: "2026-12-12" };
    const Host = defineComponent({
      setup() {
        return () =>
          h(
            "form",
            {
              onSubmit: (e: Event) => {
                e.preventDefault();
                const fd = new FormData(e.target as HTMLFormElement);
                submitted.push([fd.get("span-start"), fd.get("span-end")]);
              },
            },
            [
              h(J3DatePicker<true>, {
                range: true,
                name: "span",
                label: "Span",
                modelValue: rangeState,
                "onUpdate:modelValue": (v: J3DateRangeValue) => {
                  rangeState.start = v.start;
                  rangeState.end = v.end;
                },
              }),
            ],
          );
      },
    });
    const wrapper = mount(Host, { attachTo: document.body });
    const input = wrapper.find("input.j3-text-field-input");
    await input.setValue("2026-12-10 – 2026-12-16");
    // Same-stack Enter then two submits before nextTick flush.
    input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const form = wrapper.find("form").element as HTMLFormElement;
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toEqual([
      ["2026-12-10", "2026-12-16"],
      ["2026-12-10", "2026-12-16"],
    ]);
    wrapper.unmount();
  });

  it("rejects whitespace-only drafts on required range J3DatePicker (a3.3)", async () => {
    const submitted: number[] = [];
    const wrapper = mount(
      defineComponent({
        render() {
          return h(
            "form",
            {
              onSubmit: (e: Event) => {
                if (e.defaultPrevented) return;
                e.preventDefault();
                submitted.push(1);
              },
            },
            [
              h(J3DatePicker<true>, {
                range: true,
                name: "req",
                label: "Required range",
                required: true,
                modelValue: { start: "2026-12-10", end: "2026-12-12" },
              }),
            ],
          );
        },
      }),
      { attachTo: document.body },
    );
    const input = wrapper.find("input.j3-text-field-input");
    await input.setValue("   ");
    expect((input.element as HTMLInputElement).checkValidity()).toBe(false);
    wrapper.find("form").element.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toHaveLength(0);
    wrapper.unmount();
  });

  it("revalidates and cancels submit when reactive disabledDates mutates in place (a3.4)", async () => {
    const disabled = reactive<string[]>([]);
    const submitted: number[] = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              "form",
              {
                onSubmit: (e: Event) => {
                  if (e.defaultPrevented) return;
                  e.preventDefault();
                  submitted.push(1);
                },
              },
              [
                h(J3DatePicker<true>, {
                  range: true,
                  name: "lim",
                  label: "Limited",
                  modelValue: { start: "2026-12-10", end: "2026-12-12" },
                  disabledDates: disabled,
                }),
              ],
            );
        },
      }),
      { attachTo: document.body },
    );
    const input = wrapper.find("input.j3-text-field-input");
    expect((input.element as HTMLInputElement).checkValidity()).toBe(true);

    // Mutate reactive disabledDates in place to include Dec 11.
    disabled.push("2026-12-11");
    await nextTick();
    await nextTick();
    expect((input.element as HTMLInputElement).checkValidity()).toBe(false);
    wrapper.find("form").element.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toHaveLength(0);
    wrapper.unmount();
  });

  it("keeps a valid 1-day range valid when focused and confirmed with Enter (a3.1)", async () => {
    const validityEvents: boolean[] = [];
    const submitted: Array<[FormDataEntryValue | null, FormDataEntryValue | null]> = [];
    const wrapper = mount(
      defineComponent({
        render() {
          return h(
            "form",
            {
              onSubmit: (e: Event) => {
                if (e.defaultPrevented) return;
                e.preventDefault();
                const fd = new FormData(e.target as HTMLFormElement);
                submitted.push([fd.get("one-start"), fd.get("one-end")]);
              },
            },
            [
              h(J3DatePicker<true>, {
                range: true,
                name: "one",
                label: "Single-day range",
                modelValue: { start: "2026-12-12", end: "2026-12-12" },
                onValidity: (ok: boolean) => validityEvents.push(ok),
              }),
            ],
          );
        },
      }),
      { attachTo: document.body },
    );

    const input = wrapper.find("input.j3-text-field-input");
    await input.trigger("focus");
    await nextTick();
    expect((input.element as HTMLInputElement).value).toBe("2026-12-12 – 2026-12-12");
    await input.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(validityEvents.at(-1)).toBe(true);
    expect((input.element as HTMLInputElement).checkValidity()).toBe(true);
    wrapper.find("form").element.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toEqual([["2026-12-12", "2026-12-12"]]);
    wrapper.unmount();
  });
});
