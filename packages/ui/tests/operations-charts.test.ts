import { readFileSync } from "node:fs";
import { join } from "node:path";
import { mount } from "@vue/test-utils";
import postcss from "postcss";
import { describe, expect, it, vi } from "vitest";
import { createSSRApp, h, nextTick } from "vue";
import { renderToString } from "@vue/server-renderer";
import UI, {
  J3Funnel,
  J3Gantt,
  J3Heatmap,
  J3MilestoneTrack,
  J3Provider,
  J3ScrollArea,
  J3UptimeBar,
  type J3FunnelItem,
  type J3GanttItem,
  type J3HeatmapItem,
  type J3MilestoneTrackItem,
  type J3UptimeBarItem,
} from "../src/index";

const CARGO: J3FunnelItem[] = [
  { label: "Quoted", value: 240 },
  { label: "Confirmed", value: 186 },
  { label: "Packed", value: 143 },
  { label: "In transit", value: 102 },
  { label: "Delivered", value: 84 },
];

const SCHEDULE: J3GanttItem[] = [
  { label: "Production", start: 0, end: 8, range: "Apr 1–8", progress: 1 },
  { label: "Inspection", start: 7, end: 11, range: "Apr 8–11", progress: 1 },
  { label: "Load container", start: 10, end: 15, range: "Apr 11–15", progress: 0.6 },
  { label: "Port transfer", start: 15, end: 20, range: "Apr 16–20", progress: 0 },
  { label: "Ocean transit", start: 19, end: 30, range: "Apr 20–30", progress: 0 },
];

const STOPS: J3MilestoneTrackItem[] = [
  { label: "Supplier pickup", planned: "Apr 2", actual: "Apr 2", state: "ok" },
  { label: "Port arrival", planned: "Apr 4", actual: "Apr 5", delay: 1, state: "warning" },
  { label: "Vessel departure", planned: "Apr 7", actual: "Apr 7", state: "ok" },
  { label: "Destination port", planned: "Apr 26", eta: "Apr 27", delay: 2, state: "warning" },
  { label: "Delivery", planned: "Apr 30", eta: "Apr 30", state: "idle" },
];

const HEALTH: J3UptimeBarItem[] = [
  { label: "Check 1", state: "up", value: 82 },
  { label: "Check 2", state: "degraded", value: 340 },
  { label: "Check 3", state: "down", value: 0 },
  { label: "Check 4", state: "unknown", value: null },
];

const HEATMAP_ACTIVITY: J3HeatmapItem[] = [
  { label: "Mon 00:00", value: 4 },
  { label: "Tue 00:00", value: 12 },
  { label: "Mon 06:00", value: 20 },
  { label: "Tue 06:00", value: 0 },
];

