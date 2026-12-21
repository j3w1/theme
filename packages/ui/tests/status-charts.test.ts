import { mount } from "@vue/test-utils";
import { createSSRApp, defineComponent, h, nextTick, ref } from "vue";
import { renderToString } from "@vue/server-renderer";
import { describe, expect, it, vi } from "vitest";
import UI, {
  J3Gauge,
  J3Latency,
  J3Provider,
  J3StackBar,
  type J3GaugeItem,
  type J3StackBarItem,
} from "../src/index";

const CAPACITY: J3StackBarItem[] = [
  { label: "Photos", value: 48 },
  { label: "Logs", value: 26 },
  { label: "Cache", value: 16 },
  { label: "Free", value: 10 },
];

describe("J3StackBar", () => {
  it("renders populated segments with warm palette roles, aria summary, and interactive legend buttons", async () => {
    const wrapper = mount(J3StackBar, {
      props: { label: "Capacity", items: CAPACITY },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3StackBar");
    expect(wrapper.attributes("data-j3-selectable")).toBe("true");
    expect(wrapper.find(".j3-stack-bar-title").text()).toBe("Capacity");

    const track = wrapper.find(".j3-stack-bar-track");
    expect(track.attributes("role")).toBe("img");
    expect(track.attributes("aria-label")).toBe("Capacity: Photos 48, Logs 26, Cache 16, Free 10");

    const segs = wrapper.findAll(".j3-stack-bar-seg");
    expect(segs).toHaveLength(4);
    expect(segs[0]!.attributes("style")).toContain("width: 48%");
    expect(segs[0]!.attributes("style")).toContain("var(--color-v5-accent)");
    expect(segs[1]!.attributes("style")).toContain("width: 26%");
    expect(segs[1]!.attributes("style")).toContain("var(--color-v5-gold)");
    expect(segs[2]!.attributes("style")).toContain("width: 16%");
    expect(segs[2]!.attributes("style")).toContain("var(--color-v5-green)");
    expect(segs[3]!.attributes("style")).toContain("width: 10%");
    expect(segs[3]!.attributes("style")).toContain("var(--color-v5-violet)");
    expect(segs.map((s) => s.attributes("data-series"))).toEqual(["0", "1", "2", "3"]);

    const buttons = wrapper.findAll(".j3-stack-bar-legend button.j3-button");
    expect(buttons).toHaveLength(4);
    expect(buttons[0]!.text()).toContain("Photos 48");
    expect(buttons[1]!.text()).toContain("Logs 26");

    await buttons[2]!.trigger("click");
    expect(wrapper.emitted("select")).toEqual([[CAPACITY[2]]]);
  });

  it("renders the resting 1 px hairline empty state when items are empty or zero-sum without positive max", () => {
    const empty = mount(J3StackBar, { props: { label: "Capacity", items: [] } });
    expect(empty.classes()).toContain("j3-stack-bar--empty");
    expect(empty.find(".j3-stack-bar-lbl").text()).toBe("Capacity");
    expect(empty.find(".j3-stack-bar-zero").text()).toBe("0");
    expect(empty.find(".j3-stack-bar-cap").text()).toBe("No allocation yet");
    const track = empty.find(".j3-stack-bar-track--empty");
    expect(track.attributes("role")).toBe("img");
    expect(track.attributes("aria-label")).toBe("Capacity: 0, No allocation yet");
    expect(empty.findAll("button")).toHaveLength(0);

    const custom = mount(J3StackBar, {
      props: { items: [{ label: "Zero", value: 0 }, { label: "Neg", value: -5 }], empty: "Nothing used" },
    });
    expect(custom.classes()).toContain("j3-stack-bar--empty");
    expect(custom.find(".j3-stack-bar-cap").text()).toBe("Nothing used");
    expect(custom.find(".j3-stack-bar-track--empty").attributes("aria-label")).toBe("0, Nothing used");
  });

  it("renders a one-line J3Skeleton when loading", () => {
    const wrapper = mount(J3StackBar, {
      props: { label: "Capacity", loading: true },
    });
    expect(wrapper.classes()).toContain("j3-stack-bar--loading");
    expect(wrapper.find(".j3-stack-bar-title").text()).toBe("Capacity");
    const skel = wrapper.find('[data-j3-cmp="J3Skeleton"]');
    expect(skel.exists()).toBe(true);
    expect(skel.findAll(".j3-skeleton-line")).toHaveLength(1);
    expect(skel.attributes("aria-label")).toBe("Capacity loading");
  });

  it("handles edge values (0, negative, NaN, Infinity, max, MAX_VALUE) and rejects raw hex colors", () => {
    const wrapper = mount(J3StackBar, {
      props: {
        label: "Edges",
        items: [
          { label: "Pos", value: 30, color: "green" },
          { label: "Zero", value: 0 },
          { label: "Neg", value: -12 },
          { label: "BadNaN", value: Number.NaN },
          { label: "BadInf", value: Number.POSITIVE_INFINITY },
          // @ts-expect-error raw CSS hex must be ignored and fall back to palette
          { label: "RawHex", value: 20, color: "#123456" },
        ],
        max: 100,
      },
    });
    const segs = wrapper.findAll(".j3-stack-bar-seg");
    expect(segs).toHaveLength(6);
    expect(segs[0]!.attributes("style")).toContain("width: 30%");
    expect(segs[0]!.attributes("style")).toContain("var(--color-v5-green)");
    expect(segs[1]!.attributes("data-zero")).toBe("true");
    expect(segs[2]!.attributes("data-zero")).toBe("true");
    expect(segs[3]!.attributes("data-zero")).toBe("true");
    expect(segs[4]!.attributes("data-zero")).toBe("true");
    expect(segs[5]!.attributes("style")).toContain("width: 20%");
    expect(segs[5]!.attributes("style")).not.toContain("#123456");
    expect(segs[5]!.attributes("style")).toContain("var(--color-v5-text)");

    // Overflow-safe with Number.MAX_VALUE
    const extreme = mount(J3StackBar, {
      props: {
        items: [
          { label: "A", value: Number.MAX_VALUE },
          { label: "B", value: Number.MAX_VALUE },
        ],
      },
    });
    const extremeSegs = extreme.findAll(".j3-stack-bar-seg");
    expect(extremeSegs[0]!.attributes("style")).toContain("width: 50%");
    expect(extremeSegs[1]!.attributes("style")).toContain("width: 50%");
  });

  it("supports custom legend slot, reactive updates, selectable forwarding, and large arrays without stack overflow", async () => {
    const wrapper = mount(J3StackBar, {
      props: {
        label: "Slot test",
        items: CAPACITY.slice(0, 2),
        selectable: "all",
      },
      slots: {
        legend: ({ item, index }) => h("span", { class: "custom-leg" }, `${index}:${typeof item === "number" ? item : item.label}`),
      },
    });
    expect(wrapper.attributes("data-j3-selectable")).toBe("all");
    expect(wrapper.findAll(".custom-leg").map((el) => el.text())).toEqual(["0:Photos", "1:Logs"]);

    await wrapper.setProps({ items: [] });
    expect(wrapper.classes()).toContain("j3-stack-bar--empty");

    await wrapper.setProps({ loading: true, selectable: false });
    expect(wrapper.classes()).toContain("j3-stack-bar--loading");
    expect(wrapper.attributes("data-j3-selectable")).toBe("false");
    expect(wrapper.find('[data-j3-cmp="J3Skeleton"]').attributes("data-j3-selectable")).toBe("false");

    // Large array (10,000 items) does not overflow stack
    const large = Array.from({ length: 10_000 }, (_, i) => i + 1);
    const largeWrap = mount(J3StackBar, { props: { items: large } });
    expect(largeWrap.findAll(".j3-stack-bar-seg")).toHaveLength(10_000);
    largeWrap.unmount();
  });
});

describe("J3Gauge", () => {
  it("renders all four inventory states: under pace, at pace, ahead of pace (gold ⚠), and 100% (danger ✕)", () => {
    const under = mount(J3Gauge, {
      props: { label: "Disk storage", caption: "Resets monthly", value: 48, max: 100, marker: 70, markerLabel: "Limit" },
    });
    expect(under.attributes("data-j3-cmp")).toBe("J3Gauge");
    expect(under.find(".j3-gauge-pace").exists()).toBe(false);
    expect(under.find(".j3-gauge-row").attributes("data-gauge-state")).toBe("under-pace");
    expect(under.find(".j3-gauge-fill").attributes("style")).toContain("width: 48%");
    expect(under.find(".j3-gauge-marker").attributes("style")).toContain("left: 70%");
    expect(under.find(".j3-gauge-mark-cap").text()).toBe("Limit");
    expect(under.find(".j3-gauge-val").text()).toBe("48%");
    const underMeter = under.find('[role="meter"]');
    expect(underMeter.attributes("aria-valuenow")).toBe("48");
    expect(underMeter.attributes("aria-valuemax")).toBe("100");
    expect(underMeter.attributes("aria-valuetext")).toBe("48% used, expected 70% (Limit)");

    const atPace = mount(J3Gauge, {
      props: { label: "Worker quota", caption: "Resets Thu 04:00", value: 71, max: 100, marker: 71, markerLabel: "Now · day 5 of 7" },
    });
    expect(atPace.find(".j3-gauge-pace").exists()).toBe(false);
    expect(atPace.find(".j3-gauge-row").attributes("data-gauge-state")).toBe("at-pace");

    const ahead = mount(J3Gauge, {
      props: {
        label: "Weekly compute",
        caption: "Resets Thu 04:00",
        value: 73,
        max: 100,
        marker: 71,
        markerLabel: "Now · day 5 of 7",
        paceWarning: "At this pace it runs out Wed 22:00",
      },
    });
    const pace = ahead.find(".j3-gauge-pace");
    expect(pace.exists()).toBe(true);
    expect(pace.attributes("role")).toBe("status");
    expect(pace.text()).toContain("⚠");
    expect(pace.text()).toContain("At this pace it runs out Wed 22:00");
    expect(ahead.find(".j3-gauge-row").classes()).toContain("j3-gauge-row--ahead");

    const full = mount(J3Gauge, {
      props: { label: "Export cap", caption: "Limit reached", value: 100, max: 100, marker: 85 },
    });
    expect(full.find(".j3-gauge-pace").exists()).toBe(false);
    expect(full.find(".j3-gauge-row").classes()).toContain("j3-gauge-row--danger");
    expect(full.find(".j3-gauge-val").classes()).toContain("j3-gauge-val--danger");
    expect(full.find(".j3-gauge-x").text()).toContain("✕");
    expect(full.find(".j3-gauge-val").text()).toContain("100%");
  });

  it("supports stacked items, forecast alias, auto ahead warning, marker alignment clamping, and edge inputs", async () => {
    const items: J3GaugeItem[] = [
      { label: "Early marker", value: 25, max: 100, forecast: 10, markerLabel: "Start" },
      { label: "Late marker", value: 50, max: 100, marker: 92, markerLabel: "End" },
      { label: "Missing", value: null, max: 100 },
      { label: "Negative", value: -20, max: 100 },
      { label: "Over", value: 150, max: 100, valueText: "150 / 100" },
      { label: "NaN", value: Number.NaN, max: Number.POSITIVE_INFINITY },
      { label: "ZeroMax", value: 10, max: 0 },
    ];
    const wrapper = mount(J3Gauge, { props: { items, selectable: "all" } });
    expect(wrapper.classes()).toContain("j3-gauge--stacked");
    expect(wrapper.attributes("data-j3-selectable")).toBe("all");
    expect(wrapper.find(".j3-gauge-pace").text()).toContain("Ahead of expected pace");

    const rows = wrapper.findAll(".j3-gauge-row");
    expect(rows).toHaveLength(items.length);

    // Start alignment clamping (< 16% -> left 12%, align start)
    expect(rows[0]!.find(".j3-gauge-mark-cap").classes()).toContain("j3-gauge-mark-cap--start");
    expect(rows[0]!.find(".j3-gauge-mark-cap").attributes("style")).toContain("left: 12%");

    // End alignment clamping (> 84% -> left 88%, align end)
    expect(rows[1]!.find(".j3-gauge-mark-cap").classes()).toContain("j3-gauge-mark-cap--end");
    expect(rows[1]!.find(".j3-gauge-mark-cap").attributes("style")).toContain("left: 88%");

    // Missing value -> No data
    expect(rows[2]!.find(".j3-gauge-val").text()).toBe("No data");
    expect(rows[2]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 0%");

    // Negative clamped to 0% fill and valid ARIA valuenow 0
    expect(rows[3]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 0%");
    expect(rows[3]!.find('[role="meter"]').attributes("aria-valuenow")).toBe("0");

    // Over 100% triggers danger and custom valueText
    expect(rows[4]!.classes()).toContain("j3-gauge-row--danger");
    expect(rows[4]!.find(".j3-gauge-val").text()).toContain("150 / 100");
    expect(rows[4]!.find('[role="meter"]').attributes("aria-valuenow")).toBe("100");

    // NaN / Infinity and zero max stay safe without NaN%
    expect(rows[5]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 0%");
    expect(rows[5]!.find(".j3-gauge-val").text()).toBe("No data");
    expect(rows[6]!.find(".j3-gauge-fill").attributes("style")).toContain("width: 0%");

    // Reactive update
    await wrapper.setProps({ items: undefined, label: "Live", value: 20, max: 100, marker: 50 });
    expect(wrapper.classes()).not.toContain("j3-gauge--stacked");
    expect(wrapper.find(".j3-gauge-val").text()).toBe("20%");
  });
});

describe("J3Latency", () => {
  it("composes J3Gauge in milliseconds with compact J3Chart sparkline and forwards selectable", async () => {
    const wrapper = mount(J3Latency, {
      props: {
        label: "Sync API",
        value: 148,
        max: 500,
        items: [122, 135, 181, 115, 152, 142, 148],
        selectable: false,
      },
    });
    expect(wrapper.attributes("data-j3-cmp")).toBe("J3Latency");
    expect(wrapper.attributes("data-j3-selectable")).toBe("false");

    const gauge = wrapper.find('[data-j3-cmp="J3Gauge"]');
    expect(gauge.exists()).toBe(true);
    expect(gauge.attributes("data-j3-selectable")).toBe("false");
    expect(gauge.find(".j3-gauge-label").text()).toBe("Sync API");
    expect(gauge.find(".j3-gauge-val").text()).toBe("148 ms");

    const spark = wrapper.find('[data-j3-cmp="J3Chart"]');
    expect(spark.exists()).toBe(true);
    expect(spark.classes()).toContain("j3-chart--compact");
    expect(spark.attributes("data-j3-selectable")).toBe("false");

    // Keyboard interaction on the inner sparkline slider works
    const slider = spark.find('svg.j3-point[role="slider"]');
    expect(slider.exists()).toBe(true);
    expect(slider.attributes("aria-label")).toBe("Last 7 samples");
    await slider.trigger("focus");
    await slider.trigger("keydown", { key: "ArrowRight" });
    expect(spark.find("figcaption output").text()).toContain("135");

    // Reactive removal of items hides the sparkline cleanly
    await wrapper.setProps({ items: [], label: undefined, value: null });
    expect(wrapper.find('[data-j3-cmp="J3Chart"]').exists()).toBe(false);
    expect(wrapper.find(".j3-gauge-label").text()).toBe("Latency");
    expect(wrapper.find(".j3-gauge-val").text()).toBe("No data");
  });

  it("handles edge inputs (0, negative, NaN, Infinity) cleanly", () => {
    const wrapper = mount(J3Latency, {
      props: { value: Number.NaN, max: -10, items: [0, -5, Number.NaN, Number.POSITIVE_INFINITY, 120] },
    });
    expect(wrapper.find(".j3-gauge-val").text()).toBe("No data");
    expect(wrapper.find('[data-j3-cmp="J3Chart"]').exists()).toBe(true);
  });
});

describe("SSR and hydration (J3StackBar, J3Gauge, J3Latency)", () => {
  it("renders on the server and hydrates cleanly with zero Vue warnings", async () => {
    const Root = defineComponent({
      setup() {
        const count = ref(73);
        return () =>
          h(J3Provider, null, () => [
            h(J3StackBar, { label: "Capacity", items: CAPACITY }),
            h(J3StackBar, { label: "Empty", items: [] }),
            h(J3StackBar, { label: "Loading", loading: true }),
            h(J3Gauge, {
              label: "Weekly compute",
              caption: "Resets Thu 04:00",
              value: count.value,
              max: 100,
              marker: 71,
              markerLabel: "Now · day 5 of 7",
              paceWarning: "At this pace it runs out Wed 22:00",
            }),
            h(J3Gauge, { label: "Export cap", value: 100, max: 100, marker: 85 }),
            h(J3Latency, {
              label: "Sync API",
              value: 148,
              max: 500,
              items: [122, 135, 181, 115, 152, 142, 148],
            }),
          ]);
      },
    });

    const html = await renderToString(createSSRApp(Root).use(UI));
    expect(html).toContain('data-j3-cmp="J3StackBar"');
    expect(html).toContain('data-j3-cmp="J3Gauge"');
    expect(html).toContain('data-j3-cmp="J3Latency"');
    expect(html).toContain("width:73%");

    const host = document.createElement("div");
    host.innerHTML = html;
    document.body.appendChild(host);

    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const errSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const clientApp = createSSRApp(Root).use(UI);
    clientApp.mount(host);
    await nextTick();

    expect(warnSpy).not.toHaveBeenCalled();
    expect(errSpy).not.toHaveBeenCalled();

    clientApp.unmount();
    host.remove();
    warnSpy.mockRestore();
    errSpy.mockRestore();
  });
});
