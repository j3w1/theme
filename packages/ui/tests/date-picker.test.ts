import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mount } from "@vue/test-utils";
import { renderToString } from "@vue/server-renderer";
import { createSSRApp, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import UI, { J3DatePicker, J3Field, J3Fieldset, J3Provider } from "../src/index";

const rect = (top: number, left: number, height = 32, width = 32) => ({
  top,
  left,
  height,
  width,
  bottom: top + height,
  right: left + width,
});

const RealDate = Date;
let openPopovers: Set<Element>;

beforeEach(() => {
  if (process.env.J3W1_TEST_NOW) {
    const offset = new RealDate(process.env.J3W1_TEST_NOW).getTime() - RealDate.now();
    class ShiftedDate extends RealDate {
      constructor(...args: unknown[]) {
        if (args.length === 0) super(RealDate.now() + offset);
        else super(...(args as [number]));
      }
      static now(): number {
        return RealDate.now() + offset;
      }
    }
    globalThis.Date = ShiftedDate as unknown as DateConstructor;
  }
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
    const r = this.classList.contains("j3-popover-panel") ? rect(0, 0, 230, 230) : rect(200, 300);
    return { ...r, x: r.left, y: r.top, toJSON() {} } as DOMRect;
  });
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(800);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(600);
});

afterEach(() => {
  vi.useRealTimers();
  globalThis.Date = RealDate;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

it("displays short date in current year vs other year when blurred, raw ISO when focused, and defaults placeholder to All", async () => {
  const currentYear = new Date().getFullYear();
  const otherYear = currentYear - 1;
  const sameYearIso = `${currentYear}-12-12`;
  const otherYearIso = `${otherYear}-12-12`;

  const chosen = mount(J3DatePicker, {
    props: { label: "Release date", modelValue: sameYearIso },
    attachTo: document.body,
  });
  await nextTick();
  expect(chosen.classes()).toContain("j3-date-picker");
  expect(chosen.attributes("data-j3-cmp")).toBe("J3DatePicker");
  const input = chosen.get("input.j3-text-field-input");
  expect((input.element as HTMLInputElement).value).toBe("Dec 12");
  expect(input.attributes("placeholder")).toBe("All");

  // Focusing shows raw ISO for editing; blurring returns to short date.
  await input.trigger("focus");
  expect((input.element as HTMLInputElement).value).toBe(sameYearIso);
  await input.trigger("blur");
  expect((input.element as HTMLInputElement).value).toBe("Dec 12");

  // Different year appends year to short display.
  await chosen.setProps({ modelValue: otherYearIso });
  expect((input.element as HTMLInputElement).value).toBe(`Dec 12 ${otherYear}`);
  chosen.unmount();

  // Explicit placeholder overrides "All", empty string falls back to "All".
  const customPlaceholder = mount(J3DatePicker, {
    props: { label: "Ship by", placeholder: "Pick a ship date", modelValue: "" },
  });
  expect(customPlaceholder.get("input.j3-text-field-input").attributes("placeholder")).toBe("Pick a ship date");
  const emptyPlaceholder = mount(J3DatePicker, {
    props: { label: "All dates", placeholder: "", modelValue: "" },
  });
  expect(emptyPlaceholder.get("input.j3-text-field-input").attributes("placeholder")).toBe("All");
});

it("parses ISO and short/full month names on blur or Enter, rejects impossible dates and out-of-range dates", async () => {
  const currentYear = new Date().getFullYear();
  const value = ref("");
  const validEvents: boolean[] = [];
  const wrapper = mount(
    () =>
      h(J3DatePicker, {
        label: "Window",
        modelValue: value.value,
        min: `${currentYear}-12-01`,
        max: `${currentYear}-12-31`,
        "onUpdate:modelValue": (v: string) => {
          value.value = v;
        },
        onValidity: (ok: boolean) => {
          validEvents.push(ok);
        },
      }),
    { attachTo: document.body },
  );
  const input = wrapper.get("input.j3-text-field-input");

  // Month short name without year -> current year ISO.
  await input.trigger("focus");
  await input.setValue("Dec 12");
  await input.trigger("keydown", { key: "Enter" });
  expect(value.value).toBe(`${currentYear}-12-12`);
  expect(validEvents.at(-1)).toBe(true);
  expect(wrapper.find(".j3-text-field-error").exists()).toBe(false);

  // Full month name with comma & year.
  await input.setValue(`December 5, ${currentYear}`);
  await input.trigger("blur");
  expect(value.value).toBe(`${currentYear}-12-05`);
  expect((input.element as HTMLInputElement).value).toBe("Dec 5");

  // Abbreviated month with period.
  await input.trigger("focus");
  await input.setValue(`Dec. 18 ${currentYear}`);
  await input.trigger("blur");
  expect(value.value).toBe(`${currentYear}-12-18`);

  // Impossible calendar date (Feb 30) -> invalid, does not update modelValue.
  await input.trigger("focus");
  await input.setValue(`${currentYear}-02-30`);
  await input.trigger("blur");
  expect(value.value).toBe(`${currentYear}-12-18`);
  expect(validEvents.at(-1)).toBe(false);
  expect((input.element as HTMLInputElement).value).toBe(`${currentYear}-02-30`);
  expect(wrapper.get(".j3-text-field-error").text()).toBe("× Enter a valid date within range.");

  // Out-of-range date -> invalid, does not update modelValue.
  await input.trigger("focus");
  await input.setValue(`${currentYear}-11-30`);
  await input.trigger("blur");
  expect(value.value).toBe(`${currentYear}-12-18`);
  expect(validEvents.at(-1)).toBe(false);

  // Empty string clears internal error and emits validity(true) + "".
  await input.trigger("focus");
  await input.setValue("");
  await input.trigger("blur");
  expect(value.value).toBe("");
  expect(validEvents.at(-1)).toBe(true);
  expect(wrapper.find(".j3-text-field-error").exists()).toBe(false);
  wrapper.unmount();
});

it("prefers external error prop over internal validation message", async () => {
  const wrapper = mount(J3DatePicker, {
    props: { label: "Due", modelValue: "", error: "Server rejected date." },
    attachTo: document.body,
  });
  const input = wrapper.get("input.j3-text-field-input");
  await input.trigger("focus");
  await input.setValue("not-a-date");
  await input.trigger("blur");
  expect(wrapper.get(".j3-text-field-error").text()).toBe("× Server rejected date.");
  await wrapper.setProps({ error: "" });
  expect(wrapper.get(".j3-text-field-error").text()).toBe("× Enter a valid date within range.");
  wrapper.unmount();
});

it("commits empty string immediately on clear × click (even when unfocused) and focuses input", async () => {
  const value = ref("2026-12-12");
  const validEvents: boolean[] = [];
  const wrapper = mount(
    () =>
      h(J3DatePicker, {
        label: "Release date",
        modelValue: value.value,
        "onUpdate:modelValue": (v: string) => {
          value.value = v;
        },
        onValidity: (ok: boolean) => {
          validEvents.push(ok);
        },
      }),
    { attachTo: document.body },
  );
  const input = wrapper.get("input.j3-text-field-input");
  const clearBtn = wrapper.get("button.j3-text-field-clear");
  expect(document.activeElement).not.toBe(input.element);
  await clearBtn.trigger("click");
  await nextTick();
  expect(value.value).toBe("");
  expect(validEvents).toEqual([true]);
  expect(document.activeElement).toBe(input.element);
  expect(wrapper.find("button.j3-text-field-clear").exists()).toBe(false);
  wrapper.unmount();
});

it("guards IME composition on input Enter and ArrowDown", async () => {
  const wrapper = mount(J3DatePicker, {
    props: { label: "Date", modelValue: "2026-12-12" },
    attachTo: document.body,
  });
  const input = wrapper.get("input.j3-text-field-input");
  await input.trigger("focus");
  await input.setValue("invalid");
  const compEnter = new KeyboardEvent("keydown", { key: "Enter", isComposing: true, cancelable: true, bubbles: true });
  input.element.dispatchEvent(compEnter);
  const procEnter = new KeyboardEvent("keydown", { key: "Process", cancelable: true, bubbles: true });
  input.element.dispatchEvent(procEnter);
  await nextTick();
  expect(wrapper.emitted("validity")).toBeUndefined();

  const compDown = new KeyboardEvent("keydown", { key: "ArrowDown", isComposing: true, cancelable: true, bubbles: true });
  input.element.dispatchEvent(compDown);
  await nextTick();
  expect(compDown.defaultPrevented).toBe(false);
  expect(wrapper.find(".j3-date-picker-cal").exists()).toBe(false);

  // Non-composing ArrowDown opens the calendar popover.
  const realDown = new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true, bubbles: true });
  input.element.dispatchEvent(realDown);
  await nextTick();
  expect(realDown.defaultPrevented).toBe(true);
  expect(wrapper.find(".j3-date-picker-cal").exists()).toBe(true);
  wrapper.unmount();
});