describe("C3-11 operations charts: shared plot shell, states, and accessibility", () => {
  const cases = [
    { name: "J3Heatmap", component: J3Heatmap, props: { label: "Deploys by hour", items: HEATMAP_ACTIVITY, columns: 2, rowNames: ["Mon", "Tue"] } },
    { name: "J3Funnel", component: J3Funnel, props: { label: "Order pipeline", items: CARGO } },
    { name: "J3Gantt", component: J3Gantt, props: { label: "April schedule", items: SCHEDULE, today: 13, max: 30 } },
    { name: "J3MilestoneTrack", component: J3MilestoneTrack, props: { label: "Container route", items: STOPS } },
    { name: "J3UptimeBar", component: J3UptimeBar, props: { label: "Dispatch API", items: HEALTH } },
  ] as const;

  for (const { name, component, props } of cases) {
    it(`${name} delegates loading, empty, and error states cleanly and forwards retry`, async () => {
      const loading = mount(component, { props: { loading: true, label: "Metrics" } });
      expect(loading.attributes("data-j3-cmp")).toBe("J3Skeleton");
      expect(loading.attributes("data-j3-state")).toBe("loading");
      expect(loading.findAll(".j3-skeleton-line")).toHaveLength(4);

      const empty = mount(component, { props: { items: [] } });
      expect(empty.attributes("data-j3-cmp")).toBe("J3EmptyState");
      expect(empty.attributes("data-j3-state")).toBe("empty");
      expect(empty.text()).toContain("No observations");
      expect(empty.text()).not.toContain("Choose another period.");

      const error = mount(component, { props: { error: "Could not load the report." } });
      expect(error.attributes("data-j3-cmp")).toBe("J3ErrorState");
      expect(error.attributes("data-j3-state")).toBe("error");
      expect(error.text()).toContain("Data unavailable");
      expect(error.text()).toContain("Could not load the report.");
      await error.find("button.j3-error-state-retry").trigger("click");
      expect(error.emitted("retry")).toHaveLength(1);
    });

    it(`${name} toggles View as table with J3Table and restores chart view`, async () => {
      const wrapper = mount(component, { props });
      expect(wrapper.attributes("data-j3-cmp")).toBe(name);
      expect(wrapper.attributes("data-j3-state")).toBe("populated");
      expect(wrapper.find('[role="slider"]').exists()).toBe(true);

      const toggle = wrapper.find("button.j3-plot-toggle");
      expect(toggle.text()).toBe("View as table");
      expect(toggle.attributes("aria-pressed")).toBe("false");

      await toggle.trigger("click");
      expect(toggle.text()).toBe("View as chart");
      expect(toggle.attributes("aria-pressed")).toBe("true");
      expect(wrapper.find('[role="slider"]').exists()).toBe(false);
      expect(wrapper.find("table").exists()).toBe(true);
      expect(wrapper.findAll("tbody tr").length).toBeGreaterThan(0);

      await toggle.trigger("click");
      expect(toggle.text()).toBe("View as table");
      expect(wrapper.find('[role="slider"]').exists()).toBe(true);
    });

    it(`${name} supports keyboard slider navigation, Enter/Space selection, and Escape`, async () => {
      const wrapper = mount(component, { props });
      const slider = wrapper.find('[role="slider"]');
      expect(slider.attributes("tabindex")).toBe("0");
      expect(slider.attributes("aria-valuemin")).toBe("1");

      await slider.trigger("focus");
      expect(slider.attributes("aria-valuenow")).toBe("1");
      expect(wrapper.find('output[role="tooltip"]').exists()).toBe(true);

      await slider.trigger("keydown", { key: "ArrowRight" });
      expect(slider.attributes("aria-valuenow")).toBe("2");

      await slider.trigger("keydown", { key: "End" });
      const maxVal = Number(slider.attributes("aria-valuemax"));
      expect(slider.attributes("aria-valuenow")).toBe(String(maxVal));

      await slider.trigger("keydown", { key: "Home" });
      expect(slider.attributes("aria-valuenow")).toBe("1");

      await slider.trigger("keydown", { key: "Enter" });
      await slider.trigger("keydown", { key: " " });
      const emitted = wrapper.emitted("select");
      expect(emitted).toHaveLength(2);
      expect(emitted?.[0]?.[1]).toBe(0);

      await slider.trigger("keydown", { key: "Escape" });
      expect(wrapper.find('output[role="tooltip"]').exists()).toBe(false);
    });

    it(`${name} steps from the focused value until a pointer selection commits`, async () => {
      const plot = mount(component, { props });
      const slider = plot.get('[role="slider"]');
      const second = plot.get('[data-plot-index="1"]');
      await slider.trigger("focus");
      await slider.trigger("keydown", { key: "End" });
      await second.trigger("pointermove");
      expect(second.classes()).toContain("j3-plot-hot");
      await slider.trigger("keydown", { key: "ArrowLeft" });
      expect(slider.attributes("aria-valuenow")).toBe(String(props.items.length - 1));
      await second.trigger("click");
      await slider.trigger("pointerleave");
      expect(slider.attributes("aria-valuenow")).toBe("2");
      await slider.trigger("keydown", { key: " " });
      expect(plot.emitted("select")).toEqual([[props.items[1], 1], [props.items[1], 1]]);
      await slider.trigger("blur");
      expect(slider.attributes("aria-valuenow")).toBe("1");
      expect(plot.find("output").exists()).toBe(false);
    });

    it(`${name} filters protected fallthrough attributes ASCII case-insensitively`, () => {
      const populated = mount(component, {
        props,
        attrs: {
          id: "safe-id",
          "data-testid": "safe-test",
          "DATA-J3-CMP": "Hijacked",
          "Data-J3-State": "hijacked",
          "DATA-J3-SELECTABLE": "false",
          class: "custom-class",
        },
      });
      expect(populated.attributes("id")).toBe("safe-id");
      expect(populated.attributes("data-testid")).toBe("safe-test");
      expect(populated.attributes("data-j3-cmp")).toBe(name);
      expect(populated.attributes("data-j3-state")).toBe("populated");
      expect(populated.classes()).toContain("custom-class");

      const delegated = mount(component, {
        props: { error: "Failed" },
        attrs: {
          id: "err-id",
          ROLE: "presentation",
          "ARIA-LABEL": "hijacked",
          "DATA-J3-STATE": "hijacked",
        },
      });
      expect(delegated.attributes("id")).toBe("err-id");
      expect(delegated.attributes("data-j3-state")).toBe("error");
      expect(delegated.attributes("role")).not.toBe("presentation");
    });
  }
});

describe("J3Funnel", () => {
  it("scales cohort bars against the first stage and handles sparse, NaN, zero, and negative values safely", async () => {
    const sparse: J3FunnelItem[] = [];
    sparse[1] = { label: "Quoted", value: 200 };
    sparse[3] = { label: "Bad", value: Number.NaN };
    sparse[4] = { label: "Negative", value: -10 };
    sparse[6] = { label: "Delivered", value: 50 };

    const wrapper = mount(J3Funnel, { props: { label: "Cohort", items: sparse } });
    const steps = wrapper.findAll(".j3-funnel-step");
    expect(steps).toHaveLength(4);
    expect(steps[0].find(".j3-funnel-pct").text()).toBe("100.0%");
    expect(steps[1].find(".j3-funnel-count").text()).toBe("—");
    expect(steps[2].find(".j3-funnel-pct").text()).toBe("−5.0%");
    expect(steps[2].find(".j3-funnel-bar").attributes("style")).toContain("width: 0%");
    expect(steps[3].find(".j3-funnel-pct").text()).toBe("25.0%");

    // Preserve originalIndex on select when sparse holes were skipped.
    const slider = wrapper.find('[role="slider"]');
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "End" });
    await slider.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("select")?.[0]).toEqual([{ label: "Delivered", value: 50 }, 6]);

    // Zero first stage avoids divide-by-zero NaN/Infinity.
    const zeroFirst = mount(J3Funnel, {
      props: { items: [{ label: "Zero", value: 0 }, { label: "Next", value: 12 }] },
    });
    expect(zeroFirst.html()).not.toContain("NaN");
    expect(zeroFirst.html()).not.toContain("Infinity");
  });
});

