import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { J3Field, J3Fieldset, J3Provider, J3TimePicker } from "../src/index";

const rect = (top: number, left: number, height = 24, width = 104) => ({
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
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 260, 176) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("renders default time mode trigger with formatted value, label and 8x5 rose chevron", () => {
  const wrapper = mount(J3TimePicker, { props: { label: "Start time", modelValue: "09:30" } });
  expect(wrapper.classes()).toContain("j3-time-picker");
  expect(wrapper.attributes("data-j3-cmp")).toBe("J3TimePicker");
  expect(wrapper.get(".j3-time-picker-label").text()).toBe("Start time");
  const trigger = wrapper.get("button.j3-time-picker-trigger");
  expect(trigger.attributes("type")).toBe("button");
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(trigger.attributes("aria-label")).toBe("Start time 09:30");
  expect(trigger.get(".j3-time-val").text()).toBe("09:30");
  const svg = trigger.get("svg.j3-time-picker-chevron");
  expect(svg.attributes("width")).toBe("8");
  expect(svg.attributes("height")).toBe("5");
  expect(svg.attributes("aria-hidden")).toBe("true");
  // Unset modelValue defaults to 09:00 in time mode.
  const bare = mount(J3TimePicker);
  expect(bare.find(".j3-time-picker-label").exists()).toBe(false);
  expect(bare.get(".j3-time-val").text()).toBe("09:00");
  expect(bare.get("button.j3-time-picker-trigger").attributes("aria-label")).toBe("Time 09:00");
});

it("formats 12-hour times when use24h is false and includes off-step modelValue in sorted order", async () => {
  const wrapper = mount(J3TimePicker, {
    props: { label: "Start", modelValue: "14:15", use24h: false, minuteStep: 30 },
    attachTo: document.body,
  });
  expect(wrapper.get(".j3-time-val").text()).toBe("2:15 PM");
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const options = wrapper.findAll('[role="option"]');
  // 48 half-hour slots + 1 off-step 14:15 = 49 options.
  expect(options.length).toBe(49);
  const labels = options.map((opt) => opt.get(".j3-time-opt-label").text());
  expect(labels[0]).toBe("12:00 AM");
  expect(labels[24]).toBe("12:00 PM");
  const idx = labels.indexOf("2:15 PM");
  expect(idx).toBe(29);
  expect(labels[idx - 1]).toBe("2:00 PM");
  expect(labels[idx + 1]).toBe("2:30 PM");
  expect(options[idx].attributes("aria-selected")).toBe("true");
  expect(options[idx].get(".j3-time-tick").text()).toBe("✓");
  expect(options[idx].get(".j3-time-tick").attributes("aria-hidden")).toBe("true");
  wrapper.unmount();
});

it("respects minuteStep bounds and clamps out-of-range steps", async () => {
  const step15 = mount(J3TimePicker, { props: { minuteStep: 15, modelValue: "09:00" }, attachTo: document.body });
  await step15.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  expect(step15.findAll('[role="option"]').length).toBe(96);
  step15.unmount();

  const step90 = mount(J3TimePicker, { props: { minuteStep: 90, modelValue: "09:00" }, attachTo: document.body });
  await step90.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  expect(step90.findAll('[role="option"]').length).toBe(24);
  step90.unmount();
});

it("filters options with jump queries (10p, 22, 14:30), navigates with arrows and selects on Enter or click", async () => {
  const selected = ref("09:00");
  const wrapper = mount(
    () =>
      h(J3TimePicker, {
        label: "Start time",
        modelValue: selected.value,
        "onUpdate:modelValue": (value: string) => {
          selected.value = value;
        },
      }),
    { attachTo: document.body },
  );
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const filter = wrapper.get("input.j3-time-filter");
  expect(filter.attributes("placeholder")).toBe("Jump (22, 10p)…");
  expect(filter.attributes("aria-label")).toBe("Filter time");

  // Jump query "10p" matches 22:00 and 22:30.
  await filter.setValue("10p");
  await nextTick();
  expect(wrapper.findAll('[role="option"]').map((o) => o.get(".j3-time-opt-label").text())).toEqual(["22:00", "22:30"]);
  // ArrowDown moves highlight to 22:30, Enter selects it and closes popup.
  await filter.trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(wrapper.findAll('[role="option"]')[1].classes()).toContain("j3-time-opt--hi");
  await filter.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(selected.value).toBe("22:30");
  expect(wrapper.find(".j3-time-pop").exists()).toBe(false);

  // Reopen, query non-matching text -> empty state.
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  await wrapper.get("input.j3-time-filter").setValue("99:99");
  await nextTick();
  expect(wrapper.findAll('[role="option"]').length).toBe(0);
  expect(wrapper.get(".j3-time-empty").text()).toBe("No matching time");

  // Filter by "14:30" and click option.
  await wrapper.get("input.j3-time-filter").setValue("14:30");
  await nextTick();
  await wrapper.get('[role="option"]').trigger("click");
  await nextTick();
  expect(selected.value).toBe("14:30");
  expect(wrapper.find(".j3-time-pop").exists()).toBe(false);
  wrapper.unmount();
});

it("supports duration mode with default durations and custom options", async () => {
  const duration = ref("1 h");
  const wrapper = mount(
    () =>
      h(J3TimePicker, {
        mode: "duration",
        label: "Break reminder",
        modelValue: duration.value,
        "onUpdate:modelValue": (value: string) => {
          duration.value = value;
        },
      }),
    { attachTo: document.body },
  );
  expect(wrapper.classes()).toContain("j3-time-picker--duration");
  expect(wrapper.get(".j3-time-val").text()).toBe("1 h");
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  expect(wrapper.get("input.j3-time-filter").attributes("placeholder")).toBe("Filter duration…");
  expect(wrapper.findAll('[role="option"]').map((o) => o.get(".j3-time-opt-label").text())).toEqual([
    "–",
    "30 min",
    "1 h",
    "2 h",
    "3 h",
    "4 h",
    "6 h",
    "8 h",
    "10 h",
  ]);
  await wrapper.get("input.j3-time-filter").setValue("nope");
  await nextTick();
  expect(wrapper.get(".j3-time-empty").text()).toBe("No matching duration");
  await wrapper.get("input.j3-time-filter").setValue("4 h");
  await nextTick();
  await wrapper.get('[role="option"]').trigger("click");
  await nextTick();
  expect(duration.value).toBe("4 h");
  wrapper.unmount();

  const custom = mount(J3TimePicker, {
    mode: "duration",
    props: {
      mode: "duration",
      modelValue: "15m",
      options: [
        { value: "15m", label: "15 minutes" },
        { value: "45m", label: "45 minutes" },
      ],
    },
    attachTo: document.body,
  });
  expect(custom.get(".j3-time-val").text()).toBe("15 minutes");
  await custom.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  await custom.findAll('[role="option"]')[1].trigger("click");
  expect(custom.emitted("update:modelValue")).toEqual([["45m"]]);
  custom.unmount();
});

it("supports range mode with 7 day chips, multi-select, start/end pickers and next day caption", async () => {
  const start = ref("22:00");
  const end = ref("07:00");
  const days = ref([1, 2, 3, 4, 5]);
  const wrapper = mount(
    () =>
      h(J3TimePicker, {
        mode: "range",
        label: "Quiet hours",
        start: start.value,
        end: end.value,
        days: days.value,
        "onUpdate:start": (v: string) => {
          start.value = v;
        },
        "onUpdate:end": (v: string) => {
          end.value = v;
        },
        "onUpdate:days": (v: number[]) => {
          days.value = v;
        },
      }),
    { attachTo: document.body },
  );
  expect(wrapper.classes()).toContain("j3-time-picker--range");
  const chips = wrapper.findAll("button.j3-day-chip");
  expect(chips.length).toBe(7);
  expect(chips.map((c) => c.attributes("aria-label"))).toEqual([
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ]);
  expect(chips.map((c) => c.text())).toEqual(["S", "M", "T", "W", "T", "F", "S"]);
  expect(chips.map((c) => c.attributes("aria-pressed"))).toEqual([
    "false",
    "true",
    "true",
    "true",
    "true",
    "true",
    "false",
  ]);

  // Toggle Sunday on -> sorted [0, 1, 2, 3, 4, 5]; toggle Monday off -> [0, 2, 3, 4, 5].
  await chips[0].trigger("click");
  expect(days.value).toEqual([0, 1, 2, 3, 4, 5]);
  await chips[1].trigger("click");
  expect(days.value).toEqual([0, 2, 3, 4, 5]);

  // "from" / "to" words and "next day" caption when end <= start.
  expect(wrapper.findAll(".j3-range-word").map((w) => w.text())).toEqual(["from", "to"]);
  expect(wrapper.get(".j3-next-day").text()).toBe("next day");

  // Update end to 23:00 (> 22:00) -> "next day" disappears.
  end.value = "23:00";
  await nextTick();
  expect(wrapper.find(".j3-next-day").exists()).toBe(false);

  // Equal start and end (22:00 -> 22:00) -> "next day" appears.
  end.value = "22:00";
  await nextTick();
  expect(wrapper.find(".j3-next-day").exists()).toBe(true);
  wrapper.unmount();

  // showDays=false hides day chips.
  const noDays = mount(J3TimePicker, { props: { mode: "range", showDays: false } });
  expect(noDays.find(".j3-day-chips").exists()).toBe(false);
});

it("allows deselecting the last active day chip in range mode without snapping back", async () => {
  const days = ref([5]);
  const wrapper = mount(() =>
    h(J3TimePicker, {
      mode: "range",
      days: days.value,
      "onUpdate:days": (v: number[]) => {
        days.value = v;
      },
    }),
  );
  const chips = wrapper.findAll("button.j3-day-chip");
  expect(chips[5].attributes("aria-pressed")).toBe("true");
  await chips[5].trigger("click");
  expect(days.value).toEqual([]);
  await nextTick();
  expect(chips.every((c) => c.attributes("aria-pressed") === "false")).toBe(true);
});

it("wires J3Field and J3Fieldset state, and renders standalone error alerts cleanly", async () => {
  const locked = ref(false);
  const wrapper = mount(() =>
    h(J3Fieldset, { legend: "Window", disabled: locked.value }, () => [
      h(J3Field, { label: "Start", hint: "24-hour local time.", required: true }, () =>
        h(J3TimePicker, { label: "Start", modelValue: "09:30" }),
      ),
      h(J3Field, { label: "Cutoff", error: "Choose a time after 09:30." }, () =>
        h(J3TimePicker, { modelValue: "08:00" }),
      ),
    ]),
  );
  // Inside J3Field, J3TimePicker drops its own duplicate visible label.
  expect(wrapper.findAll(".j3-time-picker-label").length).toBe(0);
  const triggers = wrapper.findAll("button.j3-time-picker-trigger");
  const labels = wrapper.findAll("label.j3-field-label");
  expect(triggers[0].attributes("id")).toBe(labels[0].attributes("for"));
  expect(triggers[0].attributes("aria-required")).toBe("true");
  expect(triggers[0].attributes("aria-describedby")).toBe(`${triggers[0].attributes("id")}-message`);
  expect(triggers[1].attributes("aria-invalid")).toBe("true");
  expect(triggers[1].attributes("aria-describedby")).toBe(`${triggers[1].attributes("id")}-message`);
  locked.value = true;
  await nextTick();
  expect(triggers.map((t) => t.attributes("disabled"))).toEqual(["", ""]);

  // Standalone error renders × alert line and sets aria-invalid + aria-describedby.
  const standalone = mount(J3TimePicker, {
    props: { label: "Start", modelValue: "14:15", error: "Choose a time after 09:30." },
  });
  const btn = standalone.get("button.j3-time-picker-trigger");
  const err = standalone.get(".j3-time-picker-error");
  expect(btn.attributes("aria-invalid")).toBe("true");
  expect(btn.attributes("aria-describedby")).toBe(err.attributes("id"));
  expect(err.attributes("role")).toBe("alert");
  expect(err.text()).toBe("× Choose a time after 09:30.");
  expect(err.get('[aria-hidden="true"]').text()).toBe("×");
});

it("blocks opening and toggling when disabled or readonly, keeping readonly focusable", async () => {
  const disabled = mount(J3TimePicker, { props: { label: "Locked", modelValue: "10:00", disabled: true } });
  expect(disabled.get("button.j3-time-picker-trigger").attributes("disabled")).toBeDefined();
  await disabled.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  expect(disabled.find(".j3-time-pop").exists()).toBe(false);

  const readonly = mount(J3TimePicker, { props: { label: "Fixed", modelValue: "10:00", readonly: true } });
  const roBtn = readonly.get("button.j3-time-picker-trigger");
  expect(roBtn.attributes("disabled")).toBeUndefined();
  expect(roBtn.attributes("aria-readonly")).toBe("true");
  await roBtn.trigger("click");
  await nextTick();
  expect(readonly.find(".j3-time-pop").exists()).toBe(false);

  const roRange = mount(J3TimePicker, { props: { mode: "range", readonly: true, days: [5] } });
  await roRange.findAll("button.j3-day-chip")[0].trigger("click");
  expect(roRange.emitted("update:days")).toBeUndefined();
});

it("respects selectable prop and J3Provider inheritance", () => {
  expect(mount(J3TimePicker).attributes("data-j3-selectable")).toBe("true");
  const wrapper = mount(() =>
    h(J3Provider, { selectable: false }, () => [h(J3TimePicker), h(J3TimePicker, { selectable: "all" })]),
  );
  expect(wrapper.findAll(".j3-time-picker").map((el) => el.attributes("data-j3-selectable"))).toEqual(["false", "all"]);
});

it("renders deterministically on the server and hydrates without mismatch warnings", async () => {
  const tree = () =>
    h(J3Provider, null, () => [
      h(J3Field, { label: "Start time", hint: "24-hour clock.", required: true }, () =>
        h(J3TimePicker, { modelValue: "09:30" }),
      ),
      h(J3TimePicker, { label: "Start", modelValue: "14:15", error: "Choose a time after 09:30." }),
      h(J3TimePicker, { mode: "duration", label: "Break reminder", modelValue: "1 h" }),
      h(J3TimePicker, { mode: "range", label: "Quiet hours", start: "22:00", end: "07:00", days: [1, 2, 3, 4, 5] }),
    ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  expect(html).toContain("09:30");
  expect(html).toContain("next day");
  expect(html).toContain('aria-label="Sunday"');

  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.map((args) => String(args[0])).filter((text) => /hydration|mismatch/i.test(text))).toEqual([]);
  app.unmount();
  host.remove();
});

it("uses D-061 rem text sizes, D-074 toggle-rest, D-073 data-rule, D-062 on-hover/on-press and zero literal colours", () => {
  const css = readFileSync(path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/components/j3timepicker.css"), "utf8");
  const rules = [...css.matchAll(/\n  ([^{}\n@]*\.j3-time-picker(?![\w-])[^{]*)\{([^}]*)\}/g)].map((m) => m[2]);
  expect(rules.length).toBeGreaterThan(5);
  const joined = rules.join("\n");
  // A49 (1): .j3-time-filter-wrap references var(--color-v5-data-rule) (D-073).
  expect(joined).toContain("var(--color-v5-data-rule)");
  // A49 (2): unchosen day chip references var(--color-v5-toggle-rest) (D-074).
  expect(joined).toContain("var(--color-v5-toggle-rest)");
  // D-062: chosen day chip hover/press reference --color-v5-on-hover and --color-v5-on-press.
  expect(joined).toContain("var(--color-v5-on-hover)");
  expect(joined).toContain("var(--color-v5-on-press)");
  // Zero literal hex or rgb/hsl colours in J3TimePicker rules.
  expect(joined).not.toMatch(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
  // Every font-size and line-height uses rem or tokens (no px text sizing).
  const textDecls = rules.flatMap((body) => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(textDecls.length).toBeGreaterThanOrEqual(5);
  for (const decl of textDecls) expect(decl, decl).not.toMatch(/\d(?:\.\d+)?px/);
});

it("keeps distinct Start/End names, working J3Field label target, required semantics, and no duplicate ids for range mode (DOM and SSR)", async () => {
  const tree = () =>
    h(J3Provider, null, () =>
      h(J3Field, { label: "Quiet hours", hint: "Local schedule.", required: true }, () =>
        h(J3TimePicker, { mode: "range", start: "22:00", end: "07:00", days: [1, 2, 3] }),
      ),
    );
  const wrapper = mount(tree, { attachTo: document.body });
  const label = wrapper.get("label.j3-field-label");
  const labelFor = label.attributes("for");
  expect(labelFor).toBeTruthy();
  const triggers = wrapper.findAll("button.j3-time-picker-trigger");
  expect(triggers.length).toBe(2);
  // Start trigger owns field.id so label[for] targets a real labelable control without duplicating IDs.
  expect(triggers[0].attributes("id")).toBe(labelFor);
  expect((label.element as HTMLLabelElement).control).toBe(triggers[0].element);
  expect(triggers[1].attributes("id")).toBeUndefined();
  expect(wrapper.element.querySelectorAll(`[id="${CSS.escape(labelFor!)}"]`).length).toBe(1);
  // Unique Start/End names preserved; both comboboxes expose aria-required when J3Field is required.
  expect(triggers[0].attributes("aria-label")).toBe("Start time 22:00");
  expect(triggers[1].attributes("aria-label")).toBe("End time 07:00");
  expect(triggers[0].attributes("aria-labelledby")).toBeUndefined();
  expect(triggers[1].attributes("aria-labelledby")).toBeUndefined();
  expect(triggers[0].attributes("aria-required")).toBe("true");
  expect(triggers[1].attributes("aria-required")).toBe("true");
  expect(wrapper.get(".j3-time-picker--range").attributes("aria-labelledby")).toBe(label.attributes("id"));
  wrapper.unmount();

  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  vi.unstubAllGlobals();
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  const forMatch = html.match(/<label[^>]*\bfor="([^"]+)"/);
  expect(forMatch).toBeTruthy();
  expect(ids.filter((id) => id === forMatch![1]).length).toBe(1);
  expect(html).toContain('aria-label="Start time 22:00"');
  expect(html).toContain('aria-label="End time 07:00"');
  expect((html.match(/aria-required="true"/g) ?? []).length).toBe(2);
});

it("reconciles highlight when options shrink while open and prevents Enter form submit when empty", async () => {
  const step = ref(7);
  const selected = ref("09:00");
  const wrapper = mount(
    () =>
      h(J3TimePicker, {
        label: "Start",
        minuteStep: step.value,
        modelValue: selected.value,
        "onUpdate:modelValue": (v: string) => {
          selected.value = v;
        },
      }),
    { attachTo: document.body },
  );
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const filter = wrapper.get("input.j3-time-filter");
  for (let i = 0; i < 51; i += 1) {
    await filter.trigger("keydown", { key: "ArrowDown" });
  }
  // Shrink from step=7 (>200 options) to step=60 (24 options) while the highlight was past the new end.
  step.value = 60;
  await nextTick();
  expect(wrapper.findAll('[role="option"]').length).toBe(24);
  await filter.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(selected.value).toBe("23:00");
  expect(wrapper.find(".j3-time-pop").exists()).toBe(false);

  // Reopen, filter to zero matches, press Enter -> preventDefault called (no form submit), stays open.
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const filter2 = wrapper.get("input.j3-time-filter");
  await filter2.setValue("no-such-time");
  await nextTick();
  expect(wrapper.findAll('[role="option"]').length).toBe(0);
  const enterEvent = new KeyboardEvent("keydown", { key: "Enter", cancelable: true, bubbles: true });
  filter2.element.dispatchEvent(enterEvent);
  await nextTick();
  expect(enterEvent.defaultPrevented).toBe(true);
  expect(wrapper.find(".j3-time-pop").exists()).toBe(true);
  wrapper.unmount();
});

it("matches complete hour-and-meridiem queries (2p -> 2:00 PM / 2:30 PM, never 12:00 PM)", async () => {
  const selected = ref("09:00");
  const wrapper = mount(
    () =>
      h(J3TimePicker, {
        label: "Meeting",
        use24h: false,
        modelValue: selected.value,
        "onUpdate:modelValue": (v: string) => {
          selected.value = v;
        },
      }),
    { attachTo: document.body },
  );
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const filter = wrapper.get("input.j3-time-filter");
  await filter.setValue("2p");
  await nextTick();
  expect(wrapper.findAll('[role="option"]').map((o) => o.get(".j3-time-opt-label").text())).toEqual([
    "2:00 PM",
    "2:30 PM",
  ]);
  await filter.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(selected.value).toBe("14:00");

  // Reopen and verify "12p" still returns noon slots.
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  await wrapper.get("input.j3-time-filter").setValue("12p");
  await nextTick();
  expect(wrapper.findAll('[role="option"]').map((o) => o.get(".j3-time-opt-label").text())).toEqual([
    "12:00 PM",
    "12:30 PM",
  ]);
  wrapper.unmount();
});

it("inserts effective fallback time into off-step 12-hour list and preserves empty-string custom duration keys", async () => {
  const wrapper = mount(J3TimePicker, {
    props: { use24h: false, minuteStep: 7 },
    attachTo: document.body,
  });
  expect(wrapper.get(".j3-time-val").text()).toBe("9:00 AM");
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const selected = wrapper.findAll('[role="option"][aria-selected="true"]');
  expect(selected.length).toBe(1);
  expect(selected[0].get(".j3-time-opt-label").text()).toBe("9:00 AM");
  wrapper.unmount();

  const duration = ref("30m");
  const custom = mount(
    () =>
      h(J3TimePicker, {
        mode: "duration",
        modelValue: duration.value,
        options: [
          { value: "", label: "No duration" },
          { value: "30m", label: "30 min" },
        ],
        "onUpdate:modelValue": (v: string) => {
          duration.value = v;
        },
      }),
    { attachTo: document.body },
  );
  await custom.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  await custom.findAll('[role="option"]')[0].trigger("click");
  await nextTick();
  expect(duration.value).toBe("");
  expect(custom.get(".j3-time-val").text()).toBe("No duration");
  await custom.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const durSelected = custom.findAll('[role="option"][aria-selected="true"]');
  expect(durSelected.length).toBe(1);
  expect(durSelected[0].get(".j3-time-opt-label").text()).toBe("No duration");
  custom.unmount();
});

it("keeps listbox Tab stops bounded via roving tabindex, marks readonly chips aria-disabled, and falls back to 30 for invalid minuteStep", async () => {
  const oneMin = mount(J3TimePicker, { props: { minuteStep: 1, modelValue: "09:00" }, attachTo: document.body });
  await oneMin.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const options = oneMin.findAll('[role="option"]');
  expect(options.length).toBe(1440);
  expect(options.filter((o) => o.attributes("tabindex") === "0").length).toBe(1);
  expect(options.filter((o) => o.attributes("tabindex") === "-1").length).toBe(1439);
  oneMin.unmount();

  const roRange = mount(J3TimePicker, { props: { mode: "range", readonly: true, days: [5] } });
  const chips = roRange.findAll("button.j3-day-chip");
  expect(chips.every((c) => c.attributes("disabled") === undefined)).toBe(true);
  expect(chips.every((c) => c.attributes("aria-disabled") === "true")).toBe(true);
  roRange.unmount();

  for (const invalidStep of [0, -5, 0.5, Number.NaN]) {
    const w = mount(J3TimePicker, { props: { minuteStep: invalidStep, modelValue: "09:00" }, attachTo: document.body });
    await w.get("button.j3-time-picker-trigger").trigger("click");
    await nextTick();
    expect(w.findAll('[role="option"]').length, `minuteStep=${String(invalidStep)}`).toBe(48);
    w.unmount();
  }
});

it("ignores IME composition keys in the filter and confirms the current value on fresh-open Enter", async () => {
  const duration = ref("2 h");
  const durWrapper = mount(
    () =>
      h(J3TimePicker, {
        mode: "duration",
        modelValue: duration.value,
        options: [
          { value: "1 h", label: "1 小时" },
          { value: "2 h", label: "2 小时" },
        ],
        "onUpdate:modelValue": (v: string) => {
          duration.value = v;
        },
      }),
    { attachTo: document.body },
  );
  await durWrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  const filter = durWrapper.get("input.j3-time-filter");
  const compEnter = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, cancelable: true, bubbles: true });
  filter.element.dispatchEvent(compEnter);
  await nextTick();
  expect(compEnter.defaultPrevented).toBe(false);
  expect(duration.value).toBe("2 h");
  expect(durWrapper.find(".j3-time-pop").exists()).toBe(true);
  const compDown = new KeyboardEvent("keydown", { key: "ArrowDown", isComposing: true, cancelable: true, bubbles: true });
  filter.element.dispatchEvent(compDown);
  await nextTick();
  expect(compDown.defaultPrevented).toBe(false);
  expect(durWrapper.findAll(".j3-time-opt--hi").length).toBe(0);
  durWrapper.unmount();

  // Fresh open on 14:15 with untouched filter: Enter keeps 14:15 (does not jump to 00:00).
  const selected = ref("14:15");
  const timeWrapper = mount(
    () =>
      h(J3TimePicker, {
        label: "Start",
        modelValue: selected.value,
        "onUpdate:modelValue": (v: string) => {
          selected.value = v;
        },
      }),
    { attachTo: document.body },
  );
  await timeWrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  await timeWrapper.get("input.j3-time-filter").trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(selected.value).toBe("14:15");
  expect(timeWrapper.find(".j3-time-pop").exists()).toBe(false);
  timeWrapper.unmount();
});

it("labels a phone keyboard's Enter key done in the filter, where Enter picks the time", async () => {
  const wrapper = mount(J3TimePicker, { props: { label: "Start", modelValue: "09:00" }, attachTo: document.body });
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  expect(wrapper.get("input.j3-time-filter").attributes("enterkeyhint")).toBe("done");
  wrapper.unmount();
});
