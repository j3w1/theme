import { mount } from "@vue/test-utils";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import UI, {
  J3Field,
  J3MonthPicker,
  J3Provider,
  type J3MonthPickerValue,
  type J3MonthSpan,
} from "../src/index";
import {
  defaultMonthPresets,
  enabledMonthsBetween,
  isMonthDisabled,
  monthFullSummary,
  monthIndex,
  monthIso,
  monthLabel,
  monthSummary,
  monthYear,
  normalizeMonthSelection,
  validateMonthSpan,
} from "../src/primitives/month-calendar";

const FIXED_NOW = new Date("2026-12-12T12:00:00Z");

const rect = (top: number, left: number, height = 34, width = 240) => ({
  top,
  left,
  height,
  width,
  bottom: top + height,
  right: left + width,
});

describe("month-calendar primitives", () => {
  it("parses, formats and computes month indices across year boundaries", () => {
    expect(monthIndex("0001-01")).toBe(0);
    expect(monthIndex("2026-12")).toBe(2025 * 12 + 11);
    expect(monthIndex("2027-01")).toBe(monthIndex("2026-12") + 1);
    expect(monthIndex("0000-01")).toBe(-1);
    expect(monthIndex("2026-13")).toBe(-1);
    expect(monthIndex("2026-00")).toBe(-1);
    expect(monthIndex("2026-1")).toBe(-1);
    expect(monthIso(monthIndex("2026-12") + 1)).toBe("2027-01");
    expect(monthYear(monthIndex("2027-01"))).toBe(2027);
    expect(monthLabel(monthIndex("2026-11"))).toBe("Nov 2026");
    expect(monthLabel(monthIndex("2026-11"), true)).toBe("November 2026");
  });

  it("formats short and full summaries for single, two, contiguous, non-contiguous and cross-year spans", () => {
    expect(monthSummary([], false)).toBe("");
    expect(monthSummary([monthIndex("2026-12")], false)).toBe("Dec 2026");
    expect(monthSummary([monthIndex("2026-11"), monthIndex("2026-12")], false)).toBe("Nov, Dec 2026");
    expect(monthSummary([monthIndex("2026-10"), monthIndex("2026-11"), monthIndex("2026-12")], false)).toBe("Oct–Dec 2026");
    expect(monthSummary([monthIndex("2026-11"), monthIndex("2027-01")], true)).toBe("Nov 2026–Jan 2027");
    expect(
      monthSummary(
        ["2026-01", "2026-03", "2026-05", "2026-07", "2026-09"].map(monthIndex),
        false,
      ),
    ).toBe("5 months");
    expect(monthFullSummary([monthIndex("2026-11"), monthIndex("2026-12")], false)).toBe("November 2026, December 2026");
    expect(monthFullSummary([monthIndex("2026-11"), monthIndex("2026-12"), monthIndex("2027-01")], true)).toBe("November 2026 to January 2027");
  });

  it("normalizes, validates and filters disabled months", () => {
    expect(normalizeMonthSelection(["2026-12", "2026-10", "2026-12", "bad"], "multiple").map(monthIso)).toEqual([
      "2026-10",
      "2026-12",
    ]);
    expect(isMonthDisabled(monthIndex("2026-05"), "2026-06", "2026-12")).toBe(true);
    expect(isMonthDisabled(monthIndex("2026-08"), "2026-06", "2026-12", ["2026-08"])).toBe(true);
    expect(enabledMonthsBetween(monthIndex("2026-10"), monthIndex("2027-01"), undefined, undefined, ["2026-11"]).map(monthIso)).toEqual([
      "2026-10",
      "2026-12",
      "2027-01",
    ]);
    expect(validateMonthSpan("2026-10", "2026-12", { disabledMonths: ["2026-11"] }).valid).toBe(false);
    expect(validateMonthSpan("2026-12", "2026-10").valid).toBe(false);
    expect(validateMonthSpan("2026-10", "2026-12").valid).toBe(true);
  });

  it("computes default quick picks across year boundaries", () => {
    const presets = defaultMonthPresets("multiple");
    expect(presets.map((p) => p.label)).toEqual(["This month", "Last 3 months", "This quarter", "This year"]);
    const last3 = presets[1]!.value;
    expect(typeof last3 === "function" ? last3("2027-01") : last3).toEqual(["2026-11", "2026-12", "2027-01"]);
    const quarter = presets[2]!.value;
    expect(typeof quarter === "function" ? quarter("2027-01") : quarter).toEqual(["2027-01", "2027-02", "2027-03"]);
  });
});