describe("J3UptimeBar", () => {
  it("renders variable-height bars, dynamic filtered legend, healthy percentage, and normalizes unknown states", async () => {
    const sparse: J3UptimeBarItem[] = [];
    sparse[0] = { label: "Check 1", state: "up", value: 100 };
    sparse[2] = { label: "Check 2", state: "degraded", value: 280 };
    sparse[5] = { label: "Check 3", state: "bogus" as never, value: Number.NaN };

    const wrapper = mount(J3UptimeBar, { props: { label: "API", items: sparse } });
    const cells = wrapper.findAll(".j3-uptime-bar-cell");
    expect(cells).toHaveLength(3);
    expect(cells[0].attributes("data-state")).toBe("up");
    expect(cells[1].attributes("data-state")).toBe("degraded");
    expect(cells[2].attributes("data-state")).toBe("unknown");

    // Legend only includes present states (up, degraded, unknown; not down).
    const keyText = wrapper.find(".j3-plot-key").text();
    expect(keyText).toContain("up");
    expect(keyText).toContain("degraded");
    expect(keyText).toContain("unknown");
    expect(keyText).not.toContain("down");

    // Healthy share: 1/3 = 33.3%.
    expect(wrapper.find(".j3-uptime-bar-ends strong").text()).toBe("33.3% healthy");

    // Select preserves originalIndex 5.
    const slider = wrapper.find('[role="slider"]');
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "End" });
    await slider.trigger("keydown", { key: "Enter" });
    expect(wrapper.emitted("select")?.[0]?.[1]).toBe(5);
  });
});

describe("J3Gantt", () => {
  it("leaves keyboard scrolling and activation inside the touch viewport to the viewport", async () => {
    const media = vi.spyOn(window, "matchMedia").mockImplementation((query) =>
      ({ matches: query === "(pointer: coarse)", media: query }) as MediaQueryList);
    const gantt = mount(J3Gantt, { props: { items: SCHEDULE.slice(0, 2) } });
    try {
      await nextTick();
      const viewport = gantt.get(".j3-scroll-area-viewport").element;
      for (const key of ["ArrowRight", "End", " ", "Enter"]) {
        const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
        expect(viewport.dispatchEvent(event), key).toBe(true);
      }
      await nextTick();
      expect(gantt.get('[role="slider"]').attributes("aria-valuenow")).toBe("1");
      expect(gantt.emitted("select")).toBeUndefined();
    } finally {
      gantt.unmount();
      media.mockRestore();
    }
  });

  it("formats the today key with grouped digits and a real minus", async () => {
    const gantt = mount(J3Gantt, { props: { items: SCHEDULE, max: 1235, today: 1234 } });
    expect(gantt.get(".j3-gantt-key").text()).toContain("Today · day 1,234");
    await gantt.setProps({ today: -1234 });
    expect(gantt.get(".j3-gantt-key").text()).toContain("Today · day −1,234");
  });

  it("scales the task window and today marker before converting to percentages", () => {
    const max = Number.MAX_VALUE;
    const items = [{ label: "Production", start: max / 4, end: max / 2 }];
    const gantt = mount(J3Gantt, { props: { items, max, today: max / 2 } });
    const bar = gantt.get<HTMLElement>(".j3-gantt-window").element;
    expect(bar.style.width).toBe("25%");
    expect(bar.style.insetInlineStart).toBe("25%");
    expect(gantt.get<HTMLElement>(".j3-gantt-today").element.style.insetInlineStart).toBe("50%");
  });

  it("normalizes inverted start>end, clamps progress and today, and handles large arrays in O(n)", async () => {
    const wrapper = mount(J3Gantt, {
      props: {
        label: "Schedule",
        today: 12,
        items: [
          { label: "Inverted", start: 18, end: 10, progress: 1.8 },
          { label: "Negative", start: -5, end: 4, progress: -0.4 },
        ],
      },
    });
    const tasks = wrapper.findAll(".j3-gantt-task");
    expect(tasks).toHaveLength(2);
    expect(tasks[0].find(".j3-gantt-range").text()).toBe("10–18");
    expect(tasks[0].find(".j3-gantt-progress").attributes("style")).toContain("width: 100%");
    expect(tasks[1].find(".j3-gantt-progress").attributes("style")).toContain("width: 0%");
    expect(wrapper.findAll(".j3-gantt-today")).toHaveLength(2);
    expect(wrapper.find(".j3-plot-key").text()).toContain("Today · day 12");

    // Large dataset O(n) max loop: 150,000-length array (exceeds V8 Math.max(...arr) arg stack limit) without overflow.
    const big: J3GanttItem[] = new Array(150_000);
    big[0] = { label: "Start", start: 0, end: 10 };
    big[75_000] = { label: "Mid", start: 10, end: 250 };
    big[149_999] = { label: "End", start: 200, end: 500 };
    const large = mount(J3Gantt, { props: { items: big, today: 250 } });
    expect(large.findAll(".j3-gantt-task")).toHaveLength(3);
    expect(large.find(".j3-plot-key").text()).toContain("Today · day 250");
    expect(large.findAll(".j3-gantt-today")[0].attributes("style")).toContain("50%");
  });
});

