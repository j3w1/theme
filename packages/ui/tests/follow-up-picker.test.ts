import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import UI, {
  J3Field,
  J3Fieldset,
  J3FollowUpPicker,
  J3Provider,
  type J3FollowUpChoice,
  type J3FollowUpValue,
} from "../src/index";
import {
  formatFollowUpSummary,
  isFollowUpOverdue,
  resolveLocalClock,
  resolveQuickChoices,
  serializeFollowUpValue,
} from "../src/primitives/follow-up";

describe("J3FollowUpPicker primitives", () => {
  it("resolves default quick choices on a weekday morning", () => {
    const clock = { date: "2026-01-01", time: "10:30" }; // Thu 1 Jan 2026
    const choices = resolveQuickChoices({
      clock,
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: { laterToday: "17:00", tomorrow: "09:00", weekend: "10:00", nextWeek: "09:00" },
      dateOnly: false,
      use24h: true,
      pastChoices: "hide",
    });
    expect(choices.map((c) => [c.label, c.value, c.detail, c.disabled])).toEqual([
      ["Later today", { date: "2026-01-01", time: "17:00" }, "Thu 1 Jan, 17:00", false],
      ["Tomorrow", { date: "2026-01-02", time: "09:00" }, "Fri 2 Jan, 09:00", false],
      ["This weekend", { date: "2026-01-03", time: "10:00" }, "Sat 3 Jan, 10:00", false],
      ["Next week", { date: "2026-01-05", time: "09:00" }, "Mon 5 Jan, 09:00", false],
    ]);
  });

  it("hides or disables past choices in late evening", () => {
    const lateClock = { date: "2026-01-01", time: "21:30" };
    const hidden = resolveQuickChoices({
      clock: lateClock,
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: { laterToday: "17:00", tomorrow: "09:00", weekend: "10:00", nextWeek: "09:00" },
      dateOnly: false,
      use24h: true,
      pastChoices: "hide",
    });
    expect(hidden.map((c) => c.id)).toEqual(["tomorrow", "this-weekend", "next-week"]);

    const disabled = resolveQuickChoices({
      clock: lateClock,
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: { laterToday: "17:00", tomorrow: "09:00", weekend: "10:00", nextWeek: "09:00" },
      dateOnly: false,
      use24h: true,
      pastChoices: "disable",
    });
    expect(disabled[0].id).toBe("later-today");
    expect(disabled[0].disabled).toBe(true);
    expect(disabled[0].past).toBe(true);
  });

  it("handles Friday, Saturday and Sunday weekend and next-week rollovers", () => {
    const times = { laterToday: "17:00", tomorrow: "09:00", weekend: "10:00", nextWeek: "09:00" };
    // Friday 2 Jan 2026
    const fri = resolveQuickChoices({
      clock: { date: "2026-01-02", time: "10:00" },
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: times,
      dateOnly: false,
      use24h: true,
      pastChoices: "hide",
    });
    expect(fri.find((c) => c.id === "this-weekend")?.value.date).toBe("2026-01-03"); // Sat
    expect(fri.find((c) => c.id === "next-week")?.value.date).toBe("2026-01-05"); // Mon

    // Saturday 3 Jan 2026
    const sat = resolveQuickChoices({
      clock: { date: "2026-01-03", time: "10:00" },
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: times,
      dateOnly: false,
      use24h: true,
      pastChoices: "hide",
    });
    expect(sat.find((c) => c.id === "this-weekend")?.value.date).toBe("2026-01-04"); // Sun
    expect(sat.find((c) => c.id === "next-week")?.value.date).toBe("2026-01-05"); // Mon

    // Sunday 4 Jan 2026
    const sun = resolveQuickChoices({
      clock: { date: "2026-01-04", time: "10:00" },
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: times,
      dateOnly: false,
      use24h: true,
      pastChoices: "hide",
    });
    expect(sun.find((c) => c.id === "this-weekend")?.value.date).toBe("2026-01-10"); // Next Sat
    expect(sun.find((c) => c.id === "next-week")?.value.date).toBe("2026-01-05"); // Mon
  });

  it("handles month, leap-year and year boundaries with year display when crossing years", () => {
    const times = { laterToday: "17:00", tomorrow: "09:00", weekend: "10:00", nextWeek: "09:00" };
    // New Year's Eve: Thu 31 Dec 2026
    const nye = resolveQuickChoices({
      clock: { date: "2026-12-31", time: "11:00" },
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: times,
      dateOnly: false,
      use24h: true,
      pastChoices: "hide",
    });
    expect(nye.find((c) => c.id === "tomorrow")?.value).toEqual({ date: "2027-01-01", time: "09:00" });
    expect(nye.find((c) => c.id === "tomorrow")?.detail).toBe("Fri 1 Jan 2027, 09:00");
    expect(nye.find((c) => c.id === "next-week")?.value).toEqual({ date: "2027-01-04", time: "09:00" });

    // Leap year boundary: Mon 28 Feb 2028
    const leap = resolveQuickChoices({
      clock: { date: "2028-02-28", time: "09:00" },
      workingDays: [1, 2, 3, 4, 5],
      defaultTimes: times,
      dateOnly: true,
      use24h: true,
      pastChoices: "hide",
    });
    expect(leap.find((c) => c.id === "tomorrow")?.value).toEqual({ date: "2028-02-29" });
  });

  it("converts UTC instants to Asia/Shanghai time zone cleanly across midnight", () => {
    // 2025-12-31T20:30:00Z is 2026-01-01 04:30 in Asia/Shanghai (UTC+8)
    const clock = resolveLocalClock("2025-12-31T20:30:00Z", "Asia/Shanghai", false);
    expect(clock).toEqual({ date: "2026-01-01", time: "04:30" });
  });

  it("respects custom working days, min/max and disabledDays", () => {
    const times = { laterToday: "17:00", tomorrow: "09:00", weekend: "10:00", nextWeek: "09:00" };
    // Working days Sun-Thu [0, 1, 2, 3, 4] -> Fri/Sat are weekend
    const choices = resolveQuickChoices({
      clock: { date: "2026-01-01", time: "08:00" }, // Thu
      workingDays: [0, 1, 2, 3, 4],
      defaultTimes: times,
      dateOnly: false,
      use24h: true,
      pastChoices: "hide",
      min: "2026-01-02T09:00",
      max: "2026-01-04",
      disabledDays: ["2026-01-02"],
    });
    // Later today (Jan 1) is below min -> disabled
    expect(choices.find((c) => c.id === "later-today")?.disabled).toBe(true);
    // Tomorrow (Jan 2) is in disabledDays -> disabled
    expect(choices.find((c) => c.id === "tomorrow")?.disabled).toBe(true);
    // This weekend (Fri Jan 2) is in disabledDays -> disabled
    expect(choices.find((c) => c.id === "this-weekend")?.value.date).toBe("2026-01-02");
    expect(choices.find((c) => c.id === "this-weekend")?.disabled).toBe(true);
    // Next week (Mon Jan 5) is above max -> disabled
    expect(choices.find((c) => c.id === "next-week")?.disabled).toBe(true);
  });

  it("formats chosen summary plainly and detects overdue values", () => {
    const clock = { date: "2026-01-01", time: "10:30" };
    expect(formatFollowUpSummary({ date: "2026-01-02", time: "09:00" }, clock, false, true)).toBe(
      "Tomorrow 09:00, Fri 2 Jan",
    );
    expect(formatFollowUpSummary({ date: "2026-01-01", time: "17:00" }, clock, false, true)).toBe(
      "Today 17:00, Thu 1 Jan",
    );
    expect(formatFollowUpSummary({ date: "2026-01-05", time: "09:00" }, clock, false, false)).toBe(
      "Mon 5 Jan, 9:00 AM",
    );
    expect(formatFollowUpSummary({ date: "2026-01-02" }, clock, true, true)).toBe("Tomorrow, Fri 2 Jan");
    // Deterministic SSR format when clock is null
    expect(formatFollowUpSummary({ date: "2026-01-02", time: "09:00" }, null, false, true)).toBe(
      "Fri 2 Jan 2026, 09:00",
    );

    expect(isFollowUpOverdue({ date: "2026-01-01", time: "09:00" }, clock, false)).toBe(true);
    expect(isFollowUpOverdue({ date: "2026-01-01", time: "10:30" }, clock, false)).toBe(false);
    expect(isFollowUpOverdue({ date: "2025-12-31" }, clock, true)).toBe(true);
    expect(isFollowUpOverdue({ date: "2026-01-01" }, clock, true)).toBe(false);
    expect(serializeFollowUpValue({ date: "2026-01-02", time: "09:00" }, false)).toBe("2026-01-02T09:00");
    expect(serializeFollowUpValue({ date: "2026-01-02", time: "09:00" }, true)).toBe("2026-01-02");
  });
});