it("supports Monday-first calendar grid, month stepping, roving tabindex, keyboard arrows/Home/End/PageUp/PageDown, All and Today", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-20T12:00:00"));

  const value = ref("2026-12-12");
  const wrapper = mount(
    () =>
      h(J3DatePicker, {
        label: "Release",
        modelValue: value.value,
        min: "2026-12-05",
        max: "2027-01-20",
        "onUpdate:modelValue": (v: string) => {
          value.value = v;
        },
      }),
    { attachTo: document.body },
  );

  const trigger = wrapper.get("button.j3-date-picker-trigger");
  expect(trigger.attributes("aria-label")).toBe("Choose date");
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(trigger.attributes("aria-haspopup")).toBe("dialog");

  await trigger.trigger("click");
  await nextTick();
  expect(trigger.attributes("aria-expanded")).toBe("true");
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("December 2026");
  expect(wrapper.get(".j3-date-picker-month").attributes("aria-live")).toBe("polite");
  expect(wrapper.findAll(".j3-date-picker-days > small").map((s) => s.text())).toEqual([
    "Mo", "Tu", "We", "Th", "Fr", "Sa", "Su",
  ]);

  const days = wrapper.findAll("button.j3-date-picker-day");
  expect(days.length).toBe(31);
  // Dec 1, 2026 is Tuesday -> Monday-first gridColumnStart = 2.
  expect((days[0].element as HTMLElement).style.gridColumnStart).toBe("2");
  // Days 1..4 disabled (< min 2026-12-05), day 5 enabled.
  expect(days[0].attributes("disabled")).toBeDefined();
  expect(days[3].attributes("disabled")).toBeDefined();
  expect(days[4].attributes("disabled")).toBeUndefined();
  // Exactly one roving tabindex="0" day button per month (selected day 12).
  expect(days.filter((d) => d.attributes("tabindex") === "0").map((d) => d.attributes("aria-label"))).toEqual([
    "2026-12-12",
  ]);
  expect(days[11].attributes("aria-pressed")).toBe("true");

  // Keyboard navigation inside day grid: ArrowLeft, ArrowRight, ArrowDown, ArrowUp, Home, End.
  (days[11].element as HTMLButtonElement).focus();
  await days[11].trigger("keydown", { key: "ArrowLeft" });
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-11");
  await days[10].trigger("keydown", { key: "ArrowRight" });
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-12");
  await days[11].trigger("keydown", { key: "ArrowDown" });
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-19");
  await days[18].trigger("keydown", { key: "ArrowUp" });
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-12");
  await days[11].trigger("keydown", { key: "Home" });
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-05");
  await days[4].trigger("keydown", { key: "End" });
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-31");

  // PageDown steps to January 2027 and focuses an enabled roving day.
  await days[30].trigger("keydown", { key: "PageDown" });
  await nextTick();
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("January 2027");
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2027-01-01");

  // PageUp steps back to December 2026.
  const janDay1 = wrapper.get('button.j3-date-picker-day[aria-label="2027-01-01"]');
  await janDay1.trigger("keydown", { key: "PageUp" });
  await nextTick();
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("December 2026");

  // Step month buttons ‹ / › work.
  await wrapper.get('button[aria-label="Next month"]').trigger("click");
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("January 2027");
  await wrapper.get('button[aria-label="Previous month"]').trigger("click");
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("December 2026");

  // Clicking a day commits and closes.
  await wrapper.get('button.j3-date-picker-day[aria-label="2026-12-15"]').trigger("click");
  await nextTick();
  expect(value.value).toBe("2026-12-15");
  expect(wrapper.find(".j3-date-picker-cal").exists()).toBe(false);

  // Reopen and click All -> commits "" and closes.
  await trigger.trigger("click");
  await nextTick();
  const footerButtons = wrapper.findAll(".j3-date-picker-footer button");
  expect(footerButtons.map((b) => b.text())).toEqual(["All", "Today"]);
  expect(footerButtons[0].classes()).toContain("j3-button--tertiary");
  await footerButtons[0].trigger("click");
  await nextTick();
  expect(value.value).toBe("");
  expect(wrapper.find(".j3-date-picker-cal").exists()).toBe(false);

  // Reopen and click Today -> commits 2026-12-20 and closes.
  await trigger.trigger("click");
  await nextTick();
  await wrapper.findAll(".j3-date-picker-footer button")[1].trigger("click");
  await nextTick();
  expect(value.value).toBe("2026-12-20");
  wrapper.unmount();
});

it("disables Today footer button when today is outside min/max range", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-20T12:00:00"));
  const wrapper = mount(J3DatePicker, {
    props: { label: "Past", modelValue: "2026-01-10", min: "2026-01-01", max: "2026-01-31" },
    attachTo: document.body,
  });
  await wrapper.get("button.j3-date-picker-trigger").trigger("click");
  await nextTick();
  const todayBtn = wrapper.findAll(".j3-date-picker-footer button")[1];
  expect(todayBtn.attributes("disabled")).toBeDefined();
  wrapper.unmount();
});

it("isolates companion J3TimePicker from enclosing J3Field (zero duplicate IDs in DOM and SSR) and emits update:time", async () => {
  const dateVal = ref("2026-12-10");
  const timeVal = ref("08:30");
  const tree = () =>
    h(J3Provider, null, () =>
      h(J3Field, { label: "Release window", hint: "UTC schedule.", required: true }, () =>
        h(J3DatePicker, {
          label: "Release window",
          modelValue: dateVal.value,
          time: timeVal.value,
          "onUpdate:modelValue": (v: string) => {
            dateVal.value = v;
          },
          "onUpdate:time": (v: string) => {
            timeVal.value = v;
          },
        }),
      ),
    );

  const wrapper = mount(tree, { attachTo: document.body });
  // Date input inherits J3Field id/label/description/required and drops duplicate date label.
  const fieldLabel = wrapper.get("label.j3-field-label");
  const fieldFor = fieldLabel.attributes("for")!;
  expect(fieldFor).toBeTruthy();
  const dateInput = wrapper.get("input.j3-text-field-input");
  expect(dateInput.attributes("id")).toBe(fieldFor);
  expect(dateInput.attributes("required")).toBeDefined();
  expect(dateInput.attributes("aria-describedby")).toBe(`${fieldFor}-message`);
  expect(wrapper.findAll(".j3-text-field-label").length).toBe(0);

  // Companion J3TimePicker is isolated from outer J3Field: keeps own "Time" label, never steals field.id.
  const timeTrigger = wrapper.get("button.j3-time-picker-trigger");
  expect(timeTrigger.attributes("id")).toBeUndefined();
  expect(timeTrigger.attributes("aria-label")).toBe("Time 08:30");
  expect(timeTrigger.attributes("aria-required")).toBe("true");
  expect(wrapper.get(".j3-time-picker-label").text()).toBe("Time");
  expect(wrapper.element.querySelectorAll(`[id="${CSS.escape(fieldFor)}"]`).length).toBe(1);

  // Picking a new time emits update:time.
  await timeTrigger.trigger("click");
  await nextTick();
  await wrapper.findAll('[role="option"]').find((o) => o.text().includes("09:00"))!.trigger("click");
  await nextTick();
  expect(timeVal.value).toBe("09:00");
  wrapper.unmount();

  // SSR proof: zero duplicate IDs and label[for] matches exactly one element.
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  vi.unstubAllGlobals();
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  expect(new Set(ids).size).toBe(ids.length);
  const forMatch = html.match(/<label[^>]*\bfor="([^"]+)"/);
  expect(forMatch).toBeTruthy();
  expect(ids.filter((id) => id === forMatch![1]).length).toBe(1);
  expect(html).toContain('aria-label="Time 09:00"');
});