describe("J3MilestoneTrack", () => {
  it("renders Arrived vs ETA status, planned date, and signed delay counts cleanly", () => {
    const wrapper = mount(J3MilestoneTrack, {
      props: {
        label: "Route",
        items: [
          { label: "Pickup", planned: "Apr 2", actual: "Apr 2", delay: 0, state: "ok" },
          { label: "Port", planned: "Apr 4", actual: "Apr 5", delay: 1, state: "warning" },
          { label: "Customs", planned: "Apr 10", eta: "Apr 12", delay: 2, state: "warning" },
          { label: "Early", planned: "Apr 15", eta: "Apr 14", delay: -1, state: "ok" },
          { label: "NaN delay", planned: "Apr 20", eta: "Apr 20", delay: Number.NaN, state: "idle" },
        ],
      },
    });
    const rows = wrapper.findAll(".j3-milestone-track-row");
    expect(rows).toHaveLength(5);
    expect(rows[0].text()).toContain("Arrived");
    expect(rows[0].find(".j3-milestone-track-delay").exists()).toBe(false);
    expect(rows[1].find(".j3-milestone-track-delay").text()).toBe("+1 day");
    expect(rows[2].text()).toContain("ETA");
    expect(rows[2].find(".j3-milestone-track-delay").text()).toBe("+2 days");
    expect(rows[3].find(".j3-milestone-track-delay").text()).toBe("−1 day");
    expect(rows[4].find(".j3-milestone-track-delay").exists()).toBe(false);
  });
});