describe("J3MonthPicker component", () => {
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
      const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 280, 260) : rect(200, 100);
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

  it("toggles multiple months, supports enabled-only Shift-click growing/reversing while preserving unrelated picks", async () => {
    const updates: J3MonthPickerValue[] = [];
    const wrapper = mount(J3MonthPicker, {
      attachTo: document.body,
      props: {
        label: "Billing months",
        modelValue: ["2026-01"],
        disabledMonths: ["2026-05"],
        "onUpdate:modelValue": (v: J3MonthPickerValue) => {
          updates.push(v);
          wrapper.setProps({ modelValue: v });
        },
      },
    });

    await wrapper.find("button.j3-month-picker-trigger").trigger("click");
    await nextTick();

    // Click Apr 2026 -> adds Apr while keeping Jan; anchor = Apr
    await wrapper.find('button.j3-month-picker-cell[data-month="2026-04"]').trigger("click");
    expect(updates.at(-1)).toEqual(["2026-01", "2026-04"]);

    // Shift-click Jul 2026 -> selects Apr, Jun, Jul (skipping disabled May) while preserving Jan
    await wrapper.find('button.j3-month-picker-cell[data-month="2026-07"]').trigger("click", { shiftKey: true });
    expect(updates.at(-1)).toEqual(["2026-01", "2026-04", "2026-06", "2026-07"]);

    // Shift-click Feb 2026 -> reverses from anchor Apr to Feb (Feb, Mar, Apr) while preserving Jan and dropping Jun, Jul
    await wrapper.find('button.j3-month-picker-cell[data-month="2026-02"]').trigger("click", { shiftKey: true });
    expect(updates.at(-1)).toEqual(["2026-01", "2026-02", "2026-03", "2026-04"]);
    expect(wrapper.find(".j3-month-picker-value").text()).toBe("Jan–Apr 2026");

    // Full spoken summary is present for assistive technology
    expect(wrapper.find(".j3-month-picker-sr").text()).toContain("January 2026, February 2026, March 2026, April 2026");
  });

  it("supports single mode (selects and closes) and span mode (drafts start, rejects disabled middle, commits valid span)", async () => {
    const singleUpdates: string[] = [];
    const single = mount(J3MonthPicker<"single">, {
      attachTo: document.body,
      props: {
        mode: "single",
        label: "Statement month",
        modelValue: "",
        "onUpdate:modelValue": (v: string) => {
          singleUpdates.push(v);
          single.setProps({ modelValue: v });
        },
      },
    });
    await single.find("button.j3-month-picker-trigger").trigger("click");
    await single.find('button.j3-month-picker-cell[data-month="2026-09"]').trigger("click");
    expect(singleUpdates.at(-1)).toBe("2026-09");
    expect(single.find('[role="dialog"]').exists()).toBe(false);

    const spanUpdates: J3MonthSpan[] = [];
    const span = mount(J3MonthPicker<"span">, {
      attachTo: document.body,
      props: {
        mode: "span",
        label: "Reporting span",
        modelValue: { start: "", end: "" },
        disabledMonths: ["2026-11"],
        "onUpdate:modelValue": (v: J3MonthSpan) => {
          spanUpdates.push(v);
          span.setProps({ modelValue: v });
        },
      },
    });
    await span.find("button.j3-month-picker-trigger").trigger("click");
    await span.find('button.j3-month-picker-cell[data-month="2026-10"]').trigger("click");
    expect(spanUpdates).toHaveLength(0);
    // Attempting to span across disabled 2026-11 does not commit and shows notice
    await span.find('button.j3-month-picker-cell[data-month="2026-12"]').trigger("click");
    expect(spanUpdates).toHaveLength(0);
    expect(span.find(".j3-month-picker-hint--error").text()).toContain("unavailable");
    // Picking 2026-10 again commits 1-month span and closes
    await span.find('button.j3-month-picker-cell[data-month="2026-10"]').trigger("click");
    expect(spanUpdates.at(-1)).toEqual({ start: "2026-10", end: "2026-10" });
    expect(span.find('[role="dialog"]').exists()).toBe(false);
  });

  it("submits repeated hidden inputs in multiple mode and start/end names in span mode", () => {
    const multiForm = mount({
      components: { J3MonthPicker },
      template: `<form><J3MonthPicker name="months" :model-value="['2026-10', '2026-12']" /></form>`,
    });
    const multiFd = new FormData(multiForm.find("form").element as HTMLFormElement);
    expect(multiFd.getAll("months")).toEqual(["2026-10", "2026-12"]);

    const spanForm = mount({
      components: { J3MonthPicker },
      template: `<form><J3MonthPicker mode="span" name="period" :model-value="{ start: '2026-10', end: '2026-12' }" /></form>`,
    });
    const spanFd = new FormData(spanForm.find("form").element as HTMLFormElement);
    expect(spanFd.get("period-start")).toBe("2026-10");
    expect(spanFd.get("period-end")).toBe("2026-12");
  });

  it("renders deterministically on the server regardless of system clock", async () => {
    const renderAt = async (isoDate: string) => {
      vi.setSystemTime(new Date(isoDate));
      const app = createSSRApp(() =>
        h(J3Provider, null, () =>
          h(J3Field, { label: "Billing months" }, () =>
            h(J3MonthPicker, { modelValue: ["2026-11", "2026-12"] }),
          ),
        ),
      ).use(UI);
      return renderToString(app);
    };
    const html2026 = await renderAt("2026-12-12T12:00:00Z");
    const html2031 = await renderAt("2031-03-04T23:59:59Z");
    expect(html2026).toBe(html2031);
    expect(html2026).toContain("Nov, Dec 2026");
  });

  it("marks only span endpoints aria-pressed=true and interior months data-in-span=true (a3.2)", async () => {
    const wrapper = mount(J3MonthPicker<"span">, {
      attachTo: document.body,
      props: {
        mode: "span",
        label: "Quarter span",
        modelValue: { start: "2026-10", end: "2026-12" },
      },
    });
    await wrapper.find("button.j3-month-picker-trigger").trigger("click");
    await nextTick();
    expect(wrapper.find('button.j3-month-picker-cell[data-month="2026-10"]').attributes("aria-pressed")).toBe("true");
    expect(wrapper.find('button.j3-month-picker-cell[data-month="2026-10"]').attributes("data-span-start")).toBe("true");
    expect(wrapper.find('button.j3-month-picker-cell[data-month="2026-11"]').attributes("aria-pressed")).toBe("false");
    expect(wrapper.find('button.j3-month-picker-cell[data-month="2026-11"]').attributes("data-in-span")).toBe("true");
    expect(wrapper.find('button.j3-month-picker-cell[data-month="2026-12"]').attributes("aria-pressed")).toBe("true");
    expect(wrapper.find('button.j3-month-picker-cell[data-month="2026-12"]').attributes("data-span-end")).toBe("true");
  });

  it("ignores malformed max during keyboard navigation instead of clamping to 0001-01 (a3.3) and forwards aria-describedby (a3.4)", async () => {
    const wrapper = mount(J3MonthPicker, {
      attachTo: document.body,
      props: {
        label: "Billing months",
        modelValue: ["2026-06"],
        max: "2026-12-31",
      },
      attrs: {
        "aria-describedby": "custom-hint",
      },
    });
    expect(wrapper.find("button.j3-month-picker-trigger").attributes("aria-describedby")).toContain("custom-hint");
    await wrapper.find("button.j3-month-picker-trigger").trigger("click");
    await nextTick();
    await wrapper.find('button.j3-month-picker-cell[data-month="2026-06"]').trigger("keydown", { key: "ArrowRight" });
    await nextTick();
    expect(wrapper.find("button.j3-month-picker-year-btn").text()).toBe("2026");
    expect(wrapper.find('button.j3-month-picker-cell[data-month="2026-07"]').attributes("tabindex")).toBe("0");
  });
});
