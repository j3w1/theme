import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3DatePicker,
  J3DateRangePicker,
  J3Field,
  J3Provider,
  type J3DateRangeValue,
} from "../src/index";

const FIXED_NOW = new Date("2026-12-12T12:00:00Z");

const rect = (top: number, left: number, height = 34, width = 300) => ({
  top,
  left,
  height,
  width,
  bottom: top + height,
  right: left + width,
});

describe("J3DateRangePicker and J3DatePicker (range)", () => {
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
      const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 320, 620) : rect(200, 100);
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

  it("picks a range with first click start, preview on hover, second click end and close", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DateRangePicker, {
      attachTo: document.body,
      props: {
        label: "Reporting period",
        modelValue: { start: "", end: "" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => {
          updates.push(v);
          wrapper.setProps({ modelValue: v });
        },
      },
    });

    await wrapper.find("button.j3-date-range-picker-trigger").trigger("click");
    await nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);

    // First click sets start, does NOT commit or close.
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]').trigger("click");
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]').attributes("data-range-start")).toBe("true");

    // Hover previews the span.
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-14"]').trigger("mouseenter");
    await nextTick();
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2026-12-12"]').attributes("data-in-preview")).toBe("true");
    expect(wrapper.find(".j3-date-range-picker-summary-text").text()).toContain("5 days");

    // Second click commits end and closes.
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-14"]').trigger("click");
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-10", end: "2026-12-14" }]);
    expect(wrapper.find("button.j3-date-range-picker-trigger").attributes("aria-expanded")).toBe("false");
    wrapper.unmount();
  });

  it("restarts when clicking a day before start, supports 1-day range, and never commits half range on close", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DateRangePicker, {
      attachTo: document.body,
      props: {
        label: "Period",
        modelValue: { start: "2026-12-01", end: "2026-12-05" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => {
          updates.push(v);
          wrapper.setProps({ modelValue: v });
        },
      },
    });

    const trigger = wrapper.find("button.j3-date-range-picker-trigger");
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

  it("handles month and year boundaries across two months", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DateRangePicker, {
      attachTo: document.body,
      props: {
        label: "Year boundary",
        modelValue: { start: "", end: "" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => updates.push(v),
      },
    });

    await wrapper.find("button.j3-date-range-picker-trigger").trigger("click");
    await nextTick();

    // Two months visible by default on desktop: December 2026 and January 2027.
    expect(wrapper.findAll(".j3-date-picker-cal")).toHaveLength(2);
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-28"]').trigger("click");
    await wrapper.find('button.j3-date-picker-day[data-iso="2027-01-03"]').trigger("click");
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-28", end: "2027-01-03" }]);
    wrapper.unmount();
  });

  it("validates typed inputs, min/max, disabledDates, and maxSpan with clear explanations", async () => {
    const updates: J3DateRangeValue[] = [];
    const validityEvents: boolean[] = [];
    const wrapper = mount(J3DateRangePicker, {
      attachTo: document.body,
      props: {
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

    const [startInput, endInput] = wrapper.findAll("input.j3-date-range-picker-input");

    // Half range typed -> error, never committed.
    await startInput.setValue("2026-12-10");
    await startInput.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="alert"]').text()).toContain("Enter both a start and end date.");

    // Exceeds maxSpan -> explained.
    await endInput.setValue("2026-12-20");
    await endInput.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="alert"]').text()).toContain("cannot exceed 5 days");

    // Spans disabled date -> explained.
    await startInput.setValue("2026-12-14");
    await endInput.setValue("2026-12-16");
    await endInput.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toHaveLength(0);
    expect(wrapper.find('[role="alert"]').text()).toContain("unavailable dates");

    // Valid range -> commits.
    await startInput.setValue("Dec 10, 2026");
    await endInput.setValue("Dec 14, 2026");
    await endInput.trigger("keydown", { key: "Enter" });
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-10", end: "2026-12-14" }]);
    expect(validityEvents.at(-1)).toBe(true);
    wrapper.unmount();
  });

  it("supports quick picks by default, custom presets, and removing presets with false", async () => {
    const updates: J3DateRangeValue[] = [];
    const wrapper = mount(J3DateRangePicker, {
      attachTo: document.body,
      props: {
        label: "Period",
        modelValue: { start: "", end: "" },
        "onUpdate:modelValue": (v: J3DateRangeValue) => updates.push(v),
      },
    });

    await wrapper.find("button.j3-date-range-picker-trigger").trigger("click");
    await nextTick();
    const presetLabels = wrapper.findAll("button.j3-date-range-picker-preset").map((b) => b.text());
    expect(presetLabels).toEqual(["Today", "Last 7 days", "Last 30 days", "This month", "Last month"]);

    await wrapper.findAll("button.j3-date-range-picker-preset")[1].trigger("click");
    await nextTick();
    expect(updates).toEqual([{ start: "2026-12-06", end: "2026-12-12" }]);

    // Remove presets via presets=false.
    await wrapper.setProps({ presets: false });
    await wrapper.find("button.j3-date-range-picker-trigger").trigger("click");
    await nextTick();
    expect(wrapper.findAll("button.j3-date-range-picker-preset")).toHaveLength(0);
    wrapper.unmount();
  });

  it("submits two named values in a native form", () => {
    const wrapper = mount(
      defineComponent({
        render() {
          return h("form", null, [
            h(J3DateRangePicker, {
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
    expect(rangeWrapper.find('[data-j3-cmp="J3DateRangePicker"]').exists()).toBe(true);
    await rangeWrapper.find("button.j3-date-range-picker-clear").trigger("click");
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
            h(J3DateRangePicker, { modelValue: { start: "2026-12-28", end: "2027-01-03" } }),
          ),
        ),
      ).use(UI);
      return renderToString(app);
    };

    const html2026 = await renderAt("2026-12-31T23:30:00Z");
    const html2027 = await renderAt("2027-06-15T04:00:00Z");
    expect(html2026).toContain("Dec 28 2026");
    expect(html2026).toContain("Jan 3 2027");
    expect(html2026).toBe(html2027);
  });

  it("coerces bare boolean range shorthand in SFC templates (a1.1)", () => {
    const Host = defineComponent({
      components: { J3DatePicker },
      template: `<J3DatePicker range label="Bare range" :model-value="{ start: '2026-12-10', end: '2026-12-14' }" />`,
    });
    const wrapper = mount(Host, { attachTo: document.body });
    expect(wrapper.find('[data-j3-cmp="J3DateRangePicker"]').exists()).toBe(true);
    expect(wrapper.findAll("input.j3-date-range-picker-input")).toHaveLength(2);
    wrapper.unmount();
  });

  it("preserves picked values and FormData in uncontrolled single and range pickers (a1.2)", async () => {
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
        render() {
          return h("form", null, [h(J3DateRangePicker, { name: "period", label: "Period" })]);
        },
      }),
      { attachTo: document.body },
    );
    await rangeHost.find("button.j3-date-range-picker-trigger").trigger("click");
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
              h(J3DateRangePicker, {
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

    const [startInput, endInput] = wrapper.findAll("input.j3-date-range-picker-input");
    // Invalid draft while focused sets native customValidity immediately.
    await endInput.setValue("2026-12-05");
    expect((endInput.element as HTMLInputElement).checkValidity()).toBe(false);

    // Correcting draft clears native validity immediately.
    await endInput.setValue("2026-12-16");
    expect((endInput.element as HTMLInputElement).checkValidity()).toBe(true);
    expect((startInput.element as HTMLInputElement).checkValidity()).toBe(true);

    // Synchronous submit reads the newly committed hidden values immediately.
    wrapper.find("form").element.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toEqual([["2026-12-10", "2026-12-16"]]);
    wrapper.unmount();
  });

  it("pages relative to the focused pane on PageDown/PageUp/Shift+PageDown (a1.6)", async () => {
    const wrapper = mount(J3DateRangePicker, {
      attachTo: document.body,
      props: {
        label: "Multi-month paging",
        modelValue: { start: "2026-12-10", end: "2026-12-14" },
      },
    });
    await wrapper.find("button.j3-date-range-picker-trigger").trigger("click");
    await nextTick();

    // Pane 1 is January 2027. PageDown from Jan 2 should move to Feb 2, 2027.
    const jan2 = wrapper.find('button.j3-date-picker-day[data-iso="2027-01-02"]');
    await jan2.trigger("focus");
    await jan2.trigger("keydown", { key: "PageDown" });
    await nextTick();
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2027-02-02"]').exists()).toBe(true);
    expect(document.activeElement?.getAttribute("data-iso")).toBe("2027-02-02");

    // Shift+PageDown from Feb 2, 2027 moves to Feb 2, 2028.
    const feb2 = wrapper.find('button.j3-date-picker-day[data-iso="2027-02-02"]');
    await feb2.trigger("keydown", { key: "PageDown", shiftKey: true });
    await nextTick();
    expect(wrapper.find('button.j3-date-picker-day[data-iso="2028-02-02"]').exists()).toBe(true);
    expect(document.activeElement?.getAttribute("data-iso")).toBe("2028-02-02");
    wrapper.unmount();
  });

  it("preserves picked range and FormData in uncontrolled <J3DatePicker range /> wrapper (a3.1)", async () => {
    const Host = defineComponent({
      components: { J3DatePicker },
      template: `<form><J3DatePicker range name="period" label="Period" /></form>`,
    });
    const wrapper = mount(Host, { attachTo: document.body });
    await wrapper.find("button.j3-date-range-picker-trigger").trigger("click");
    await nextTick();
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-10"]').trigger("click");
    await wrapper.find('button.j3-date-picker-day[data-iso="2026-12-14"]').trigger("click");
    await nextTick();
    await nextTick();
    const fd = new FormData(wrapper.find("form").element as HTMLFormElement);
    expect(fd.get("period-start")).toBe("2026-12-10");
    expect(fd.get("period-end")).toBe("2026-12-14");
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
              h(J3DateRangePicker, {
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
    const [, endInput] = wrapper.findAll("input.j3-date-range-picker-input");
    await endInput.setValue("2026-12-16");
    // Same-stack Enter then two submits before nextTick flush.
    endInput.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    const form = wrapper.find("form").element as HTMLFormElement;
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    form.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toEqual([
      ["2026-12-10", "2026-12-16"],
      ["2026-12-10", "2026-12-16"],
    ]);
    wrapper.unmount();
  });

  it("rejects whitespace-only drafts on required J3DateRangePicker (a3.3)", async () => {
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
              h(J3DateRangePicker, {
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
    const [startInput, endInput] = wrapper.findAll("input.j3-date-range-picker-input");
    await startInput.setValue(" ");
    await endInput.setValue(" ");
    expect((startInput.element as HTMLInputElement).checkValidity()).toBe(false);
    expect((endInput.element as HTMLInputElement).checkValidity()).toBe(false);
    wrapper.find("form").element.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toHaveLength(0);
    wrapper.unmount();
  });

  it("revalidates and cancels submit when reactive disabledDates mutates in place (a3.4)", async () => {
    const { reactive } = await import("vue");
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
                h(J3DateRangePicker, {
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
    const [startInput] = wrapper.findAll("input.j3-date-range-picker-input");
    expect((startInput.element as HTMLInputElement).checkValidity()).toBe(true);

    // Mutate reactive disabledDates in place to include Dec 11.
    disabled.push("2026-12-11");
    await nextTick();
    await nextTick();
    expect((startInput.element as HTMLInputElement).checkValidity()).toBe(false);
    wrapper.find("form").element.dispatchEvent(new Event("submit", { cancelable: true }));
    expect(submitted).toHaveLength(0);
    wrapper.unmount();
  });
});