describe("J3Heatmap", () => {
  it.each([
    { offset: 0, start: 0, weeks: 3 },
    { offset: 0, start: 7, weeks: 3 },
    { offset: 0, start: 14, weeks: 3 },
    { offset: 2, start: 14, weeks: 4 },
  ])("reserves all calendar weeks in SSR with seven gaps from slot $start at offset $offset", async ({ offset, start, weeks }) => {
    const items = Array.from({ length: 21 }, (_, i) => ({ label: `Apr ${i + 1}`, day: i + 1, value: i }));
    for (let i = start; i < start + 7; i++) delete items[i];
    const host = document.createElement("div");
    host.innerHTML = await renderToString(createSSRApp(() => h(J3Heatmap, { calendar: true, items, offset })));
    const calendar = host.querySelector(".j3-heatmap-calendar")!;
    const marks = calendar.querySelectorAll<HTMLElement>("[data-plot-index]");
    expect(marks).toHaveLength(14);
    expect(host.querySelector('[role="slider"]')?.getAttribute("aria-valuemax")).toBe("14");
    for (const mark of marks) {
      const day = Number(mark.querySelector("span")!.textContent) - 1 + offset;
      expect(mark.style.gridRowStart).toBe(String(2 + Math.floor(day / 7)));
      expect(mark.style.gridColumnStart).toBe(String(1 + day % 7));
    }
    const slots = calendar.querySelectorAll<HTMLElement>(':scope > [data-plot-index], :scope > [aria-hidden="true"]');
    expect(Math.max(...Array.from(slots, (slot) => Number(slot.style.gridRowStart)))).toBe(weeks + 1);
  });

  it("selects the keyboard slot during another cell's preview and follows a committed pointer release", async () => {
    const items = Array.from({ length: 168 }, (_, i) => ({ label: `Slot ${i}`, value: i }));
    delete items[1];
    const plot = mount(J3Heatmap, { props: { items } });
    const slider = plot.get('[role="slider"]');
    const cell = plot.get('[data-plot-index="1"]');
    const gap = plot.findAll(".j3-heatmap-cells")[1].get(":scope > :first-child");
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "End" });
    await cell.trigger("pointermove");
    expect(plot.get("output").text()).toContain("Slot 2");
    await slider.trigger("keydown", { key: "Enter" });
    expect(plot.emitted("select")).toEqual([[items[167], 167]]);
    expect(slider.attributes("aria-valuenow")).toBe("167");
    expect(slider.attributes("aria-valuetext")).toContain("Slot 167");
    await cell.trigger("pointerdown", { button: 0, pointerId: 1 });
    expect(slider.attributes("aria-valuenow")).toBe("167");
    await cell.trigger("pointerup", { button: 0, pointerId: 1 });
    await cell.trigger("click");
    await gap.trigger("pointermove");
    expect(slider.attributes("aria-valuetext")).toContain("Slot 2");
    await slider.trigger("keydown", { key: "Enter" });
    expect(plot.emitted("select")).toEqual([[items[167], 167], [items[2], 2], [items[2], 2]]);
  });

  it("keeps an unnamed Tuesday between Monday and Wednesday in the eight-row SSR grid", async () => {
    const items = Array.from({ length: 192 }, (_, i) => i);
    const renderRows = async () => {
      const host = document.createElement("div");
      host.innerHTML = await renderToString(createSSRApp(() => h(J3Heatmap, { items })));
      return Array.from(host.querySelectorAll(".j3-heatmap-row"));
    };
    const full = await renderRows();
    expect(full).toHaveLength(8);
    for (let i = 1; i < items.length; i += 8) delete items[i];
    const rows = await renderRows();
    const labels = (row: Element) => row.querySelector(".j3-heatmap-row-label")?.textContent;
    expect(rows.map(labels)).toEqual(full.map(labels));
    expect(rows.slice(0, 3).map(labels)).toEqual(["Mon", "Tue", "Wed"]);
    expect(rows[1].querySelector(".j3-heatmap-cells")).not.toBeNull();
    expect(rows[1].querySelectorAll("[data-plot-index]")).toHaveLength(0);
    expect(rows[2].querySelectorAll("[data-plot-index]")).toHaveLength(24);
  });

  it("retains adjacent empty rows and a final empty row just beyond seven weekdays", () => {
    const items = Array.from({ length: 169 }, (_, i) => i);
    for (let i = 0; i < items.length; i++) {
      if ([0, 1, 7].includes(i % 8)) delete items[i];
    }
    const plot = mount(J3Heatmap, { props: { items, rowNames: ["First"] } });
    expect(plot.findAll(".j3-heatmap-row-label").map((label) => label.text()))
      .toEqual(["First", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"]);
    expect(plot.findAll(".j3-heatmap-cells").map((row) => row.findAll("[data-plot-index]").length))
      .toEqual([0, 0, 21, 21, 21, 21, 21, 0]);
  });

  it("keeps the focused keyboard reading when a pointer crosses a blank slot", async () => {
    const items = Array.from({ length: 168 }, (_, i) => ({ label: `Slot ${i}`, value: i }));
    delete items[1];
    const plot = mount(J3Heatmap, { props: { items }, attachTo: document.body });
    try {
      const slider = plot.get<HTMLElement>('[role="slider"]');
      const gap = plot.findAll(".j3-heatmap-cells")[1].get(":scope > :first-child");
      slider.element.focus();
      await slider.trigger("keydown", { key: "End" });
      expect(slider.attributes("aria-valuenow")).toBe("167");
      await gap.trigger("pointermove");
      expect(document.activeElement).toBe(slider.element);
      expect(plot.find("output").exists()).toBe(false);
      expect(slider.attributes("aria-valuenow")).toBe("167");
      expect(slider.attributes("aria-valuetext")).toContain("Slot 167");
      await slider.trigger("keydown", { key: "Enter" });
      expect(plot.emitted("select")).toEqual([[items[167], 167]]);
      await plot.get('[data-plot-index="1"]').trigger("pointermove");
      expect(plot.get("output").text()).toContain("Slot 2");
      await gap.trigger("pointermove");
      await slider.trigger("keydown", { key: "ArrowLeft" });
      expect(plot.get("output").text()).toContain("Slot 166");
      slider.element.blur();
      await nextTick();
      expect(slider.attributes("aria-valuenow")).toBe("1");
    } finally {
      plot.unmount();
    }
  });

  it("keeps missing activity slots blank while keyboard steps skip holes", async () => {
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const items = Array.from({ length: 168 }, (_, i) => ({
      label: `${days[i % 7]} ${String(Math.floor(i / 7)).padStart(2, "0")}:00`, value: i,
    }));
    delete items[1];
    const plot = mount(J3Heatmap, { props: { items } });
    const rows = plot.findAll(".j3-heatmap-cells");
    const hole = rows[1].get(":scope > :first-child");
    expect(hole.attributes("aria-hidden")).toBe("true");
    await hole.trigger("pointermove");
    await hole.trigger("click");
    expect(plot.find("output").exists()).toBe(false);
    expect(plot.emitted("select")).toBeUndefined();
    await rows[1].get(":scope > :nth-child(2)").trigger("pointermove");
    expect(plot.get("output").text()).toContain("Tue 01:00");
    const slider = plot.get('[role="slider"]');
    expect(slider.attributes("aria-valuemax")).toBe("167");
    await slider.trigger("keydown", { key: "Home" });
    await slider.trigger("keydown", { key: "ArrowRight" });
    expect(plot.get("output").text()).toContain("Wed 00:00");
    await slider.trigger("keydown", { key: "Enter" });
    expect(plot.emitted("select")?.[0]).toEqual([items[2], 2]);
  });

  it("keeps calendar holes separate from the offset and counts them in fallback day numbers", async () => {
    const items: J3HeatmapItem[] = [12, 45, -20];
    delete items[1];
    const plot = mount(J3Heatmap, { props: { items, calendar: true, offset: 5 } });
    const third = plot.get<HTMLElement>('[data-plot-index="1"]');
    expect(third.get("span").text()).toBe("3");
    expect(third.element.style.gridColumnStart).toBe("1");
    expect(third.element.style.gridRowStart).toBe("3");
    await third.trigger("click");
    expect(plot.emitted("select")?.[0]).toEqual([-20, 2]);
  });

  it("supports activity grid, calendar mode with offset and signed values, masked mode, and O(n) large arrays", async () => {
    // Activity mode
    const activity = mount(J3Heatmap, {
      props: {
        label: "Activity",
        columns: 24,
        items: Array.from({ length: 168 }, (_, i) => ({ label: `Slot ${i}`, value: i })),
      },
    });
    expect(activity.findAll(".j3-heatmap-row")).toHaveLength(7);
    expect(activity.findAll(".j3-heatmap-cell")).toHaveLength(168);
    expect(activity.find(".j3-heatmap-axis").text()).toContain("00");
    expect(activity.find(".j3-heatmap-axis").text()).toContain("23");
    expect(activity.find(".j3-heatmap-ends").text()).toContain("Low");
    expect(activity.find(".j3-heatmap-ends").text()).toContain("High");

    // Calendar + offset + signed values + masked mode
    const calendar = mount(J3Heatmap, {
      props: {
        label: "Daily P&L",
        calendar: true,
        offset: 2,
        masked: true,
        items: [
          { label: "Apr 1", day: 1, value: 420 },
          { label: "Apr 2", day: 2, value: -180 },
          { label: "Apr 3", day: 3, value: 0 },
        ],
      },
    });
    expect(calendar.findAll(".j3-heatmap-weekday")).toHaveLength(7);
    expect(calendar.findAll('.j3-heatmap-calendar > span[aria-hidden="true"]')).toHaveLength(2);
    const cells = calendar.findAll(".j3-heatmap-cell");
    expect(cells).toHaveLength(3);
    expect(cells[0].text()).toBe("1");
    expect(cells[0].text()).not.toContain("420");
    expect(cells[0].attributes("data-sign")).toBe("pos");
    expect(cells[1].attributes("data-sign")).toBe("neg");
    // Verify SSR emits approved v5 token color-mix fills (jsdom strips color-mix from element.style).
    const calendarHtml = await renderToString(
      createSSRApp(() =>
        h(J3Heatmap, {
          label: "Daily P&L",
          calendar: true,
          offset: 2,
          masked: true,
          items: [
            { label: "Apr 1", day: 1, value: 420 },
            { label: "Apr 2", day: 2, value: -180 },
          ],
        }),
      ),
    );
    expect(calendarHtml).toContain("var(--color-v5-money-in)");
    expect(calendarHtml).toContain("var(--color-v5-money-out)");

    // Masked table also hides values
    await calendar.find("button.j3-plot-toggle").trigger("click");
    const tableText = calendar.find("table").text();
    expect(tableText).toContain("••••");
    expect(tableText).not.toContain("420");
    expect(tableText).not.toContain("-180");

    // O(n) safety on 150,000-length array without Math.max(...arr) call-stack overflow
    const bigNumbers = new Array<number>(150_000);
    bigNumbers[0] = 10;
    bigNumbers[149_999] = 100;
    const largeHm = mount(J3Heatmap, { props: { items: bigNumbers, columns: 2 } });
    expect(largeHm.findAll(".j3-heatmap-cell")).toHaveLength(2);
  });
});