it("wires J3Fieldset disabled, blocks edits when disabled or readonly, forwards attrs without duplicate id, and exposes focus()", async () => {
  const locked = ref(true);
  const wrapper = mount(() =>
    h(J3Fieldset, { legend: "Archive", disabled: locked.value }, () =>
      h(J3DatePicker, { label: "Date", modelValue: "2026-12-12", time: "08:30" }),
    ),
  );
  expect(wrapper.get("input.j3-text-field-input").attributes("disabled")).toBeDefined();
  expect(wrapper.get("button.j3-date-picker-trigger").attributes("disabled")).toBeDefined();
  expect(wrapper.get("button.j3-time-picker-trigger").attributes("disabled")).toBeDefined();
  locked.value = false;
  await nextTick();
  expect(wrapper.get("input.j3-text-field-input").attributes("disabled")).toBeUndefined();
  expect(wrapper.get("button.j3-date-picker-trigger").attributes("disabled")).toBeUndefined();

  // Readonly keeps input focusable, disables trigger, ignores edits/ArrowDown.
  const ro = mount(J3DatePicker, {
    props: { label: "Locked", modelValue: "2026-12-12", readonly: true },
    attachTo: document.body,
  });
  const roInput = ro.get("input.j3-text-field-input");
  expect(roInput.attributes("readonly")).toBeDefined();
  expect(roInput.attributes("disabled")).toBeUndefined();
  expect(ro.get("button.j3-date-picker-trigger").attributes("disabled")).toBeDefined();
  await roInput.trigger("keydown", { key: "ArrowDown" });
  expect(ro.find(".j3-date-picker-cal").exists()).toBe(false);
  ro.unmount();

  // Attr forwarding & defineExpose({ focus }).
  const exposed = mount(J3DatePicker, {
    props: { label: "Ship", modelValue: "2026-12-12" },
    attrs: { id: "ship-date", name: "shipDate", class: "extra-cls", "data-test": "dp" },
    attachTo: document.body,
  });
  expect(exposed.classes()).toContain("extra-cls");
  expect(exposed.attributes("data-test")).toBe("dp");
  expect(exposed.attributes("id")).toBeUndefined();
  expect(exposed.get("input.j3-text-field-input").attributes("id")).toBe("ship-date");
  expect(exposed.get("input.j3-text-field-input").attributes("name")).toBeUndefined();
  expect(exposed.get('input[type="hidden"][name="shipDate"]').attributes("value")).toBe("2026-12-12");
  (exposed.vm as unknown as { focus: () => void }).focus();
  expect(document.activeElement).toBe(exposed.get("input.j3-text-field-input").element);
  exposed.unmount();
});

it("respects selectable prop and J3Provider inheritance", () => {
  expect(mount(J3DatePicker).attributes("data-j3-selectable")).toBe("true");
  const wrapper = mount(() =>
    h(J3Provider, { selectable: false }, () => [h(J3DatePicker), h(J3DatePicker, { selectable: "all" })]),
  );
  expect(wrapper.findAll(".j3-date-picker").map((el) => el.attributes("data-j3-selectable"))).toEqual(["false", "all"]);
});

it("renders deterministically on the server and hydrates without mismatch warnings", async () => {
  const tree = () =>
    h(J3Provider, null, () => [
      h(J3Field, { label: "Release date", hint: "ISO date.", required: true }, () =>
        h(J3DatePicker, { modelValue: "2026-12-12" }),
      ),
      h(J3DatePicker, {
        label: "Release window",
        modelValue: "2026-12-10",
        min: "2026-12-01",
        max: "2026-12-31",
        time: "08:30",
      }),
      h(J3DatePicker, { label: "Ship by", placeholder: "Pick a ship date", modelValue: "" }),
    ]);
  vi.stubGlobal("window", undefined);
  const html = await renderToString(createSSRApp(tree).use(UI));
  expect(await renderToString(createSSRApp(tree).use(UI))).toBe(html);
  vi.unstubAllGlobals();
  expect(html).toContain("Dec 12");
  expect(html).toContain("08:30");
  expect(html).toContain("Pick a ship date");

  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const app = createSSRApp(tree).use(UI);
  app.mount(host);
  expect(warn.mock.calls.map((args) => String(args[0])).filter((text) => /hydration|mismatch/i.test(text))).toEqual([]);
  app.unmount();
  host.remove();
});

it("renders the year during SSR and hydrates cleanly across a New Year server/client boundary (#1105)", async () => {
  vi.useFakeTimers();
  try {
    const tree = () => h(J3DatePicker, { label: "Release date", modelValue: "2026-12-12" });
    const local2026 = new Date(2026, 11, 31, 21, 40, 0);
    const local2027 = new Date(2027, 0, 1, 5, 40, 0);

    // Server renders on New Year's Eve (local year 2026 in any timezone).
    vi.setSystemTime(local2026);
    vi.stubGlobal("window", undefined);
    const html = await renderToString(createSSRApp(tree).use(UI));
    vi.unstubAllGlobals();
    expect(html).toContain('value="Dec 12 2026"');

    // Client hydrates in the next calendar year (local year 2027 in any timezone).
    vi.setSystemTime(local2027);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const hostNextYear = document.body.appendChild(document.createElement("div"));
    hostNextYear.innerHTML = html;
    const appNextYear = createSSRApp(tree).use(UI);
    appNextYear.mount(hostNextYear);
    await nextTick();
    expect(
      [...warn.mock.calls, ...error.mock.calls].map((args) => String(args[0])).filter((text) => /hydration|mismatch/i.test(text)),
    ).toEqual([]);
    expect((hostNextYear.querySelector("input.j3-text-field-input") as HTMLInputElement).value).toBe("Dec 12 2026");
    appNextYear.unmount();
    hostNextYear.remove();

    // Hydrating the same SSR HTML while still in local year 2026 also matches without warnings, then shortens after mount.
    vi.setSystemTime(local2026);
    warn.mockClear();
    error.mockClear();
    const hostSameYear = document.body.appendChild(document.createElement("div"));
    hostSameYear.innerHTML = html;
    const appSameYear = createSSRApp(tree).use(UI);
    appSameYear.mount(hostSameYear);
    await nextTick();
    expect(
      [...warn.mock.calls, ...error.mock.calls].map((args) => String(args[0])).filter((text) => /hydration|mismatch/i.test(text)),
    ).toEqual([]);
    expect((hostSameYear.querySelector("input.j3-text-field-input") as HTMLInputElement).value).toBe("Dec 12");
    appSameYear.unmount();
    hostSameYear.remove();
  } finally {
    vi.useRealTimers();
  }
});

it("uses D-061 rem text sizes in j3datepicker.css", () => {
  const css = readFileSync(
    path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/components/j3datepicker.css"),
    "utf8",
  );
  const rules = [...css.matchAll(/\n  ([^{}\n@]*\.j3-date-picker(?![\w-])[^{]*)\{([^}]*)\}/g)].map((m) => m[2]);
  expect(rules.length).toBeGreaterThan(8);
  const textDecls = rules.flatMap((body) => body.match(/(?:font|font-size|line-height):[^;]+;/g) ?? []);
  expect(textDecls.length).toBeGreaterThanOrEqual(5);
  for (const decl of textDecls) expect(decl, decl).not.toMatch(/\d(?:\.\d+)?px/);
});

it("commits immediate clear after typing in companion J3TimePicker filter input", async () => {
  const date = ref("2026-12-10");
  const time = ref("08:30");
  const wrapper = mount(
    () =>
      h(J3DatePicker, {
        label: "Release window",
        modelValue: date.value,
        time: time.value,
        "onUpdate:modelValue": (v: string) => {
          date.value = v;
        },
        "onUpdate:time": (v: string) => {
          time.value = v;
        },
      }),
    { attachTo: document.body },
  );
  // Open companion J3TimePicker and type into its filter input.
  await wrapper.get("button.j3-time-picker-trigger").trigger("click");
  await nextTick();
  await wrapper.get("input.j3-time-filter").setValue("10");
  await nextTick();
  // Clicking J3DatePicker's clear × must still commit "" immediately.
  await wrapper.get("button.j3-text-field-clear").trigger("click");
  await nextTick();
  expect(date.value).toBe("");
  wrapper.unmount();
});

it("keeps focus on boundary day when PageDown/PageUp hits a fully disabled month and opens on closest selectable month (a2.2)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-06-15T12:00:00"));

  const value = ref("");
  const wrapper = mount(
    () =>
      h(J3DatePicker, {
        label: "Release",
        modelValue: value.value,
        min: "2026-12-01",
        max: "2026-12-31",
        "onUpdate:modelValue": (v: string) => {
          value.value = v;
        },
      }),
    { attachTo: document.body },
  );

  // Opening empty picker when today (2027-06-15) is above max opens on closest selectable month (December 2026).
  await wrapper.get("button.j3-date-picker-trigger").trigger("click");
  await nextTick();
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("December 2026");

  // Focus Dec 31 and press PageDown -> Jan 2027 has zero enabled days, so focus stays on Dec 31 in December 2026.
  const day31 = wrapper.get('button.j3-date-picker-day[aria-label="2026-12-31"]');
  (day31.element as HTMLButtonElement).focus();
  await day31.trigger("keydown", { key: "PageDown" });
  await nextTick();
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("December 2026");
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-31");

  // PageUp from Dec 31 hits Nov 2026 (all disabled) -> clamps focus to Dec 1 in December 2026.
  await day31.trigger("keydown", { key: "PageUp" });
  await nextTick();
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("December 2026");
  expect(document.activeElement?.getAttribute("aria-label")).toBe("2026-12-01");
  wrapper.unmount();
});