describe("J3FollowUpPicker component", () => {
  it("renders plain chosen text, overdue badge, and clears via inline clear button", async () => {
    const wrapper = mount(J3FollowUpPicker, {
      props: {
        label: "Follow-up",
        now: "2026-01-01T10:30",
        modelValue: { date: "2026-01-02", time: "09:00" },
      },
      global: { plugins: [UI] },
    });

    expect(wrapper.find(".j3-follow-up-picker-value").text()).toBe("Tomorrow 09:00, Fri 2 Jan");
    expect(wrapper.attributes("data-overdue")).toBeUndefined();
    expect(wrapper.find(".j3-follow-up-picker-overdue").exists()).toBe(false);

    await wrapper.setProps({ modelValue: { date: "2025-12-31", time: "16:00" } });
    expect(wrapper.attributes("data-overdue")).toBe("true");
    expect(wrapper.find(".j3-follow-up-picker-overdue").text()).toContain("Overdue");

    await wrapper.find(".j3-follow-up-picker-clear").trigger("click");
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([null]);
    expect(wrapper.emitted("change")?.[0]).toEqual([null]);
    wrapper.unmount();
  });

  it("submits named hidden inputs in a form and omits them when disabled", async () => {
    const wrapper = mount(J3FollowUpPicker, {
      attrs: { name: "followUp" },
      props: {
        dateName: "followUpDate",
        timeName: "followUpTime",
        now: "2026-01-01T10:30",
        modelValue: { date: "2026-01-02", time: "09:00" },
      },
      global: { plugins: [UI] },
    });

    const inputs = wrapper.findAll<HTMLInputElement>('input[type="hidden"]');
    expect(inputs.map((i) => [i.attributes("name"), i.element.value])).toEqual([
      ["followUp", "2026-01-02T09:00"],
      ["followUpDate", "2026-01-02"],
      ["followUpTime", "09:00"],
    ]);

    await wrapper.setProps({ disabled: true });
    for (const input of wrapper.findAll('input[type="hidden"]')) {
      expect(input.attributes("disabled")).toBeDefined();
    }
    wrapper.unmount();
  });

  it("supports custom quick choices and date-only mode", async () => {
    const custom: J3FollowUpChoice[] = [
      { id: "noon", label: "Noon check", date: "2026-01-01", time: "12:00" },
      { id: "next-month", label: "First of Feb", date: "2026-02-01", time: "09:30" },
    ];
    const picked: (J3FollowUpValue | null)[] = [];
    const wrapper = mount(J3FollowUpPicker, {
      props: {
        label: "Follow-up",
        now: "2026-01-01T10:30",
        choices: custom,
        open: true,
        "onUpdate:modelValue": (v: J3FollowUpValue | null) => picked.push(v),
      },
      global: { plugins: [UI] },
    });

    const opts = wrapper.findAll("button.j3-follow-up-picker-choice");
    expect(opts).toHaveLength(2);
    expect(opts[0].text()).toContain("Noon check");
    expect(opts[0].text()).toContain("Thu 1 Jan, 12:00");
    await opts[0].trigger("click");
    expect(picked[0]).toEqual({ date: "2026-01-01", time: "12:00" });
    wrapper.unmount();
  });

  it("integrates with J3Field and J3Fieldset without duplicating label or ids", () => {
    const wrapper = mount(
      {
        components: { J3Provider, J3Fieldset, J3Field, J3FollowUpPicker },
        template: `
          <J3Provider>
            <J3Fieldset legend="Reminder" disabled>
              <J3Field label="Follow-up" required>
                <J3FollowUpPicker now="2026-01-01T10:30" :model-value="{ date: '2026-01-02', time: '09:00' }" />
              </J3Field>
            </J3Fieldset>
          </J3Provider>
        `,
      },
      { global: { plugins: [UI] } },
    );

    expect(wrapper.find(".j3-follow-up-picker-label").exists()).toBe(false);
    const trigger = wrapper.find("button.j3-follow-up-picker-trigger");
    expect(trigger.attributes("disabled")).toBeDefined();
    expect(trigger.attributes("aria-required")).toBe("true");
    wrapper.unmount();
  });

  it("renders deterministically on the server regardless of host clock or zone", async () => {
    const render = () =>
      renderToString(
        createSSRApp(() =>
          h(J3Provider, null, () =>
            h(J3FollowUpPicker, {
              label: "Follow-up",
              modelValue: { date: "2026-01-02", time: "09:00" },
            }),
          ),
        ).use(UI),
      );

    const htmlA = await render();
    const htmlB = await render();
    expect(htmlA).toBe(htmlB);
    // Without an explicit now, SSR always includes the 4-digit year and never emits overdue
    expect(htmlA).toContain("Fri 2 Jan 2026, 09:00");
    expect(htmlA).not.toContain("data-overdue");
  });

  it("uses D-061 rem text sizes, no literal colours, and transition-property: none on choice/day buttons", () => {
    const css = readFileSync(
      path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), "src/styles/components/j3followuppicker.css"),
      "utf8",
    );
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\brgba?\s*\(/i);
    expect(css).toContain("var(--v5-type-font-ui)");
    expect(css).toContain("var(--v5-type-font-caption)");
    expect(css).toContain("transition-property: none");
  });

  it("handles runtime null now, invalid timeZone fallback, single aria-selected on Sunday, and no redundant update:open on Clear", async () => {
    expect(resolveLocalClock(null, undefined, true)).not.toBeNull();
    expect(resolveLocalClock(new Date("2026-01-01T10:30:00Z"), "Invalid/Zone", true)).not.toBeNull();

    // Sunday 4 Jan 2026: Tomorrow and Next week both resolve to Mon 5 Jan 09:00; only one option may be aria-selected="true"
    const sunday = mount(J3FollowUpPicker, {
      props: {
        label: "Follow-up",
        now: "2026-01-04T10:00",
        modelValue: { date: "2026-01-05", time: "09:00" },
        open: true,
      },
      global: { plugins: [UI] },
    });
    const selected = sunday.findAll('button.j3-follow-up-picker-choice[aria-selected="true"]');
    expect(selected).toHaveLength(1);
    const tabbable = sunday.findAll('button.j3-follow-up-picker-choice[tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    sunday.unmount();

    // Inline Clear while closed does not emit redundant update:open(false)
    const closed = mount(J3FollowUpPicker, {
      props: {
        label: "Follow-up",
        now: "2026-01-01T10:30",
        modelValue: { date: "2026-01-02", time: "09:00" },
      },
      global: { plugins: [UI] },
    });
    await closed.find(".j3-follow-up-picker-clear").trigger("click");
    expect(closed.emitted("update:open")).toBeUndefined();
    closed.unmount();
  });

  it("refreshes live clock when now is omitted across time advances", async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2026, 0, 1, 10, 0, 0));
      const wrapper = mount(J3FollowUpPicker, {
        props: {
          label: "Follow-up",
          modelValue: { date: "2026-01-01", time: "10:15" },
        },
        global: { plugins: [UI] },
      });
      await wrapper.vm.$nextTick();
      expect(wrapper.attributes("data-overdue")).toBeUndefined();

      // Advance clock past 10:15 by 20 minutes and tick interval
      vi.setSystemTime(new Date(2026, 0, 1, 10, 20, 0));
      vi.advanceTimersByTime(30_000);
      await wrapper.vm.$nextTick();
      expect(wrapper.attributes("data-overdue")).toBe("true");
      wrapper.unmount();
    } finally {
      vi.useRealTimers();
    }
  });
});