// Happy DOM does not lay out grids or emulate forced colours. Check the rules
// matching the rendered parts here, then measure them in the browser fixture.
describe("Operations chart style contracts", () => {
  function declarations(sheet: string, part: Element, media = "", container?: string) {
    const css = readFileSync(join(import.meta.dirname, "../src/styles/components", sheet + ".css"), "utf8");
    const values: Record<string, string> = {};
    postcss.parse(css).walkRules((rule) => {
      const parent = rule.parent;
      const query = parent?.type === "atrule" && parent.name === "media" ? parent.params : "";
      const size = parent?.type === "atrule" && parent.name === "container" ? parent.params : "";
      if (container !== undefined && size !== container) return;
      if (query !== media || !part.matches(rule.selector)) return;
      rule.walkDecls((decl) => { values[decl.prop] = decl.value; });
    });
    return values;
  }

  it("keeps the activity axis and wrapping weekday column on the same 28px track at 200%", () => {
    const plot = mount(J3Heatmap, { props: { items: HEATMAP_ACTIVITY } });
    const styles = (part: string) => declarations("j3heatmap", plot.get(".j3-heatmap-" + part).element);
    expect(styles("grid")["--_j3-heatmap-label-width"]).toBe("28px");
    expect(styles("row")["grid-template-columns"]).toBe("var(--_j3-heatmap-label-width) minmax(0, 1fr)");
    expect(styles("axis")["margin-inline-start"]).toBe("calc(var(--_j3-heatmap-label-width) + var(--v5-size-space-8))");
    const label = styles("row-label");
    expect(label["overflow-wrap"]).toBe("anywhere");
    expect(label["white-space"]).not.toBe("nowrap");
    expect(label.overflow).not.toBe("hidden");
  });

  it("allows the compressed blank weekdays to wrap inside the same track", () => {
    const items = new Array<number>(10);
    items[0] = 1;
    items[9] = 2;
    const days = mount(J3Heatmap, { props: { items, columns: 1 } }).get(".j3-heatmap-empty-days");
    expect(declarations("j3heatmap", days.element)["white-space"]).toBe("pre-line");
  });

  it("reserves the stage, count and share widths above the compact funnel breakpoint", () => {
    const row = mount(J3Funnel, { props: { items: CARGO } }).get(".j3-funnel-step");
    expect(declarations("j3funnel", row.element, "", "")["grid-template-columns"])
      .toBe("minmax(9ch, 1fr) minmax(0, 2fr) 6ch 7ch");
  });

  it("keeps a ten-character task and eleven-character range on the fine-pointer schedule", () => {
    const row = mount(J3Gantt, { props: { items: SCHEDULE } }).get(".j3-gantt-task");
    expect(declarations("j3gantt", row.element, "", "")["grid-template-columns"])
      .toBe("minmax(10ch, 1fr) minmax(0, 2fr) 11ch");
  });

  it("shows the overflowing touch schedule's horizontal indicator before any interaction", async () => {
    const media = vi.spyOn(window, "matchMedia").mockImplementation((query) =>
      ({ matches: query === "(pointer: coarse)", media: query }) as MediaQueryList);
    const gantt = mount(J3Gantt, { props: { items: SCHEDULE } });
    try {
      await nextTick();
      const viewport = gantt.get(".j3-scroll-area-viewport").element;
      Object.defineProperties(viewport, { clientWidth: { value: 362 }, scrollWidth: { value: 500 } });
      gantt.getComponent(J3ScrollArea).vm.measure();
      await nextTick();
      const gutter = gantt.get(".j3-scroll-area-gutter--across");
      expect(gutter.classes()).not.toContain("j3-scroll-area-gutter--shown");
      expect(declarations("j3gantt", gutter.element, "(pointer: coarse)")).toMatchObject({
        visibility: "visible", opacity: "1", "pointer-events": "none",
      });
    } finally {
      gantt.unmount();
      media.mockRestore();
    }
  });

  it("starts milestone stop text after the full ten-character status column", () => {
    const row = mount(J3MilestoneTrack, { props: { items: STOPS } }).get(".j3-milestone-track-row");
    expect(declarations("j3milestonetrack", row.element, "", "")["grid-template-columns"])
      .toBe("10ch minmax(0, 1fr) auto");
  });

  it("distributes a single uptime strip with flex and leaves dense histories on the grid", () => {
    const history = (count: number) => mount(J3UptimeBar, {
      props: { items: Array.from({ length: count }, (_, i) => HEALTH[i % HEALTH.length]!) },
    }).get(".j3-uptime-bar-history").element;
    const strip = history(36);
    expect(declarations("j3uptimebar", strip)).toMatchObject({ display: "flex", height: "36px" });
    expect(declarations("j3uptimebar", strip.firstElementChild!).flex).toBe("1");
    const dense = declarations("j3uptimebar", history(288));
    expect(dense).toMatchObject({ display: "grid", "grid-auto-rows": "36px" });
    expect(dense["grid-template-columns"]).toContain("auto-fit");
  });

  it("reserves a full week between Apr 7 and Apr 15 without enlarging the weekday header", () => {
    const items = Array.from({ length: 21 }, (_, i) => ({ label: `Apr ${i + 1}`, day: i + 1, value: i }));
    for (let i = 7; i < 14; i++) delete items[i];
    const plot = mount(J3Heatmap, { props: { calendar: true, items } });
    const calendar = plot.get(".j3-heatmap-calendar");
    const cells = calendar.findAll<HTMLElement>("[data-plot-index]");
    expect(cells).toHaveLength(14);
    expect(cells[6].element.style.gridRowStart).toBe("2");
    expect(cells[7].element.style.gridRowStart).toBe("4");
    expect(declarations("j3heatmap", calendar.element)).toMatchObject({
      "grid-template-rows": "auto",
      "grid-auto-rows": "minmax(44px, auto)",
    });
  });

  it("allows calendar days and readings to outgrow the default 44px cell", () => {
    const plot = mount(J3Heatmap, { props: { items: [205], calendar: true } });
    const cell = declarations("j3heatmap", plot.get(".j3-heatmap-cell").element);
    expect(cell["min-height"]).toBe("44px");
    expect(cell.height).toBe("auto");
    expect(cell.overflow).not.toBe("hidden");
  });

  it("backs the signed calendar reading with a system surface over the hatch", () => {
    const plot = mount(J3Heatmap, { props: { calendar: true, items: [-120, 205] } });
    for (const part of plot.findAll(".j3-heatmap-cell small")) {
      const forced = declarations("j3heatmap", part.element, "(forced-colors: active)");
      expect(forced).toMatchObject({ color: "CanvasText", background: "Canvas" });
    }
  });

  it.each(["j3uptimebar", "j3gantt"])("%s pairs forced-colour legend keys with the plotted marks", (sheet) => {
    const uptime = sheet === "j3uptimebar";
    const plot = uptime ? mount(J3UptimeBar, { props: { items: HEALTH } }) : mount(J3Gantt, { props: { items: SCHEDULE } });
    const marks = uptime ? HEALTH.map(({ state }) => `.j3-uptime-bar-cell[data-state="${state}"]`)
      : [".j3-gantt-progress", ".j3-gantt-window"];
    const forced = (part: Element) => declarations(sheet, part, "(forced-colors: active)");
    const dots = plot.findAll(".j3-plot-dot");
    expect(dots).toHaveLength(marks.length);
    marks.forEach((selector, i) => {
      const mark = forced(plot.get(selector).element);
      expect(mark["forced-color-adjust"]).toBe("none");
      expect(forced(dots[i].element)).toMatchObject(mark);
    });
  });

  it("offsets the operations tooltip only outside coarse-pointer mode", async () => {
    const plot = mount(J3Funnel, { props: { items: CARGO } });
    await plot.get('[role="slider"]').trigger("focus");
    const tip = plot.get("output").element;
    expect(declarations("j3chart", tip, "not (pointer: coarse)").bottom).toBe("calc(100% + var(--v5-size-space-4))");
    expect(declarations("j3chart", tip).inset).toBe("auto 0 100% auto");
  });

  it("#1166 / D-104: J3Funnel, J3Gantt, and J3Heatmap default to series-1 red (--color-v5-accent), never rose alone", async () => {
    const red = "var(--color-v5-accent)";

    // J3Funnel bars rest in series-1 red
    const funnel = mount(J3Funnel, { props: { items: CARGO } });
    const funnelBars = funnel.findAll(".j3-funnel-bar");
    expect(funnelBars.length).toBeGreaterThan(0);
    for (const bar of funnelBars) {
      expect(bar.attributes("style")).toContain(`background-color: ${red}`);
      expect(bar.attributes("style")).not.toContain("var(--color-v5-rose)");
    }
    funnel.unmount();

    // J3Gantt planned window and legend key use series-1 red on dark track
    const gantt = mount(J3Gantt, { props: { items: SCHEDULE } });
    const winStyle = declarations("j3gantt", gantt.get(".j3-gantt-window").element);
    expect(winStyle["background-color"]).toBe(red);
    expect(gantt.get(".j3-gantt-planned-key").attributes("style")).toContain(`background-color: ${red}`);
    gantt.unmount();

    // J3Heatmap activity cells and scale run from dark track to series-1 red
    const heatmap = mount(J3Heatmap, { props: { items: HEATMAP_ACTIVITY, columns: 2 } });
    const scaleStyle = declarations("j3heatmap", heatmap.get(".j3-heatmap-scale").element);
    expect(scaleStyle.background).toBe(`linear-gradient(to right, var(--color-v5-track), ${red})`);
    heatmap.unmount();

    const activityHtml = await renderToString(
      createSSRApp(() => h(J3Heatmap, { label: "Activity", items: [0, 3, 7, 12], columns: 2 })),
    );
    expect(activityHtml).toContain(`color-mix(in srgb, ${red}`);
    expect(activityHtml).not.toContain("var(--color-v5-rose)");
  });
});