it("links trigger aria-controls to a named nonmodal dialog while open (a2.3)", async () => {
  const wrapper = mount(J3DatePicker, {
    props: { label: "Release", modelValue: "2026-12-12" },
    attachTo: document.body,
  });
  const trigger = wrapper.get("button.j3-date-picker-trigger");
  expect(trigger.attributes("aria-haspopup")).toBe("dialog");
  expect(trigger.attributes("aria-expanded")).toBe("false");
  expect(trigger.attributes("aria-controls")).toBeUndefined();

  await trigger.trigger("click");
  await nextTick();
  const dialog = wrapper.get('[role="dialog"]');
  expect(dialog.attributes("aria-label")).toBe("Calendar");
  expect(dialog.attributes("id")).toBeTruthy();
  expect(trigger.attributes("aria-expanded")).toBe("true");
  expect(trigger.attributes("aria-controls")).toBe(dialog.attributes("id"));
  wrapper.unmount();
});

it("commits immediate clear even after a native input event leaves text unchanged (a2.4)", async () => {
  const value = ref("2026-12-12");
  const wrapper = mount(
    () =>
      h(J3DatePicker, {
        label: "Release",
        modelValue: value.value,
        "onUpdate:modelValue": (v: string) => {
          value.value = v;
        },
      }),
    { attachTo: document.body },
  );
  const input = wrapper.get("input.j3-text-field-input");
  await input.trigger("focus");
  // Dispatch native input event with unchanged text so J3TextField skips emitting update:modelValue.
  input.element.dispatchEvent(new Event("input", { bubbles: true }));
  await nextTick();
  // Clicking clear × must still commit "" immediately.
  await wrapper.get("button.j3-text-field-clear").trigger("click");
  await nextTick();
  expect(value.value).toBe("");
  wrapper.unmount();
});

it("submits committed ISO date via hidden form input for chosen, invalid draft, empty, and disabled states (a2.5)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 12, 12, 0, 0));

  const chosen = ref("2026-12-12");
  const disabledFlag = ref(false);
  const wrapper = mount(
    () =>
      h("form", [
        h(J3DatePicker, {
          label: "Release date",
          name: "release_date",
          modelValue: chosen.value,
          disabled: disabledFlag.value,
          "onUpdate:modelValue": (v: string) => {
            chosen.value = v;
          },
        }),
      ]),
    { attachTo: document.body },
  );
  const form = wrapper.get("form").element as HTMLFormElement;
  const visibleInput = wrapper.get("input.j3-text-field-input");
  await nextTick();
  expect(visibleInput.attributes("name")).toBeUndefined();
  expect((visibleInput.element as HTMLInputElement).value).toBe("Dec 12");
  expect(new FormData(form).get("release_date")).toBe("2026-12-12");

  // Typing an invalid draft keeps the committed ISO value in FormData.
  await visibleInput.trigger("focus");
  await visibleInput.setValue("2026-02-30");
  await visibleInput.trigger("blur");
  expect(new FormData(form).get("release_date")).toBe("2026-12-12");

  // Clearing sets empty string in FormData.
  chosen.value = "";
  await nextTick();
  expect(new FormData(form).get("release_date")).toBe("");

  // Disabling omits the field from FormData.
  chosen.value = "2026-12-12";
  disabledFlag.value = true;
  await nextTick();
  expect(new FormData(form).get("release_date")).toBeNull();
  wrapper.unmount();
});

it("handles padded civil years under 100 and refreshes Today across midnight (a2.9, a2.10)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-12T23:59:00"));

  const early = ref("0096-02-29");
  const earlyValidity: boolean[] = [];
  const earlyWrap = mount(
    () =>
      h(J3DatePicker, {
        label: "Historical",
        modelValue: early.value,
        "onUpdate:modelValue": (v: string) => {
          early.value = v;
        },
        onValidity: (ok: boolean) => {
          earlyValidity.push(ok);
        },
      }),
    { attachTo: document.body },
  );
  expect((earlyWrap.get("input.j3-text-field-input").element as HTMLInputElement).value).toBe("Feb 29 0096");
  // Padded 4-digit year short display round-trips cleanly from a different committed date (a3.5, a4.5).
  early.value = "2026-12-12";
  await nextTick();
  const earlyInput = earlyWrap.get("input.j3-text-field-input");
  await earlyInput.trigger("focus");
  await earlyInput.setValue("Feb 29 0096");
  await earlyInput.trigger("blur");
  expect(early.value).toBe("0096-02-29");
  expect(earlyValidity.at(-1)).toBe(true);
  await earlyWrap.get("button.j3-date-picker-trigger").trigger("click");
  await nextTick();
  expect(earlyWrap.get('button.j3-date-picker-day[aria-label="0096-02-29"]').attributes("aria-pressed")).toBe("true");
  earlyWrap.unmount();

  // Open calendar crossing midnight from disabled-Today into the first permitted day enables Today live (a3.6).
  const rolling = ref("2026-12-15");
  const liveWrap = mount(
    () =>
      h(J3DatePicker, {
        label: "Rolling",
        modelValue: rolling.value,
        min: "2026-12-13",
        "onUpdate:modelValue": (v: string) => {
          rolling.value = v;
        },
      }),
    { attachTo: document.body },
  );
  await liveWrap.get("button.j3-date-picker-trigger").trigger("click");
  await nextTick();
  const todayBtn = liveWrap.findAll(".j3-date-picker-footer button").find((b) => b.text() === "Today")!;
  expect(todayBtn.attributes("disabled")).toBeDefined();
  // Advance timer across midnight while calendar stays open -> Today enables live and picks 2026-12-13.
  vi.advanceTimersByTime(2 * 60 * 1000);
  await nextTick();
  expect(todayBtn.attributes("disabled")).toBeUndefined();
  await todayBtn.trigger("click");
  await nextTick();
  expect(rolling.value).toBe("2026-12-13");
  liveWrap.unmount();
});

it("keeps typed empty editor as uncommitted draft until Enter/blur and commits immediately only on clear × (a3.1)", async () => {
  const value = ref("2026-12-12");
  const wrapper = mount(
    () =>
      h("form", [
        h(J3DatePicker, {
          label: "Release",
          name: "release",
          modelValue: value.value,
          "onUpdate:modelValue": (v: string) => {
            value.value = v;
          },
        }),
      ]),
    { attachTo: document.body },
  );
  const form = wrapper.get("form").element as HTMLFormElement;
  const input = wrapper.get("input.j3-text-field-input");
  await input.trigger("focus");
  await input.setValue("");
  await nextTick();
  // Emptying via keyboard input must NOT overwrite modelValue or hidden ISO until Enter or blur.
  expect(value.value).toBe("2026-12-12");
  expect(new FormData(form).get("release")).toBe("2026-12-12");

  // Pressing Enter commits "".
  await input.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(value.value).toBe("");
  expect(new FormData(form).get("release")).toBe("");
  wrapper.unmount();
});

it("normalizes typed month-name draft before ArrowDown opens the calendar across months (a3.2)", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-12T12:00:00"));
  const value = ref("2026-12-12");
  const wrapper = mount(
    () =>
      h(J3DatePicker, {
        label: "Release",
        modelValue: value.value,
        "onUpdate:modelValue": (v: string) => {
          value.value = v;
        },
      }),
    { attachTo: document.body },
  );
  const input = wrapper.get("input.j3-text-field-input");
  await input.trigger("focus");
  await input.setValue("Mar 10");
  await input.trigger("keydown", { key: "ArrowDown" });
  await nextTick();
  expect(wrapper.get(".j3-date-picker-month").text()).toBe("March 2026");
  expect(wrapper.get('button.j3-date-picker-day[tabindex="0"]').attributes("aria-label")).toBe("2026-03-10");
  wrapper.unmount();
});