describe("C3-11 operations charts SSR", () => {
  it("renders all 5 components cleanly with @vue/server-renderer", async () => {
    const app = createSSRApp(() =>
      h(J3Provider, null, () => [
        h(J3Heatmap, { label: "Deploys", items: HEATMAP_ACTIVITY, columns: 2, rowNames: ["Mon", "Tue"] }),
        h(J3Heatmap, { label: "Calendar", calendar: true, offset: 1, masked: true, items: [{ label: "D1", day: 1, value: 50 }] }),
        h(J3Funnel, { label: "Pipeline", items: CARGO }),
        h(J3Gantt, { label: "Schedule", items: SCHEDULE, today: 13, max: 30 }),
        h(J3MilestoneTrack, { label: "Route", items: STOPS }),
        h(J3UptimeBar, { label: "API", items: HEALTH }),
      ]),
    ).use(UI);

    const html = await renderToString(app);
    expect(html).toContain('data-j3-cmp="J3Heatmap"');
    expect(html).toContain('data-j3-cmp="J3Funnel"');
    expect(html).toContain('data-j3-cmp="J3Gantt"');
    expect(html).toContain('data-j3-cmp="J3MilestoneTrack"');
    expect(html).toContain('data-j3-cmp="J3UptimeBar"');
    expect(html).not.toContain("NaN");
  });
});

describe("operations slider lifetime", () => {
  it.each(["loading", "error", "empty", "table"])("discards the old reading after %s replaces the slider", async (state) => {
    const plot = mount(J3Funnel, { props: { items: CARGO } });
    const slider = plot.get('[role="slider"]');
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "End" });
    expect(slider.attributes("aria-valuenow")).toBe(String(CARGO.length));
    const toggle = () => plot.get(".j3-plot-toggle").trigger("click");
    if (state === "table") await toggle();
    else await plot.setProps(state === "empty" ? { items: [] } : state === "error" ? { error: "Unavailable" } : { loading: true });
    expect(plot.find('[role="slider"]').exists()).toBe(false);
    if (state === "table") await toggle();
    else await plot.setProps({ items: CARGO.slice(0, 3), loading: false, error: undefined });
    const fresh = plot.get('[role="slider"]');
    expect(plot.find("output").exists()).toBe(false);
    await plot.get('[data-plot-index="1"]').trigger("pointermove");
    expect(fresh.attributes("aria-valuetext")).toContain("Confirmed");
    await fresh.trigger("focus");
    await fresh.trigger("keydown", { key: "Enter" });
    expect(plot.emitted("select")).toEqual([[CARGO[1], 1]]);
    plot.unmount();
  });
});

describe("operations chart refresh during pointer capture", () => {
  it.each([1, 2])("selects the current funnel item at slot %i after refresh", async (slot) => {
    const plot = mount(J3Funnel, { props: { items: [CARGO[0]!, CARGO[4]!] } });
    const slider = plot.get('[role="slider"]');
    await slider.trigger("focus");
    await plot.get('[data-plot-index="1"]').trigger("pointerdown", { button: 0, pointerId: 7 });
    await plot.setProps({ items: CARGO.slice(0, 3) });
    const mark = plot.get(`[data-plot-index="${slot}"]`);
    await mark.trigger("pointermove", { buttons: 1, pointerId: 7 });
    expect(plot.get("output").text()).toContain(CARGO[slot]!.label);
    await mark.trigger("pointerup", { pointerId: 7 });
    await mark.trigger("click");
    await slider.trigger("keydown", { key: "Enter" });
    expect(plot.emitted("select")).toEqual([[CARGO[slot], slot], [CARGO[slot], slot]]);
    plot.unmount();
  });
});

it("commits the refreshed source index after a sparse heatmap shrinks during capture", async () => {
  const plot = mount(J3Heatmap, { props: { items: HEATMAP_ACTIVITY } });
  const slider = plot.get('[role="slider"]');
  await slider.trigger("focus");
  await slider.trigger("keydown", { key: "End" });
  await plot.get('[data-plot-index="3"]').trigger("pointerdown", { button: 0, pointerId: 9 });
  const items = HEATMAP_ACTIVITY.slice(0, 3);
  delete items[1];
  await plot.setProps({ items });
  await plot.get('[data-plot-index="1"]').trigger("pointerup", { pointerId: 9 });
  await slider.trigger("keydown", { key: "Home" });
  await slider.trigger("keydown", { key: "Enter" });
  expect(plot.emitted("select")).toEqual([[items[2], 2], [items[0], 0]]);
  plot.unmount();
});

it("cancels pointer capture when loading removes the plot", async () => {
  const plot = mount(J3Funnel, { props: { items: CARGO } });
  const old = plot.get('[data-plot-index="1"]');
  await old.trigger("pointerdown", { button: 0, pointerId: 8 });
  await plot.setProps({ loading: true });
  await old.trigger("pointerup", { pointerId: 8 });
  expect(plot.emitted("select")).toBeUndefined();
  await plot.setProps({ loading: false });
  await plot.get('[data-plot-index="2"]').trigger("click");
  expect(plot.emitted("select")).toEqual([[CARGO[2], 2]]);
  plot.unmount();
});