it("wires form association and native custom validity onto the visible editor for wrapped and external forms (a3.3)", async () => {
  const wrappedVal = ref("2026-12-12");
  const wrappedSubmits: string[] = [];
  const wrapped = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            wrappedSubmits.push(String(new FormData(e.target as HTMLFormElement).get("ship")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Ship",
            name: "ship",
            required: true,
            modelValue: wrappedVal.value,
            "onUpdate:modelValue": (v: string) => {
              wrappedVal.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const wrappedForm = wrapped.get("form").element as HTMLFormElement;
  const wrappedInput = wrapped.get("input.j3-text-field-input");
  await wrappedInput.trigger("focus");
  await wrappedInput.setValue("2026-02-30");
  await nextTick();
  expect((wrappedInput.element as HTMLInputElement).validity.valid).toBe(false);
  expect((wrappedInput.element as HTMLInputElement).validationMessage).toBe("Enter a valid date within range.");
  wrappedForm.requestSubmit();
  expect(wrappedSubmits).toEqual([]);

  // Fixing the draft clears custom validity and submits the committed ISO even before Enter/blur (a4.1, a4.2).
  await wrappedInput.setValue("2026-12-20");
  await wrappedInput.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect((wrappedInput.element as HTMLInputElement).validity.valid).toBe(true);
  wrappedForm.requestSubmit();
  expect(wrappedSubmits).toEqual(["2026-12-20"]);

  // Direct requestSubmit() while focused commits a new valid draft before consumer onSubmit reads FormData (a4.1).
  await wrappedInput.setValue("2026-12-21");
  wrappedForm.requestSubmit();
  expect(wrappedVal.value).toBe("2026-12-21");
  expect(wrappedSubmits).toEqual(["2026-12-20", "2026-12-21"]);

  // After Enter commits an error, typing a valid date while focused immediately clears native validity and submits (a4.2).
  await wrappedInput.setValue("2026-02-30");
  await wrappedInput.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect((wrappedInput.element as HTMLInputElement).validity.valid).toBe(false);
  await wrappedInput.setValue("2026-12-25");
  expect((wrappedInput.element as HTMLInputElement).validity.valid).toBe(true);
  wrappedForm.requestSubmit();
  expect(wrappedVal.value).toBe("2026-12-25");
  expect(wrappedSubmits).toEqual(["2026-12-20", "2026-12-21", "2026-12-25"]);

  // Whitespace in a required editor is rejected by native validity both before Enter and on same-stack Enter + requestSubmit (a4.2).
  await wrappedInput.setValue("   ");
  expect((wrappedInput.element as HTMLInputElement).validity.valid).toBe(false);
  wrappedForm.requestSubmit();
  expect(wrappedSubmits).toHaveLength(3);
  wrappedInput.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  expect((wrappedInput.element as HTMLInputElement).validity.valid).toBe(false);
  wrappedForm.requestSubmit();
  expect(wrappedSubmits).toHaveLength(3);
  await nextTick();
  expect((wrappedInput.element as HTMLInputElement).validity.valid).toBe(false);
  wrappedForm.requestSubmit();
  expect(wrappedSubmits).toHaveLength(3);
  wrapped.unmount();

  // External form via form="ext-form": both hidden input and visible required editor associate with ext-form.
  const extVal = ref("");
  const extSubmits: string[] = [];
  const ext = mount(
    () =>
      h("div", [
        h("form", {
          id: "ext-form",
          onSubmit: (e: Event) => {
            e.preventDefault();
            extSubmits.push(String(new FormData(e.target as HTMLFormElement).get("due")));
          },
        }),
        h(J3DatePicker, {
          label: "Due",
          name: "due",
          form: "ext-form",
          required: true,
          modelValue: extVal.value,
          "onUpdate:modelValue": (v: string) => {
            extVal.value = v;
          },
        }),
      ]),
    { attachTo: document.body },
  );
  const extForm = ext.get("#ext-form").element as HTMLFormElement;
  const extInput = ext.get("input.j3-text-field-input");
  expect(extInput.attributes("form")).toBe("ext-form");
  expect(ext.get('input[type="hidden"][name="due"]').attributes("form")).toBe("ext-form");
  // Empty required editor blocks external form submission.
  extForm.requestSubmit();
  expect(extSubmits).toEqual([]);
  // Invalid draft also blocks external form submission.
  await extInput.trigger("focus");
  await extInput.setValue("2026-02-30");
  await nextTick();
  expect((extInput.element as HTMLInputElement).validity.valid).toBe(false);
  extForm.requestSubmit();
  expect(extSubmits).toEqual([]);
  // Valid date commits and submits through ext-form on direct requestSubmit() while focused (a4.1, a4.2).
  await extInput.setValue("2026-02-30");
  await extInput.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect((extInput.element as HTMLInputElement).validity.valid).toBe(false);
  await extInput.setValue("2026-12-25");
  expect((extInput.element as HTMLInputElement).validity.valid).toBe(true);
  extForm.requestSubmit();
  expect(extVal.value).toBe("2026-12-25");
  expect(extSubmits).toEqual(["2026-12-25"]);

  // Direct requestSubmit() over committed date while focused commits the newly typed valid draft (a4.1).
  await extInput.setValue("2026-12-26");
  extForm.requestSubmit();
  expect(extVal.value).toBe("2026-12-26");
  expect(extSubmits).toEqual(["2026-12-25", "2026-12-26"]);

  // Whitespace in required external editor blocks both immediate and same-stack Enter + requestSubmit (a4.2).
  await extInput.setValue("   ");
  expect((extInput.element as HTMLInputElement).validity.valid).toBe(false);
  extForm.requestSubmit();
  expect(extSubmits).toHaveLength(2);
  extInput.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  expect((extInput.element as HTMLInputElement).validity.valid).toBe(false);
  extForm.requestSubmit();
  expect(extSubmits).toHaveLength(2);
  await nextTick();
  expect((extInput.element as HTMLInputElement).validity.valid).toBe(false);
  extForm.requestSubmit();
  expect(extSubmits).toHaveLength(2);
  ext.unmount();
});

it("constrains month stepping, PageUp/PageDown focus retention, and typed year 0000 to 0001..9999 (a3.4, a4.5)", async () => {
  const maxWrap = mount(J3DatePicker, {
    props: { label: "Far future", modelValue: "9999-12-31" },
    attachTo: document.body,
  });
  await maxWrap.get("button.j3-date-picker-trigger").trigger("click");
  await nextTick();
  expect(maxWrap.get('button[aria-label="Next month"]').attributes("disabled")).toBeDefined();
  const dec31 = maxWrap.get('button.j3-date-picker-day[aria-label="9999-12-31"]');
  (dec31.element as HTMLButtonElement).focus();
  await dec31.trigger("keydown", { key: "PageDown" });
  await nextTick();
  expect(maxWrap.get(".j3-date-picker-month").text()).toBe("December 9999");
  expect(document.activeElement).toBe(dec31.element);
  maxWrap.unmount();

  const minWrap = mount(J3DatePicker, {
    props: { label: "Far past", name: "past", modelValue: "0001-01-01" },
    attachTo: document.body,
  });
  await minWrap.get("button.j3-date-picker-trigger").trigger("click");
  await nextTick();
  expect(minWrap.get('button[aria-label="Previous month"]').attributes("disabled")).toBeDefined();
  const jan1 = minWrap.get('button.j3-date-picker-day[aria-label="0001-01-01"]');
  (jan1.element as HTMLButtonElement).focus();
  await jan1.trigger("keydown", { key: "PageUp" });
  await nextTick();
  expect(minWrap.get(".j3-date-picker-month").text()).toBe("January 1");
  expect(document.activeElement).toBe(jan1.element);

  // Typed year 0000 is rejected as invalid and leaves model/hidden value unchanged (a4.5, a5.4).
  const minInput = minWrap.get("input.j3-text-field-input");
  await minInput.trigger("focus");
  await minInput.setValue("0000-01-01");
  await minInput.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(minWrap.get('[role="alert"]').text()).toContain("Enter a valid date within range.");
  expect((minInput.element as HTMLInputElement).validity.valid).toBe(false);
  expect(minWrap.emitted("update:modelValue")).toBeUndefined();
  expect((minWrap.get('input[type="hidden"][name="past"]').element as HTMLInputElement).value).toBe("0001-01-01");
  minWrap.unmount();
});

it("handles same-stack Enter+requestSubmit, double requestSubmit, declined controlled updates, and ShadowRoot forms (a5.1-a5.3)", async () => {
  // a5.1: Enter + same-stack requestSubmit() and two immediate requestSubmit() calls never revert to the pre-flush prop.
  const val = ref("2026-12-12");
  const submits: string[] = [];
  const wrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            submits.push(String(new FormData(e.target as HTMLFormElement).get("ship")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Ship",
            name: "ship",
            modelValue: val.value,
            "onUpdate:modelValue": (v: string) => {
              val.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const form = wrap.get("form").element as HTMLFormElement;
  const input = wrap.get("input.j3-text-field-input");
  await input.trigger("focus");
  await input.setValue("2026-12-21");
  input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  form.requestSubmit();
  expect(val.value).toBe("2026-12-21");
  expect(submits).toEqual(["2026-12-21"]);
  await nextTick();
  expect((wrap.get('input[type="hidden"][name="ship"]').element as HTMLInputElement).value).toBe("2026-12-21");

  await input.setValue("2026-12-23");
  form.requestSubmit();
  form.requestSubmit();
  expect(val.value).toBe("2026-12-23");
  expect(submits).toEqual(["2026-12-21", "2026-12-23", "2026-12-23"]);
  await nextTick();
  expect((wrap.get('input[type="hidden"][name="ship"]').element as HTMLInputElement).value).toBe("2026-12-23");
  wrap.unmount();

  // a5.2: Declined controlled update expires its self-commit echo so a later independent replacement with the same value resets draft.
  const gated = ref("2026-12-12");
  let allowUpdate = false;
  const gatedSubmits: string[] = [];
  const gatedWrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            gatedSubmits.push(String(new FormData(e.target as HTMLFormElement).get("gate")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Gate",
            name: "gate",
            modelValue: gated.value,
            "onUpdate:modelValue": (v: string) => {
              if (allowUpdate) gated.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const gatedForm = gatedWrap.get("form").element as HTMLFormElement;
  const gatedInput = gatedWrap.get("input.j3-text-field-input");
  await gatedInput.trigger("focus");
  await gatedInput.setValue("2026-12-21");
  await gatedInput.trigger("keydown", { key: "Enter" });
  await nextTick();
  expect(gated.value).toBe("2026-12-12");
  expect((gatedWrap.get('input[type="hidden"][name="gate"]').element as HTMLInputElement).value).toBe("2026-12-12");

  // User types a new draft, then an external parent replacement sets the previously declined value 2026-12-21.
  await gatedInput.setValue("2026-12-22");
  allowUpdate = true;
  gated.value = "2026-12-21";
  await nextTick();
  expect((gatedInput.element as HTMLInputElement).value).toBe("2026-12-21");
  gatedForm.requestSubmit();
  expect(gated.value).toBe("2026-12-21");
  expect(gatedSubmits).toEqual(["2026-12-21"]);
  gatedWrap.unmount();

  // a5.3: Wrapped form + focused picker mounted inside a ShadowRoot captures non-composed submit cleanly.
  const shadowHost = document.createElement("div");
  document.body.appendChild(shadowHost);
  const shadow = shadowHost.attachShadow({ mode: "open" });
  const mountPoint = document.createElement("div");
  shadow.appendChild(mountPoint);
  const shadowVal = ref("2026-12-12");
  const shadowSubmits: string[] = [];
  const shadowWrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            shadowSubmits.push(String(new FormData(e.target as HTMLFormElement).get("shadowDate")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Shadow date",
            name: "shadowDate",
            modelValue: shadowVal.value,
            "onUpdate:modelValue": (v: string) => {
              shadowVal.value = v;
            },
          }),
        ],
      ),
    { attachTo: mountPoint },
  );
  const shadowForm = shadowWrap.get("form").element as HTMLFormElement;
  const shadowInput = shadowWrap.get("input.j3-text-field-input");
  await shadowInput.trigger("focus");
  await shadowInput.setValue("2026-12-21");
  shadowForm.requestSubmit();
  expect(shadowVal.value).toBe("2026-12-21");
  expect(shadowSubmits).toEqual(["2026-12-21"]);
  shadowWrap.unmount();
  shadowHost.remove();
});

it("keeps in-flight commit authoritative across same-stack blur+submit, uses timezone-independent Gregorian dates, and clears draft on native reset (a6.1-a6.3)", async () => {
  // a6.1 sequence 1: Enter + blur + requestSubmit in one stack never reverts to stale controlled prop
  const val = ref("2026-12-12");
  const emitted: string[] = [];
  const submits: string[] = [];
  const wrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            submits.push(String(new FormData(e.target as HTMLFormElement).get("due")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Due",
            name: "due",
            modelValue: val.value,
            "onUpdate:modelValue": (v: string) => {
              emitted.push(v);
              val.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const form = wrap.get("form").element as HTMLFormElement;
  const input = wrap.get("input.j3-text-field-input");
  await input.trigger("focus");
  await input.setValue("2026-12-21");
  input.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  input.element.dispatchEvent(new FocusEvent("blur"));
  form.requestSubmit();
  expect(emitted).toEqual(["2026-12-21"]);
  expect(val.value).toBe("2026-12-21");
  expect(submits).toEqual(["2026-12-21"]);
  await nextTick();
  expect(val.value).toBe("2026-12-21");
  wrap.unmount();

  // a6.1 sequence 2: submit handler calling real DOM input.blur() before reading FormData keeps committed date (a7.5)
  const val2 = ref("2026-12-12");
  const emitted2: string[] = [];
  const submits2: string[] = [];
  let blurFired = false;
  const wrap2 = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            const f = e.target as HTMLFormElement;
            (f.querySelector("input.j3-text-field-input") as HTMLInputElement | null)?.blur();
            submits2.push(String(new FormData(f).get("due")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Due",
            name: "due",
            modelValue: val2.value,
            "onUpdate:modelValue": (v: string) => {
              emitted2.push(v);
              val2.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const form2 = wrap2.get("form").element as HTMLFormElement;
  const input2 = wrap2.get("input.j3-text-field-input");
  const input2El = input2.element as HTMLInputElement;
  input2El.addEventListener("blur", () => {
    blurFired = true;
  });
  input2El.focus();
  await input2.setValue("2026-12-21");
  form2.requestSubmit();
  expect(blurFired).toBe(true);
  expect(emitted2).toEqual(["2026-12-21"]);
  expect(val2.value).toBe("2026-12-21");
  expect(submits2).toEqual(["2026-12-21"]);
  wrap2.unmount();

  // a7.1: Same-stack commit 2026-12-21 -> commit back to pre-flush 2026-12-12 -> Enter + requestSubmit submits 2026-12-12
  const bounceVal = ref("2026-12-12");
  const bounceSubmits: string[] = [];
  const bounceWrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            bounceSubmits.push(String(new FormData(e.target as HTMLFormElement).get("due")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Due",
            name: "due",
            modelValue: bounceVal.value,
            "onUpdate:modelValue": (v: string) => {
              bounceVal.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const bounceForm = bounceWrap.get("form").element as HTMLFormElement;
  const bounceEl = bounceWrap.get("input.j3-text-field-input").element as HTMLInputElement;
  bounceEl.focus();
  bounceEl.value = "2026-12-21";
  bounceEl.dispatchEvent(new Event("input", { bubbles: true }));
  bounceEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  bounceEl.value = "2026-12-12";
  bounceEl.dispatchEvent(new Event("input", { bubbles: true }));
  bounceEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  bounceEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  bounceForm.requestSubmit();
  expect(bounceVal.value).toBe("2026-12-12");
  expect(bounceSubmits).toEqual(["2026-12-12"]);
  bounceWrap.unmount();

  // a7.4: Narrowing max below chosen date while focused and blurring without typing still reports invalid
  const maxRef = ref("2026-12-31");
  const validityLog: boolean[] = [];
  const narrowWrap = mount(
    () =>
      h(J3DatePicker, {
        label: "Bounded",
        modelValue: "2026-12-20",
        max: maxRef.value,
        onValidity: (v: boolean) => validityLog.push(v),
      }),
    { attachTo: document.body },
  );
  const narrowInput = narrowWrap.get("input.j3-text-field-input").element as HTMLInputElement;
  narrowInput.focus();
  maxRef.value = "2026-12-15";
  await nextTick();
  narrowInput.blur();
  await nextTick();
  expect(narrowWrap.get('[role="alert"]').text()).toContain("Enter a valid date within range.");
  expect(validityLog.at(-1)).toBe(false);
  narrowWrap.unmount();

  // a6.2: Timezone-independent Gregorian parsing and December 2011 calendar grid (2011-12-30 skipped in TZ=Pacific/Apia)
  const apiaVal = ref("2011-12-01");
  const apiaWrap = mount(
    () =>
      h(J3DatePicker, {
        label: "Apia date",
        modelValue: apiaVal.value,
        "onUpdate:modelValue": (v: string) => {
          apiaVal.value = v;
        },
      }),
    { attachTo: document.body },
  );
  const apiaInput = apiaWrap.get("input.j3-text-field-input");
  await apiaInput.trigger("focus");
  await apiaInput.setValue("2011-12-30");
  await nextTick();
  expect((apiaInput.element as HTMLInputElement).validity.valid).toBe(true);
  await apiaWrap.get("button.j3-date-picker-trigger").trigger("click");
  await nextTick();
  const dayButtons = apiaWrap.findAll("button.j3-date-picker-day");
  expect(dayButtons).toHaveLength(31);
  expect(dayButtons[29].attributes("aria-label")).toBe("2011-12-30");
  expect(dayButtons[30].attributes("aria-label")).toBe("2011-12-31");
  await dayButtons[29].trigger("click");
  await nextTick();
  expect(apiaVal.value).toBe("2011-12-30");
  apiaWrap.unmount();

  // a6.3 / a7.2 / a7.3: Native form reset (synchronous reset+requestSubmit on required empty draft, stopPropagation, and late document preventDefault)
  const resetVal = ref("2026-12-12");
  const preventReset = ref(true);
  const resetSubmits: string[] = [];
  const resetWrap = mount(
    () =>
      h(
        "form",
        {
          onReset: (e: Event) => {
            if (preventReset.value) e.preventDefault();
          },
          onSubmit: (e: Event) => {
            e.preventDefault();
            resetSubmits.push(String(new FormData(e.target as HTMLFormElement).get("due")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Due",
            name: "due",
            required: true,
            modelValue: resetVal.value,
            "onUpdate:modelValue": (v: string) => {
              resetVal.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const resetForm = resetWrap.get("form").element as HTMLFormElement;
  const resetInput = resetWrap.get("input.j3-text-field-input");
  (resetInput.element as HTMLInputElement).focus();
  await resetInput.setValue("2026-12-21");
  // Cancelled reset at form level preserves typed draft
  resetForm.reset();
  await nextTick();
  expect((resetInput.element as HTMLInputElement).value).toBe("2026-12-21");

  // Cancelled reset at late document listener and dynamically installed window listener also preserve typed draft (a7.3)
  preventReset.value = false;
  await nextTick();
  const lateDocPrevent = (e: Event) => e.preventDefault();
  document.addEventListener("reset", lateDocPrevent);
  resetForm.reset();
  await nextTick();
  document.removeEventListener("reset", lateDocPrevent);
  expect((resetInput.element as HTMLInputElement).value).toBe("2026-12-21");

  const installLateWinCancel = () => {
    window.addEventListener("reset", (e: Event) => e.preventDefault(), { once: true });
  };
  resetForm.addEventListener("reset", installLateWinCancel);
  resetForm.reset();
  await nextTick();
  resetForm.removeEventListener("reset", installLateWinCancel);
  expect((resetInput.element as HTMLInputElement).value).toBe("2026-12-21");

  // Accepted reset with stopImmediatePropagation() clears invalid draft + custom validity and submits bound date synchronously (a7.3)
  await resetInput.setValue("not-a-date");
  await nextTick();
  expect((resetInput.element as HTMLInputElement).checkValidity()).toBe(false);
  const formStopOnly = (e: Event) => e.stopImmediatePropagation();
  resetForm.addEventListener("reset", formStopOnly);
  resetForm.reset();
  resetForm.removeEventListener("reset", formStopOnly);
  resetForm.requestSubmit();
  expect(resetVal.value).toBe("2026-12-12");
  expect(resetSubmits).toEqual(["2026-12-12"]);
  await nextTick();

  // a7.2: Backspace required picker to empty, let Vue render, then call form.reset() + form.requestSubmit() synchronously (zero nextTick)
  await resetInput.setValue("");
  await nextTick();
  expect((resetInput.element as HTMLInputElement).value).toBe("");
  resetForm.reset();
  resetForm.requestSubmit();
  expect(resetVal.value).toBe("2026-12-12");
  expect(resetSubmits).toEqual(["2026-12-12", "2026-12-12"]);
  resetWrap.unmount();
});

it("discards draft on synchronous reset+blur and skips spurious Enter commit after accepted reset (#479)", async () => {
  const val = ref("2026-12-12");
  const emitted: string[] = [];
  const wrap = mount(
    () =>
      h("form", null, [
        h(J3DatePicker, {
          label: "Due",
          name: "due",
          modelValue: val.value,
          "onUpdate:modelValue": (v: string) => {
            emitted.push(v);
            val.value = v;
          },
        }),
      ]),
    { attachTo: document.body },
  );
  try {
    const form = wrap.get("form").element as HTMLFormElement;
    const input = wrap.get("input.j3-text-field-input");
    const el = input.element as HTMLInputElement;
    el.focus();
    await input.setValue("2026-12-21");
    form.reset();
    el.blur();
    expect(emitted).toEqual([]);
    expect(val.value).toBe("2026-12-12");
    await nextTick();
    expect(val.value).toBe("2026-12-12");
    expect(new FormData(form).get("due")).toBe("2026-12-12");

    // Accepted reset followed immediately by Enter must not emit a spurious update:modelValue
    el.focus();
    await input.setValue("2026-12-21");
    form.reset();
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(emitted).toEqual([]);
    await nextTick();
    expect(el.value).toBe("2026-12-12");
  } finally {
    wrap.unmount();
  }
});

it("preserves immediate post-reset typing for both new and identical prior draft values (#479)", async () => {
  const val = ref("2026-12-12");
  const emitted: string[] = [];
  const wrap = mount(
    () =>
      h("form", null, [
        h(J3DatePicker, {
          label: "Due",
          name: "due",
          modelValue: val.value,
          "onUpdate:modelValue": (v: string) => {
            emitted.push(v);
            val.value = v;
          },
        }),
      ]),
    { attachTo: document.body },
  );
  try {
    const form = wrap.get("form").element as HTMLFormElement;
    const input = wrap.get("input.j3-text-field-input");
    const el = input.element as HTMLInputElement;

    // 1. Different post-reset text (2026-12-22) is never reverted inside the input handler
    el.focus();
    await input.setValue("2026-12-21");
    form.reset();
    el.value = "2026-12-22";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    expect(el.value).toBe("2026-12-22");
    await nextTick();
    expect(el.value).toBe("2026-12-22");
    el.blur();
    expect(emitted).toEqual(["2026-12-22"]);
    expect(val.value).toBe("2026-12-22");
    await nextTick();

    // 2. Re-entering the exact prior draft (2026-12-25) survives J3TextField deduplication
    val.value = "2026-12-12";
    await nextTick();
    el.focus();
    await input.setValue("2026-12-25");
    form.reset();
    el.value = "2026-12-25";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    expect(el.value).toBe("2026-12-25");
    await nextTick();
    expect(el.value).toBe("2026-12-25");
    el.blur();
    expect(emitted).toEqual(["2026-12-22", "2026-12-25"]);
    expect(val.value).toBe("2026-12-25");
  } finally {
    wrap.unmount();
  }
});

it("blocks out-of-range bound value on synchronous reset+requestSubmit and preserves same-stack Enter+reset+submit (#479)", async () => {
  const oorSubmits: string[] = [];
  const oorWrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            oorSubmits.push(String(new FormData(e.target as HTMLFormElement).get("due")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Bounded",
            name: "due",
            modelValue: "2026-12-20",
            max: "2026-12-15",
          }),
        ],
      ),
    { attachTo: document.body },
  );
  try {
    const oorForm = oorWrap.get("form").element as HTMLFormElement;
    const oorInput = oorWrap.get("input.j3-text-field-input");
    const oorEl = oorInput.element as HTMLInputElement;
    oorEl.focus();
    await oorInput.setValue("2026-12-12");
    expect(oorEl.checkValidity()).toBe(true);
    oorForm.reset();
    expect(oorEl.checkValidity()).toBe(false);
    oorForm.requestSubmit();
    expect(oorSubmits).toEqual([]);
    await nextTick();
    expect(oorEl.checkValidity()).toBe(false);
    expect(oorEl.validationMessage).toBe("Enter a valid date within range.");
  } finally {
    oorWrap.unmount();
  }

  const enterResetVal = ref("2026-12-12");
  const enterResetSubmits: string[] = [];
  const enterResetWrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            enterResetSubmits.push(String(new FormData(e.target as HTMLFormElement).get("due")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Due",
            name: "due",
            modelValue: enterResetVal.value,
            "onUpdate:modelValue": (v: string) => {
              enterResetVal.value = v;
            },
          }),
        ],
      ),
    { attachTo: document.body },
  );
  try {
    const enterResetForm = enterResetWrap.get("form").element as HTMLFormElement;
    const enterResetEl = enterResetWrap.get("input.j3-text-field-input").element as HTMLInputElement;
    enterResetEl.focus();
    enterResetEl.value = "2026-12-21";
    enterResetEl.dispatchEvent(new Event("input", { bubbles: true }));
    enterResetEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    enterResetForm.reset();
    enterResetForm.requestSubmit();
    expect(enterResetVal.value).toBe("2026-12-21");
    expect(enterResetSubmits).toEqual(["2026-12-21"]);
    await nextTick();
    expect(enterResetVal.value).toBe("2026-12-21");
    expect(enterResetEl.value).toBe("2026-12-21");
  } finally {
    enterResetWrap.unmount();
  }
});

it("preserves caller pattern and INVALID_MESSAGE synchronously on form and late window reset cancellation (#479)", async () => {
  const cancelAtForm = ref(true);
  const patWrap = mount(
    () =>
      h(
        "form",
        {
          onReset: (e: Event) => {
            if (cancelAtForm.value) e.preventDefault();
          },
        },
        [
          h(J3DatePicker, {
            label: "Due",
            name: "due",
            pattern: "[0-9\\-]+",
            modelValue: "2026-12-12",
          }),
        ],
      ),
    { attachTo: document.body },
  );
  const lateWindowCancel = (e: Event) => e.preventDefault();
  try {
    const patForm = patWrap.get("form").element as HTMLFormElement;
    const patInput = patWrap.get("input.j3-text-field-input");
    const patEl = patInput.element as HTMLInputElement;
    patEl.focus();
    await patInput.setValue("not-a-date");
    expect(patEl.getAttribute("pattern")).toBe("[0-9\\-]+");
    expect(patEl.validationMessage).toBe("Enter a valid date within range.");

    // Form-level cancellation restores synchronously
    patForm.reset();
    expect(patEl.getAttribute("pattern")).toBe("[0-9\\-]+");
    expect(patEl.validity.customError).toBe(true);
    expect(patEl.validationMessage).toBe("Enter a valid date within range.");

    // Late window bubble cancellation also restores synchronously before reset() returns
    cancelAtForm.value = false;
    await nextTick();
    window.addEventListener("reset", lateWindowCancel);
    patForm.reset();
    window.removeEventListener("reset", lateWindowCancel);
    expect(patEl.getAttribute("pattern")).toBe("[0-9\\-]+");
    expect(patEl.validity.customError).toBe(true);
    expect(patEl.validationMessage).toBe("Enter a valid date within range.");

    // Window capture cancel, post-mount form stopPropagation+preventDefault, and document-installed dynamic window cancel also restore synchronously
    window.addEventListener("reset", lateWindowCancel, true);
    patForm.reset();
    window.removeEventListener("reset", lateWindowCancel, true);
    expect(patEl.getAttribute("pattern")).toBe("[0-9\\-]+");
    expect(patEl.validity.customError).toBe(true);
    expect(patEl.validationMessage).toBe("Enter a valid date within range.");

    const formStopCancel = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
    };
    patForm.addEventListener("reset", formStopCancel);
    patForm.reset();
    patForm.removeEventListener("reset", formStopCancel);
    expect(patEl.getAttribute("pattern")).toBe("[0-9\\-]+");
    expect(patEl.validity.customError).toBe(true);
    expect(patEl.validationMessage).toBe("Enter a valid date within range.");

    const docInstallWinCancel = () => {
      window.addEventListener("reset", lateWindowCancel, { once: true });
    };
    document.addEventListener("reset", docInstallWinCancel);
    patForm.reset();
    document.removeEventListener("reset", docInstallWinCancel);
    expect(patEl.getAttribute("pattern")).toBe("[0-9\\-]+");
    expect(patEl.validity.customError).toBe(true);
    expect(patEl.validationMessage).toBe("Enter a valid date within range.");

    // Accepted reset preserves caller pattern after settlement
    patForm.reset();
    await nextTick();
    expect(patEl.getAttribute("pattern")).toBe("[0-9\\-]+");
    expect(patEl.value).toBe("2026-12-12");
    expect(patEl.checkValidity()).toBe(true);
  } finally {
    window.removeEventListener("reset", lateWindowCancel);
    patWrap.unmount();
  }
});

it("clears reactive alert on first nextTick after same-stack invalid Enter plus cancelled-then-accepted resets (#479)", async () => {
  const wrap = mount(
    () =>
      h("form", null, [
        h(J3DatePicker, {
          label: "Due",
          name: "due",
          modelValue: "2026-12-12",
        }),
      ]),
    { attachTo: document.body },
  );
  try {
    const form = wrap.get("form").element as HTMLFormElement;
    const el = wrap.get("input.j3-text-field-input").element as HTMLInputElement;
    el.focus();
    let resetCalls = 0;
    const cancelFirst = (e: Event) => {
      resetCalls += 1;
      if (resetCalls === 1) e.preventDefault();
    };
    form.addEventListener("reset", cancelFirst);
    // Queue reactive error render in the same synchronous stack before cancelled + accepted resets
    el.value = "not-a-date";
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    form.reset();
    form.reset();
    form.removeEventListener("reset", cancelFirst);
    await nextTick();
    expect(el.value).toBe("2026-12-12");
    expect(el.checkValidity()).toBe(true);
    expect(wrap.find('[role="alert"]').exists()).toBe(false);
  } finally {
    wrap.unmount();
  }
});

it("handles detached form reset and consistent empty form='' forwarding (#479)", async () => {
  const detachSubmits: string[] = [];
  const detachWrap = mount(
    () =>
      h(
        "form",
        {
          onSubmit: (e: Event) => {
            e.preventDefault();
            detachSubmits.push(String(new FormData(e.target as HTMLFormElement).get("due")));
          },
        },
        [
          h(J3DatePicker, {
            label: "Due",
            name: "due",
            modelValue: "2026-12-12",
          }),
        ],
      ),
    { attachTo: document.body },
  );
  try {
    const detachForm = detachWrap.get("form").element as HTMLFormElement;
    const detachInput = detachWrap.get("input.j3-text-field-input");
    const detachEl = detachInput.element as HTMLInputElement;
    detachEl.focus();
    await detachInput.setValue("not-a-date");
    detachEl.blur();
    await nextTick();
    expect(detachEl.checkValidity()).toBe(false);
    const parent = detachForm.parentNode!;
    detachForm.remove();
    detachForm.reset();
    await nextTick();
    parent.appendChild(detachForm);
    expect(detachEl.checkValidity()).toBe(true);
    detachForm.requestSubmit();
    expect(detachSubmits).toEqual(["2026-12-12"]);
  } finally {
    detachWrap.unmount();
  }

  const emptyFormEmitted: string[] = [];
  const emptyFormWrap = mount(
    () =>
      h("form", null, [
        h(J3DatePicker, {
          label: "Detached",
          name: "due",
          form: "",
          modelValue: "2026-12-12",
          "onUpdate:modelValue": (v: string) => emptyFormEmitted.push(v),
        }),
      ]),
    { attachTo: document.body },
  );
  try {
    const ancestorForm = emptyFormWrap.get("form").element as HTMLFormElement;
    const hiddenEl = emptyFormWrap.get('input[type="hidden"]').element as HTMLInputElement;
    const visibleInput = emptyFormWrap.get("input.j3-text-field-input");
    const visibleEl = visibleInput.element as HTMLInputElement;
    expect(visibleEl.getAttribute("form")).toBe("");
    expect(hiddenEl.getAttribute("form")).toBe("");
    visibleEl.focus();
    await visibleInput.setValue("2026-12-21");
    ancestorForm.reset();
    visibleEl.blur();
    expect(emptyFormEmitted).toEqual(["2026-12-21"]);
  } finally {
    emptyFormWrap.unmount();
  }
});

it("labels a phone keyboard's Enter key done, where Enter commits the date, unless the app names another", () => {
  const input = (attrs: Record<string, string> = {}) => mount(J3DatePicker, { props: { label: "Ship date" }, attrs }).get("input.j3-text-field-input");
  expect(input().attributes("enterkeyhint")).toBe("done");
  expect(input({ enterkeyhint: "next" }).attributes("enterkeyhint")).toBe("next");
});
